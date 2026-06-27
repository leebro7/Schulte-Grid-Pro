/**
 * ============================================================
 * 轻提示组件 (components/Toast.tsx)
 * ============================================================
 *
 * 轻提示组件，用于显示游戏完成等短暂通知。
 *
 * 动画：
 * - 进入：从下方滑入 + 淡入 + 缩放（y: 50→0, scale: 0.9→1）
 * - 退出：向上滑出 + 淡出 + 缩放（y: 0→20, scale: 1→0.95）
 *
 * 位置：底部居中（bottom-8, left-1/2, -translate-x-1/2）
 * z-index: 50（高于游戏内容，低于弹窗）
 *
 * 样式：
 * - 渐变背景：from-cyan-500 to-blue-600
 * - 圆角：rounded-xl
 * - 阴影：shadow-2xl
 *
 * 交互：
 * - 点击 Toast 可手动关闭
 * - 自动关闭由父组件控制（3 秒后）
 */

'use client';

import { motion } from 'framer-motion';

/**
 * 组件 Props
 */
interface ToastProps {
  message: string;       // 提示消息
  visible: boolean;      // 是否可见
  onClose: () => void;   // 关闭回调
}

/**
 * Toast 组件
 *
 * @param props - 组件 Props
 * @returns JSX.Element | null
 */
export const Toast = ({ message, visible, onClose }: ToastProps) => {
  // 不可见时返回 null（完全移除 DOM）
  if (!visible) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold shadow-2xl"
      onClick={onClose}
    >
      {message}
    </motion.div>
  );
};
