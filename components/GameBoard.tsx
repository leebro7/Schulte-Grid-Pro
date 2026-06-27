/**
 * ============================================================
 * 主游戏容器组件 (components/GameBoard.tsx)
 * ============================================================
 *
 * 这是整个应用的核心容器组件，负责编排所有子组件。
 *
 * 职责：
 * 1. 管理全局 UI 状态（教程、关于弹窗、深色模式、看板显隐）
 * 2. 管理计时器（useRef + setInterval，10ms 精度）
 * 3. 处理游戏完成事件（保存历史、显示 Toast）
 * 4. 处理键盘快捷键（R/M/D/H/Space）
 * 5. 管理动态模式定时器（每 2 秒交换格子）
 *
 * 计时器实现：
 * - 使用 timerIntervalRef 存储 setInterval 句柄
 * - 使用 timerStartRef 记录当前段起始时间
 * - 使用 timerAccumRef 累积已用时间（支持暂停/恢复）
 * - 每 10ms 更新 store 中的 elapsedTime
 *
 * 为什么计时器在组件中而非 Store 中？
 * - 计时器需要响应 isRunning/isPaused 变化
 * - 在组件中可以使用 useEffect 监听状态变化
 * - 在 store 中难以实现响应式定时器
 */

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Grid } from './Grid';
import { Timer } from './Timer';
import { ModeSelector } from './ModeSelector';
import { Dashboard } from './Dashboard';
import { Tutorial } from './Tutorial';
import { AboutModal } from './AboutModal';
import { Toast } from './Toast';
import { useGameStore } from '@/store/gameStore';
import { useHistoryStore } from '@/store/historyStore';
import { useSound } from '@/hooks/useSound';

/**
 * 模式中文名映射
 *
 * 用于历史记录和 Toast 显示。
 * 集中定义，便于国际化和维护。
 */
const MODE_LABELS: Record<string, string> = {
  classic: '经典 5×5',
  advanced: '规模进阶',
  letter: '字母模式',
  color: '色彩干扰',
  'odd-even': '奇偶交替',
  dynamic: '动态模式',
};

/**
 * GameBoard 组件
 *
 * @returns JSX.Element
 */
