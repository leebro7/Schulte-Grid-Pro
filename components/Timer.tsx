/**
 * ============================================================
 * 计时器组件 (components/Timer.tsx)
 * ============================================================
 *
 * 纯展示组件，从 store 读取 elapsedTime 并格式化显示。
 *
 * 计时逻辑已移至 GameBoard 组件中集中管理。
 * 此组件仅负责 UI 渲染，不包含任何副作用。
 *
 * 显示格式：SS.ms（如 00.00s, 12.34s）
 *
 * 颜色状态：
 * - 完成 (isComplete): 翠绿色 (emerald-400) → 胜利感
 * - 暂停 (isPaused): 黄色 (yellow-400) → 注意
 * - 运行中 (isRunning && !isPaused): 青色 (cyan-400) → 进行中
 * - 待机 (!isRunning): 灰色 (gray-300) → 默认
 *
 * 动画：
 * - 运行中：轻微脉动（scale 1→1.02→1，1秒循环）
 * - 暂停时：显示"已暂停"文字
 */

'use client';

import { motion } from 'framer-motion';
import { useGameStore } from '@/store/gameStore';

/**
 * 组件 Props
 */
interface TimerProps {
  onTimeUpdate?: (time: number) => void;  // 预留回调，当前未使用
}

/**
 * Timer 组件
 *
 * @param _props - 组件 Props（未使用，保留接口一致性）
 * @returns JSX.Element
 */
export const Timer = (_props: TimerProps) => {
  // 从 store 读取状态
  const elapsedTime = useGameStore((s) => s.elapsedTime);
  const isRunning = useGameStore((s) => s.isRunning);
  const isPaused = useGameStore((s) => s.isPaused);
  const isComplete = useGameStore((s) => s.isComplete);

  // 格式化：毫秒 → 秒，保留两位小数
  const seconds = (elapsedTime / 1000).toFixed(2);

  return (
    <motion.div
      className="flex flex-col items-center gap-1"
      // 运行时轻微脉动，提供视觉反馈
      animate={isRunning && !isPaused ? { scale: [1, 1.02, 1] } : {}}
      transition={{ repeat: Infinity, duration: 1 } as any}
    >
      {/* 标签 */}
      <div className="text-xs uppercase tracking-wider text-gray-400">计时器</div>
      {/* 时间显示 */}
      <div
        className={`font-mono text-4xl sm:text-5xl font-bold tracking-tight ${
          isComplete
            ? 'text-emerald-400'
            : isPaused
              ? 'text-yellow-400'
              : isRunning
                ? 'text-cyan-400'
                : 'text-gray-300'
        }`}
      >
        {seconds}s
      </div>
      {/* 暂停提示 */}
      {isPaused && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-xs text-yellow-400"
        >
          已暂停
        </motion.div>
      )}
    </motion.div>
  );
};
