/**
 * ============================================================
 * 模式选择栏组件 (components/ModeSelector.tsx)
 * ============================================================
 *
 * 模式切换 Tab 导航 + 模式专属设置控件。
 *
 * 功能：
 * 1. 6 个模式 Tab，激活态使用渐变高亮
 * 2. advanced 模式：显示 6×6 / 7×7 下拉选择
 * 3. odd-even 模式：显示"先奇后偶"/"先偶后奇"切换按钮
 * 4. dynamic 模式：显示动态交换开关
 *
 * 行为：
 * - 切换模式时自动重置游戏状态（调用 resetGame）
 * - 使用 Framer Motion 的 whileHover/whileTap 提供按钮反馈
 * - Tab 按钮使用 motion 组件，支持动画
 *
 * 布局：
 * - 移动端：Tab 自动换行，设置项在 Tab 下方
 * - 桌面端：Tab 一行，设置项与 Tab 同行
 */

'use client';

import { motion } from 'framer-motion';
import { useGameStore } from '@/store/gameStore';
import type { GameMode, GridSize, OddEvenOrder } from '@/types';

/**
 * 模式配置数组
 *
 * 定义所有可用模式的显示名称。
 * 顺序对应模式循环切换的顺序（M 键）。
 */
const MODES: { id: GameMode; label: string }[] = [
  { id: 'classic', label: '经典 5×5' },
  { id: 'advanced', label: '规模进阶' },
  { id: 'letter', label: '字母模式' },
  { id: 'color', label: '色彩干扰' },
  { id: 'odd-even', label: '奇偶交替' },
  { id: 'dynamic', label: '动态模式' },
];

/**
 * 组件 Props
 */
interface ModeSelectorProps {
  highlightRef?: React.RefObject<HTMLDivElement>;  // 引导教程高亮引用
}

/**
 * ModeSelector 组件
 *
 * @param props - 组件 Props
 * @returns JSX.Element
 */
export const ModeSelector = ({ highlightRef }: ModeSelectorProps) => {
  // 从 store 读取状态
  const mode = useGameStore((s) => s.mode);
  const setMode = useGameStore((s) => s.setMode);
  const gridSize = useGameStore((s) => s.gridSize);
  const setGridSize = useGameStore((s) => s.setGridSize);
  const oddEvenOrder = useGameStore((s) => s.oddEvenOrder);
  const setOddEvenOrder = useGameStore((s) => s.setOddEvenOrder);
  const dynamicEnabled = useGameStore((s) => s.dynamicEnabled);
  const setDynamicEnabled = useGameStore((s) => s.setDynamicEnabled);
  const resetGame = useGameStore((s) => s.resetGame);

  /**
   * 切换模式
   *
   * 先设置模式，再重置游戏。
   * 这样 setMode 中会根据新模式生成对应尺寸的网格。
   *
   * @param newMode - 新的游戏模式
   */
  const handleModeChange = (newMode: GameMode) => {
    setMode(newMode);
    resetGame();
  };

  return (
    <div ref={highlightRef} className="flex flex-col gap-3 w-full max-w-2xl">
      {/* 模式 Tab 栏 */}
      <div className="flex flex-wrap justify-center gap-2">
        {MODES.map((m) => (
          <motion.button
            key={m.id}
            // 悬停/点击反馈
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleModeChange(m.id)}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ${
              mode === m.id
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/30'
                : 'bg-gray-800/60 text-gray-300 hover:bg-gray-700/60 border border-gray-600/50'
            }`}
          >
            {m.label}
          </motion.button>
        ))}
      </div>

      {/* 模式专属设置 */}
      <div className="flex flex-wrap justify-center gap-3 items-center text-sm">
        {/* advanced 模式：网格尺寸选择 */}
        {mode === 'advanced' && (
          <div className="flex items-center gap-2">
            <span className="text-gray-400">规格：</span>
            <select
              value={gridSize}
              onChange={(e) => {
                setGridSize(Number(e.target.value) as GridSize);
                resetGame();
              }}
              className="bg-gray-800 text-gray-200 rounded-lg px-3 py-1.5 border border-gray-600"
            >
              <option value={6}>6×6</option>
              <option value={7}>7×7</option>
            </select>
          </div>
        )}

        {/* odd-even 模式：奇偶顺序切换 */}
        {mode === 'odd-even' && (
          <div className="flex items-center gap-2">
            <span className="text-gray-400">顺序：</span>
            <button
              onClick={() => {
                setOddEvenOrder(oddEvenOrder === 'odd-first' ? 'even-first' : 'odd-first');
                resetGame();
              }}
              className="px-3 py-1.5 rounded-lg bg-gray-800 text-gray-200 border border-gray-600 hover:border-cyan-400 transition-colors"
            >
              {oddEvenOrder === 'odd-first' ? '先奇后偶' : '先偶后奇'}
            </button>
          </div>
        )}

        {/* dynamic 模式：动态交换开关 */}
        {mode === 'dynamic' && (
          <div className="flex items-center gap-2">
            <span className="text-gray-400">动态交换：</span>
            <button
              onClick={() => setDynamicEnabled(!dynamicEnabled)}
              className={`px-3 py-1.5 rounded-lg border transition-colors ${
                dynamicEnabled
                  ? 'bg-cyan-600 border-cyan-400 text-white'
                  : 'bg-gray-800 border-gray-600 text-gray-300'
              }`}
            >
              {dynamicEnabled ? '开启' : '关闭'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
