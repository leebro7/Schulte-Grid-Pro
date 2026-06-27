/**
 * ============================================================
 * 网格组件 (components/Grid.tsx)
 * ============================================================
 *
 * 核心交互组件，负责渲染网格并处理点击逻辑。
 *
 * 功能：
 * 1. 渲染 N×N 网格，每个格子显示数字/字母
 * 2. 处理点击：正确→绿色+水波纹，错误→红色+抖动
 * 3. 显示进度条和计数（已点/总数）
 * 4. 支持色彩模式（每个数字随机颜色）
 * 5. 入场动画（fade-in + 上浮，逐个延迟）
 *
 * 性能优化：
 * - 使用 useCallback 缓存点击处理函数
 * - 使用 useRef 存储错误状态（避免频繁 setState 导致重渲染）
 * - AnimatePresence 处理模式切换时的过渡动画
 * - 每个格子的 key 使用 `${index}-${cell.value}`，确保模式切换时重新渲染
 *
 * 点击逻辑：
 * 1. 检查是否已点击（clickedSet.has(index)）
 * 2. 比对 cell.value 与 expectedSequence[nextExpected]
 * 3. 匹配：调用 store.clickCell(index)，播放正确音效
 * 4. 不匹配：设置 errorIndexRef，播放错误音效
 *
 * 视觉状态：
 * - 默认：深灰背景，灰色边框
 * - 悬停：边框变青色，轻微放大
 * - 已点击：翠绿色背景，白色文字，阴影
 * - 错误：红色背景，抖动动画
 */

'use client';

import { useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/store/gameStore';
import { useSound } from '@/hooks/useSound';

/**
 * 组件 Props
 */
interface GridProps {
  onCorrectClick: () => void;
  onErrorClick: () => void;
  onComplete: () => void;
  highlightRef?: React.RefObject<HTMLDivElement>;
}

/**
 * Grid 组件
 *
 * @param props - 组件 Props
 * @returns JSX.Element
 */
export const Grid = ({ onCorrectClick, onErrorClick, onComplete, highlightRef }: GridProps) => {
  // 从 store 读取状态
  const cells = useGameStore((s) => s.cells);
  const clickedSet = useGameStore((s) => s.clickedSet);
  const nextExpected = useGameStore((s) => s.nextExpected);
  const expectedSequence = useGameStore((s) => s.expectedSequence);
  const gridSize = useGameStore((s) => s.gridSize);
  const mode = useGameStore((s) => s.mode);
  const isComplete = useGameStore((s) => s.isComplete);
  const clickCell = useGameStore((s) => s.clickCell);
  const { playCorrect, playError, playComplete } = useSound();

  // 防止完成事件重复触发
  const prevCompleteRef = useRef(false);
  // 当前错误点击的格子索引（用于抖动动画）
  // 使用 useRef 而非 useState，避免每 200ms 触发重渲染
  const errorIndexRef = useRef<number | null>(null);

  /**
   * 完成时播放音效
   *
   * 使用 prevCompleteRef 防止重复触发。
   * 因为 isComplete 可能多次变为 true（虽然逻辑上不应该）。
   */
  useEffect(() => {
    if (isComplete && !prevCompleteRef.current) {
      playComplete();
      onComplete();
    }
    prevCompleteRef.current = isComplete;
  }, [isComplete, playComplete, onComplete]);

  /**
   * 错误状态 200ms 后自动清除
   *
   * 使用 setTimeout 而非 setInterval，避免清理问题。
   * 依赖 errorIndexRef.current 的变化触发 effect。
   */
  useEffect(() => {
    if (errorIndexRef.current !== null) {
      const timer = setTimeout(() => {
        errorIndexRef.current = null;
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [errorIndexRef.current]);

  /**
   * 点击处理函数
   *
   * 使用 useCallback 缓存，避免每次渲染创建新函数。
   * 依赖项包括所有读取的 store 状态。
   *
   * @param index - 被点击的格子在 cells 数组中的索引
   */
  const handleClick = useCallback(
    (index: number) => {
      // 已点击的格子忽略
      if (clickedSet.has(index)) return;
      // 获取当前格子的值
      const cell = cells[index];
      // 获取期望的下一个值
      const expected = expectedSequence[nextExpected];
      // 比对
      if (cell.value === expected) {
        // 正确：播放音效，更新 store
        playCorrect();
        clickCell(index);
        onCorrectClick();
      } else {
        // 错误：播放音效，设置错误索引（触发抖动动画）
        playError();
        errorIndexRef.current = index;
        onErrorClick();
      }
    },
    [clickedSet, cells, expectedSequence, nextExpected, playCorrect, playError, clickCell, onCorrectClick, onErrorClick]
  );

  // 响应网格尺寸调整格子大小
  const cellSize =
    gridSize === 5
      ? 'w-14 h-14 sm:w-16 sm:h-16'  // 5×5: 64px/56px
      : gridSize === 6
        ? 'w-12 h-12 sm:w-14 sm:h-14'  // 6×6: 56px/48px
        : 'w-11 h-11 sm:w-12 sm:h-12';  // 7×7: 48px/44px
  const fontSize =
    gridSize === 5
      ? 'text-xl sm:text-2xl'
      : gridSize === 6
        ? 'text-lg sm:text-xl'
        : 'text-base sm:text-lg';

  return (
    <div ref={highlightRef} className="flex flex-col items-center gap-3">
      {/* 计数显示 */}
      <div className="text-sm font-mono text-cyan-400">
        {clickedSet.size} / {expectedSequence.length}
      </div>

      {/* 进度条 */}
      <div className="w-full bg-gray-700/50 rounded-full h-2 overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${(clickedSet.size / expectedSequence.length) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* 网格 */}
      <AnimatePresence mode="wait">
        <motion.div
          // key 包含 mode 和 gridSize，确保模式切换时重新渲染
          key={`${mode}-${gridSize}-${expectedSequence.join('')}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
          className="grid gap-2"
          style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
        >
          {cells.map((cell, index) => {
            const isClicked = clickedSet.has(index);
            const isError = errorIndexRef.current === index;
            return (
              <motion.button
                key={`${index}-${cell.value}`}
                // 入场动画：逐个淡入 + 上浮，延迟递增
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.01, duration: 0.3 }}
                // 悬停/点击反馈
                whileHover={!isClicked ? { scale: 1.05 } : {}}
                whileTap={!isClicked ? { scale: 0.95 } : {}}
                onClick={() => handleClick(index)}
                className={`
                  ${cellSize} ${fontSize} font-mono font-bold rounded-xl relative overflow-hidden
                  transition-all duration-200 select-none
                  ${isClicked
                    ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 cursor-default'
                    : isError
                      ? 'bg-red-500 text-white animate-shake'
                      : 'bg-gray-800/80 text-gray-100 hover:bg-gray-700/80 border border-gray-600/50 hover:border-cyan-400/50 cursor-pointer'
                  }
                `}
                // 色彩模式：随机文字颜色
                style={!isClicked && cell.color ? { color: cell.color } : undefined}
              >
                {cell.displayValue}
                {/* 正确点击水波纹 */}
                {isClicked && (
                  <motion.div
                    className="absolute inset-0 bg-white/30 rounded-xl"
                    initial={{ scale: 0, opacity: 0.6 }}
                    animate={{ scale: 4, opacity: 0 }}
                    transition={{ duration: 0.6 }}
                  />
                )}
              </motion.button>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
