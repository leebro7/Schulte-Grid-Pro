/**
 * ============================================================
 * 音效 Hook (hooks/useSound.ts)
 * ============================================================
 *
 * 使用 Web Audio API 在浏览器端合成简单音效。
 *
 * 设计原理：
 * - 无需加载外部音频文件，减少网络请求
 * - 使用 AudioContext 创建振荡器(OscillatorNode) + 增益节点(GainNode)
 * - 通过频率和波形类型合成不同音效
 * - 音量使用指数衰减模拟自然音效衰减
 *
 * 音效设计：
 * - 正确：800Hz 正弦波，80ms → 短促清脆的"滴"声
 * - 错误：300Hz 锯齿波，150ms → 低沉的"嗡"声
 * - 完成：C5→E5→G5→C6 上升音阶，每个音 100ms → 胜利感
 *
 * 浏览器兼容性：
 * - 使用 webkitAudioContext 兼容 Safari
 * - AudioContext 在用户首次交互后创建（浏览器自动播放策略）
 *
 * 性能考虑：
 * - AudioContext 使用单例模式（useRef 缓存）
 * - 音效播放完毕后自动停止（osc.stop），避免内存泄漏
 */

'use client';

import { useCallback, useRef, useState, useEffect } from 'react';

/**
 * Hook 返回值接口
 */
interface UseSoundReturn {
  playCorrect: () => void;    // 播放正确音效
  playError: () => void;      // 播放错误音效
  playComplete: () => void;    // 播放完成音效
  isMuted: boolean;           // 当前是否静音
  toggleMute: () => void;     // 切换静音状态
}

/**
 * 音效 Hook
 *
 * @returns UseSoundReturn 包含播放函数和静音状态
 */
export const useSound = (): UseSoundReturn => {
  // 静音状态，持久化到 localStorage
  const [isMuted, setIsMuted] = useState(false);
  // AudioContext 实例缓存（单例模式）
  const audioCtxRef = useRef<AudioContext | null>(null);

  /**
   * 从 localStorage 恢复静音设置
   * 在 useEffect 中执行，避免 SSR 报错
   */
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('schulte-muted');
      if (stored === 'true') setIsMuted(true);
    }
  }, []);

  /**
   * 同步静音设置到 localStorage
   */
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('schulte-muted', String(isMuted));
    }
  }, [isMuted]);

  /**
   * 获取/创建 AudioContext
   *
   * 使用单例模式避免重复创建。
   * AudioContext 创建后会被浏览器缓存，重复创建浪费资源。
   *
   * @returns AudioContext 实例，SSR 时返回 null
   */
  const getCtx = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      // webkitAudioContext 兼容 Safari（旧版本）
      audioCtxRef.current = new (
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      )();
    }
    return audioCtxRef.current;
  }, []);

  /**
   * 播放单个音调
   *
   * 核心函数，所有音效都通过此函数合成。
   *
   * 信号链：OscillatorNode → GainNode → destination（扬声器）
   *
   * 音量包络：
   * - 起始：0.3（30% 音量）
   * - 结束：0.001（几乎静音）
   * - 衰减曲线：指数衰减（模拟自然音效衰减）
   *
   * @param frequency - 频率（Hz），决定音高
   * @param duration - 持续时间（ms）
   * @param type - 波形类型（sine/square/sawtooth/triangle）
   * @param startTime - 开始时间（可选，用于序列播放）
   */
  const playTone = useCallback(
    (frequency: number, duration: number, type: OscillatorType = 'sine', startTime?: number) => {
      if (isMuted) return;  // 静音时不播放
      const ctx = getCtx();
      if (!ctx) return;

      // 创建振荡器（产生波形）
      const osc = ctx.createOscillator();
      // 创建增益节点（控制音量）
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.value = frequency;

      // 音量包络：快速起音，指数衰减
      gain.gain.setValueAtTime(0.3, startTime ?? ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.001,  // 衰减到几乎静音
        (startTime ?? ctx.currentTime) + duration / 1000
      );

      // 连接节点：振荡器 → 增益 → 扬声器
      osc.connect(gain);
      gain.connect(ctx.destination);

      // 播放
      osc.start(startTime ?? ctx.currentTime);
      osc.stop((startTime ?? ctx.currentTime) + duration / 1000);
    },
    [isMuted, getCtx]
  );

  /**
   * 正确点击音效
   *
   * 800Hz 正弦波，80ms。
   * 短促清脆的"滴"声，给用户正面反馈。
   */
  const playCorrect = useCallback(() => {
    playTone(800, 80, 'sine');
  }, [playTone]);

  /**
   * 错误点击音效
   *
   * 300Hz 锯齿波，150ms。
   * 低沉的"嗡"声，给用户负面反馈。
   * 锯齿波比正弦波更"尖锐"，容易感知为错误。
   */
  const playError = useCallback(() => {
    playTone(300, 150, 'sawtooth');
  }, [playTone]);

  /**
   * 完成音效
   *
   * C5→E5→G5→C6 上升音阶，每个音 100ms。
   * 四个音调依次播放，营造胜利感。
   *
   * 音符频率：
   * - C5: 523.25 Hz（Do）
   * - E5: 659.25 Hz（Mi）
   * - G5: 783.99 Hz（Sol）
   * - C6: 1046.5 Hz（高八度 Do）
   */
  const playComplete = useCallback(() => {
    if (isMuted) return;
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    // 依次播放每个音，间隔 100ms
    notes.forEach((freq, i) => {
      playTone(freq, 100, 'sine', now + i * 0.1);
    });
  }, [isMuted, getCtx, playTone]);

  /**
   * 切换静音状态
   */
  const toggleMute = useCallback(() => {
    setIsMuted((m) => !m);
  }, []);

  return { playCorrect, playError, playComplete, isMuted, toggleMute };
};