export const GameBoard = () => {
  // ==================== UI 状态 ====================
  const [showTutorial, setShowTutorial] = useState(false);     // 是否显示引导教程
  const [showAbout, setShowAbout] = useState(false);           // 是否显示关于弹窗
  const [toastMessage, setToastMessage] = useState('');         // Toast 消息内容
  const [toastVisible, setToastVisible] = useState(false);       // Toast 是否可见
  const [darkMode, setDarkMode] = useState(true);              // 是否深色模式
  const [showDashboard, setShowDashboard] = useState(true);     // 是否显示数据看板

  // ==================== 全局状态 ====================
  const mode = useGameStore((s) => s.mode);
  const gridSize = useGameStore((s) => s.gridSize);
  const isComplete = useGameStore((s) => s.isComplete);
  const elapsedTime = useGameStore((s) => s.elapsedTime);
  const resetGame = useGameStore((s) => s.resetGame);
  const setMode = useGameStore((s) => s.setMode);
  const dynamicEnabled = useGameStore((s) => s.dynamicEnabled);
  const swapRandomCells = useGameStore((s) => s.swapRandomCells);
  const addRecord = useHistoryStore((s) => s.addRecord);
  const { isMuted, toggleMute } = useSound();

  // ==================== Refs ====================
  // 引导教程高亮区域的 DOM 引用
  const gridRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<HTMLDivElement>(null);
  const modesRef = useRef<HTMLDivElement>(null);
  const dashboardRef = useRef<HTMLDivElement>(null);
  // 防止完成事件重复触发
  const prevCompleteRef = useRef(false);
  // 动态模式定时器句柄
  const dynamicIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // 计时器相关 refs
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerStartRef = useRef<number>(0);
  const timerAccumRef = useRef<number>(0);

  // ==================== 计时器状态 ====================
  const isRunning = useGameStore((s) => s.isRunning);
  const isPaused = useGameStore((s) => s.isPaused);

  /**
   * 计时器 Effect
   *
   * 响应 isRunning/isPaused/isComplete 变化。
   *
   * 状态转换：
   * - 运行中 → 暂停：累积时间到 timerAccumRef，清除定时器
   * - 暂停 → 运行中：重置 timerStartRef，启动定时器
   * - 完成：清除定时器
   *
   * 定时器每 10ms 执行一次，计算 elapsed = accum + (now - start)。
   * 使用 useGameStore.getState().setElapsedTime 直接更新 store，
   * 避免依赖 setElapsedTime 导致 effect 重新执行。
   */
  useEffect(() => {
    if (isRunning && !isPaused && !isComplete) {
      // 开始/恢复计时
      timerStartRef.current = performance.now();
      timerIntervalRef.current = setInterval(() => {
        const elapsed = timerAccumRef.current + (performance.now() - timerStartRef.current);
        useGameStore.getState().setElapsedTime(elapsed);
      }, 10);
    } else {
      // 暂停/停止：累积已用时间
      if (timerIntervalRef.current) {
        timerAccumRef.current += performance.now() - timerStartRef.current;
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isRunning, isPaused, isComplete]);

  /**
   * 游戏重置时清零计时累积
   *
   * 检测条件：isComplete=false 且 elapsedTime=0 且 isRunning=false
   * 这表示游戏已重置，需要清零累积时间。
   */
  useEffect(() => {
    if (!isComplete && elapsedTime === 0 && !useGameStore.getState().isRunning) {
      timerAccumRef.current = 0;
    }
  }, [elapsedTime, isComplete]);

  /**
   * 引导教程触发
   *
   * 触发条件：
   * - localStorage 中无 'hasSeenTutorial' 标记
   * - 页面加载完成后延迟 300ms（让用户先看到页面）
   *
   * 关闭教程后设置标记，不再打扰。
   */
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasSeen = localStorage.getItem('hasSeenTutorial');
      if (hasSeen !== 'true') {
        const timer = setTimeout(() => setShowTutorial(true), 300);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  /**
   * 深色模式：从 localStorage 读取设置
   *
   * 在 useEffect 中执行，避免 SSR 时访问 window 报错。
   */
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('schulte-darkmode');
      if (stored !== null) {
        setDarkMode(stored === 'true');
      }
    }
  }, []);

  /**
   * 深色模式：同步到 DOM
   *
   * 将 dark 类添加到 <html> 元素，Tailwind 的 dark: 前缀即可生效。
   * 同时持久化到 localStorage。
   */
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('schulte-darkmode', String(darkMode));
      document.documentElement.classList.toggle('dark', darkMode);
    }
  }, [darkMode]);

  /**
   * 动态模式 Effect
   *
   * 每 2 秒调用 swapRandomCells 交换两个未点击格子的位置。
   *
   * 触发条件：
   * - mode === 'dynamic'
   * - dynamicEnabled === true
   * - isComplete === false
   *
   * 清理：组件卸载或条件不满足时清除定时器。
   */
  useEffect(() => {
    if (mode === 'dynamic' && dynamicEnabled && isComplete === false) {
      dynamicIntervalRef.current = setInterval(swapRandomCells, 2000);
    } else {
      if (dynamicIntervalRef.current) {
        clearInterval(dynamicIntervalRef.current);
        dynamicIntervalRef.current = null;
      }
    }
    return () => {
      if (dynamicIntervalRef.current) clearInterval(dynamicIntervalRef.current);
    };
  }, [mode, dynamicEnabled, isComplete, swapRandomCells]);

  /**
   * 游戏完成处理
   *
   * 触发条件：isComplete 从 false 变为 true
   *
   * 执行操作：
   * 1. 创建 HistoryRecord 并添加到 historyStore
   * 2. 显示 Toast 提示
   *
   * 使用 prevCompleteRef 防止重复触发。
   */
  useEffect(() => {
    if (isComplete && !prevCompleteRef.current) {
      const record = {
        id: crypto.randomUUID(),
        mode,
        modeLabel: MODE_LABELS[mode],
        gridSize,
        time: elapsedTime,
        createdAt: Date.now(),
      };
      addRecord(record);
      setToastMessage(`🎉 完成！用时 ${(elapsedTime / 1000).toFixed(2)}s`);
      setToastVisible(true);
      setTimeout(() => setToastVisible(false), 3000);
    }
    prevCompleteRef.current = isComplete;
  }, [isComplete, mode, gridSize, elapsedTime, addRecord]);

  /**
   * 键盘快捷键
   *
   * 支持的快捷键：
   * - R: 重置当前模式
   * - M: 切换到下一个模式（循环）
   * - D: 切换深色/浅色模式
   * - H: 切换数据看板显隐
   * - Space: 暂停/继续计时
   *
   * 注意：忽略输入框中的按键，避免影响表单输入。
   */
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      // 忽略输入框中的按键
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      switch (e.key.toLowerCase()) {
        case 'r':
          // 重置游戏
          resetGame();
          break;
        case 'm': {
          // 切换到下一个模式（循环）
          const modes: Array<typeof mode> = ['classic', 'advanced', 'letter', 'color', 'odd-even', 'dynamic'];
          const idx = modes.indexOf(mode);
          setMode(modes[(idx + 1) % modes.length]);
          break;
        }
        case 'd':
          // 切换深色模式
          setDarkMode((d) => !d);
          break;
        case 'h':
          // 切换数据看板
          setShowDashboard((s) => !s);
          break;
        case ' ': {
          // 暂停/继续（仅在游戏进行中有效）
          e.preventDefault(); // 防止页面滚动
          const state = useGameStore.getState();
          if (state.isRunning && !state.isComplete) {
            if (state.isPaused) {
              useGameStore.setState({ isPaused: false });
            } else {
              useGameStore.setState({ isPaused: true });
            }
          }
          break;
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mode, resetGame, setMode]);

  /**
   * 关闭引导教程
   *
   * 设置 hasSeenTutorial 标记，不再弹出。
   */
  const handleCloseTutorial = useCallback(() => {
    setShowTutorial(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('hasSeenTutorial', 'true');
    }
  }, []);

  // ==================== 渲染 ====================
  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 text-gray-100 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col lg:flex-row gap-6">
          {/* 左侧：主游戏区 */}
          <div className="flex-1 flex flex-col items-center gap-6">
            {/* 标题 */}
            <motion.h1
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent"
            >
              ⚡ 舒尔特方格 Pro
            </motion.h1>

            {/* 工具栏 */}
            <div className="flex gap-3 items-center">
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="px-3 py-1.5 text-xs rounded-lg bg-gray-800 border border-gray-600 text-gray-300 hover:border-cyan-400 transition-colors"
                title="切换深色/浅色 (D)"
              >
                {darkMode ? '🌙' : '☀️'}
              </button>
              <button
                onClick={toggleMute}
                className="px-3 py-1.5 text-xs rounded-lg bg-gray-800 border border-gray-600 text-gray-300 hover:border-cyan-400 transition-colors"
                title="音效开关"
              >
                {isMuted ? '🔇' : '🔊'}
              </button>
              <button
                onClick={resetGame}
                className="px-3 py-1.5 text-xs rounded-lg bg-gray-800 border border-gray-600 text-gray-300 hover:border-cyan-400 transition-colors"
                title="重置 (R)"
              >
                🔄 重置
              </button>
            </div>

            {/* 计时器 */}
            <div data-tutorial="timer" ref={timerRef}>
              <Timer />
            </div>

            {/* 模式选择栏 */}
            <div data-tutorial="modes" ref={modesRef}>
              <ModeSelector />
            </div>

            {/* 网格 */}
            <div data-tutorial="grid" ref={gridRef}>
              <Grid
                onCorrectClick={() => {}}
                onErrorClick={() => {}}
                onComplete={() => {}}
              />
            </div>
          </div>

          {/* 右侧：数据看板 */}
          {showDashboard && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              data-tutorial="dashboard"
              ref={dashboardRef}
              className="lg:w-80"
            >
              <Dashboard />
            </motion.div>
          )}
        </div>

        {/* 关于按钮（右下角固定定位） */}
        <button
          onClick={() => setShowAbout(true)}
          className="fixed bottom-6 right-6 w-12 h-12 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/30 flex items-center justify-center text-xl hover:scale-110 transition-transform"
          title="关于"
        >
          ℹ️
        </button>

        {/* 弹窗和浮层 */}
        <Tutorial active={showTutorial} onClose={handleCloseTutorial} />
        <AboutModal isOpen={showAbout} onClose={() => setShowAbout(false)} />
        <AnimatePresence>
          {toastVisible && (
            <Toast message={toastMessage} visible={toastVisible} onClose={() => setToastVisible(false)} />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
