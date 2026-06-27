/**
 * ============================================================
 * 关于弹窗组件 (components/AboutModal.tsx)
 * ============================================================
 *
 * 关于弹窗，介绍舒尔特方格的起源、原理和数据参考。
 *
 * 动画：
 * - 遮罩层：淡入淡出（opacity 0→1）
 * - 弹窗：缩放 + 弹跳（spring 动画，damping: 20, stiffness: 300）
 *
 * 交互：
 * - 点击遮罩层外部：关闭
 * - 点击 ✕ 按钮：关闭
 * - 使用 AnimatePresence 处理退出动画
 *
 * 内容结构：
 * - 标题：什么是舒尔特方格？
 * - 起源：德国心理学家 Walter Schulte，1960 年代
 * - 原理：视觉广度、注意力集中性与分配能力
 * - 数据参考：普通人/飞行员/航天员的成绩对比
 * - 鼓励语
 */

'use client';

import { motion, AnimatePresence } from 'framer-motion';

/**
 * 组件 Props
 */
interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * AboutModal 组件
 *
 * @param props - 组件 Props
 * @returns JSX.Element
 */
export const AboutModal = ({ isOpen, onClose }: AboutModalProps) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            // spring 动画：模拟弹簧效果
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className="bg-gray-800 rounded-2xl p-6 max-w-md w-full border border-gray-600 shadow-2xl max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 头部 */}
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold text-white">什么是舒尔特方格？</h2>
              <button onClick={onClose} className="text-gray-400 hover:text-white text-xl leading-none">
                ✕
              </button>
            </div>

            {/* 内容 */}
            <div className="space-y-4 text-sm text-gray-300">
              <div>
                <h3 className="font-semibold text-cyan-400 mb-1">起源</h3>
                <p>
                  由德国心理学家 Walter Schulte 于 1960 年代发明，最初用于评估和训练飞行员的注意力与反应能力。
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-cyan-400 mb-1">原理</h3>
                <p>
                  通过快速搜索与定位数字，锻炼视觉广度、注意力的集中性与分配能力，同时提升阅读速度。
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-cyan-400 mb-1">数据参考</h3>
                <ul className="space-y-1 pl-4 list-disc">
                  <li>普通人（25格）：15 ~ 20 秒</li>
                  <li>中国飞行员平均：6.25 秒</li>
                  <li>
                    航天员杨利伟：<span className="text-emerald-400 font-semibold">3.04 秒</span> 🚀
                  </li>
                </ul>
              </div>

              <div className="pt-2 border-t border-gray-700">
                <p className="italic text-center text-cyan-300">
                  "每一次练习，都在重塑你的专注力。现在就开始吧！"
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
