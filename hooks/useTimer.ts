/**
 * ============================================================
 * 计时器 Hook (hooks/useTimer.ts)
 * ============================================================
 *
 * 高精度计时器逻辑封装。
 *
 * 实现原理：
 * - 使用 setInterval 每 10ms 更新一次（厘秒精度）
 * - 使用 performance.now() 获取高精度时间戳
 * - 使用 useRef 存储句柄和累积时间，避免重渲染
 * - 暂停时累积已用时间，恢复时重置起始点
 *
 * 为什么不用 useState？
 * - 计时器每 10ms 更新一次，如果使用 useState 会导致每秒 100 次重渲染
 * - useRef 不会触发重渲染，性能更好
 * - 显示组件（Timer）通过订阅 store 的 elapsedTime 来更新
 *
 * 为什么不用 requestAnimationFrame？
 * - RAF 依赖于屏幕刷新率（通常 60fps ≈ 16ms/帧）
 * - 本应用需要 10ms 精度（厘秒），setInterval 更合适
 * - RAF 在后台标签页会被节流，影响计时准确性
 *
 * 注意：此 Hook 在当前实现中未被直接使用。
 * 计时逻辑已内联到 GameBoard 组件中，便于与 isRunning/isPaused 联动。
 * 此文件保留作为备用/参考实现。
 */

'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useGameStore } from '@/store/gameStore';

/**
 * 计时器 Hook
 *
 * @returns { reset } - 重置计时器函数
 */
export const useTimer = () => {
  // setInterval 句柄，用于清除定时器
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // 当前计时段的起始时间（performance.now()）
  const startTimeRef = useRef<number>(0);
  // 之前各段累积的总时间
  const accumulatedRef = useRef<number>(0);

  // 从 store 读取状态
  const isRunning = useGameStore((s) => s.isRunning);
  const isPaused = useGameStore((s) => s.isPaused);
  const isComplete = useGameStore((s) => s.isComplete);
  const setElapsedTime = useGameStore((s) => s.setElapsedTime);

  /**
   * 清除定时器
   */
  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  /**
   * 定时器回调
   *
   * 每 10ms 执行一次，计算从起始时间到当前的差值，加上累积时间。
   */
  const tick = useCallback(() => {
    const now = performance.now();
    const elapsed = accumulatedRef.current + (now - startTimeRef.current);
    setElapsedTime(elapsed);
  }, [setElapsedTime]);

  /**
   * 响应运行状态变化
   *
   * 状态转换：
   * - 运行中 → 暂停：累积时间，清除定时器
   * - 暂停 → 运行中：重置起始时间，启动定时器
   * - 完成：清除定时器
   */
  useEffect(() => {
    if (isRunning && !isPaused && !isComplete) {
      // 开始/恢复计时
      startTimeRef.current = performance.now();
      intervalRef.current = setInterval(tick, 10);
    } else {
      // 暂停/停止：累积已用时间
      if (intervalRef.current) {
        accumulatedRef.current += performance.now() - startTimeRef.current;
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
    return stop;
  }, [isRunning, isPaused, isComplete, tick, stop]);

  /**
   * 重置计时器
   *
   * 清除定时器，清零累积时间。
   */
  const reset = useCallback(() => {
    stop();
    accumulatedRef.current = 0;
    setElapsedTime(0);
  }, [stop, setElapsedTime]);

  return { reset };
};
