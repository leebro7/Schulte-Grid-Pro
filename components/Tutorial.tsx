/**
 * ============================================================
 * 引导教程组件 (components/Tutorial.tsx)
 * ============================================================
 *
 * 首次访问引导教程，4 步分区域高亮说明。
 *
 * 实现原理：
 * 1. 半透明遮罩层覆盖全屏（bg-black/40 + backdrop-blur-sm）
 * 2. 使用 CSS mask-image 在遮罩层"挖洞"，露出目标区域
 *    - 径向渐变：从目标区域中心向外，透明→黑色
 *    - 遮罩层的黑色部分不透明，透明部分显示下方内容
 * 3. 目标区域添加脉动发光边框（box-shadow 动画）
 * 4. 底部显示提示文案和导航按钮
 *
 * 交互：
 * - 点击遮罩空白区域：跳过教程
 * - 上一步/下一步：切换步骤
 * - 跳过：关闭教程并标记已查看
 * - 完成：关闭教程并标记已查看
 *
 * 步骤配置：
 * - Step 1: 高亮网格区域，说明游戏玩法
 * - Step 2: 高亮计时器，说明计时规则
 * - Step 3: 高亮模式切换，说明模式选择
 * - Step 4: 高亮数据看板，说明数据记录
 *
 * 定位：
 * - 使用 fixed inset-0 覆盖全屏
 * - z-index: 100（高于其他所有元素）
 * - 提示卡片使用 bottom-8 定位在底部
 */

'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * 组件 Props
 */
interface TutorialProps {
  active: boolean;     // 是否激活教程
  onClose: () => void;  // 关闭教程回调
}

/**
 * 引导步骤配置
 *
 * 每步包含：
 * - title: 步骤标题
 * - text: 提示文案
 * - targetSelector: 目标元素的选择器（用于获取 DOM 位置）
 */
const STEPS = [
  {
    title: '开始游戏',
    text: '从 1 开始，按顺序点击所有数字，越快越好！',
    targetSelector: '[data-tutorial="grid"]',
  },
  {
    title: '计时器',
    text: '点击第一个数字自动开始计时，点完最后一个自动结束。',
    targetSelector: '[data-tutorial="timer"]',
  },
  {
    title: '模式切换',
    text: '切换不同模式，挑战你的注意力极限！',
    targetSelector: '[data-tutorial="modes"]',
  },
  {
    title: '数据看板',
    text: '你的每一次训练都会被记录，在这里查看进步轨迹。',
    targetSelector: '[data-tutorial="dashboard"]',
  },
];

/**
 * Tutorial 组件
 *
 * @param props - 组件 Props
 * @returns JSX.Element
 */
export const Tutorial = ({ active, onClose }: TutorialProps) => {
  // 当前步骤索引
  const [step, setStep] = useState(0);
  // 目标元素的边界矩形（用于定位高亮）
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

  /**
   * 获取目标元素的边界矩形
   *
   * 使用 document.querySelector 查找目标元素，
   * 然后调用 getBoundingClientRect 获取位置和尺寸。
   *
   * 注意：如果目标元素未找到（如移动端看板隐藏），
   * targetRect 为 null，不显示高亮。
   */
  useEffect(() => {
    if (!active) return;
    const target = document.querySelector(STEPS[step].targetSelector);
    if (target) {
      setTargetRect(target.getBoundingClientRect());
    }
  }, [active, step]);

  /**
   * 下一步
   *
   * 如果是最后一步，调用 onClose 关闭教程。
   * 否则递增 step。
   */
  const handleNext = () => {
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    } else {
      onClose();
    }
  };

  /**
   * 上一步
   */
  const handlePrev = () => {
    if (step > 0) setStep(step - 1);
  };

  /**
   * 跳过教程
   */
  const handleSkip = () => onClose();

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm"
          onClick={handleSkip}
        >
          {targetRect && (
            <>
              {/* 遮罩层"挖洞" */}
              <div
                className="absolute inset-0"
                style={{
                  // 径向渐变：目标区域透明，其余黑色（遮罩）
                  maskImage: `radial-gradient(ellipse ${targetRect.width + 40}px ${targetRect.height + 40}px at ${targetRect.left + targetRect.width / 2}px ${targetRect.top + targetRect.height / 2}px, transparent 0%, transparent 99%, black 100%)`,
                  WebkitMaskImage: `radial-gradient(ellipse ${targetRect.width + 40}px ${targetRect.height + 40}px at ${targetRect.left + targetRect.width / 2}px ${targetRect.top + targetRect.height / 2}px, transparent 0%, transparent 99%, black 100%)`,
                }}
              />
              {/* 高亮边框：脉动发光效果 */}
              <motion.div
                className="absolute border-2 border-cyan-400 rounded-xl"
                animate={{
                  // 跟随目标位置
                  x: targetRect.left - 8,
                  y: targetRect.top - 8,
                  width: targetRect.width + 16,
                  height: targetRect.height + 16,
                  // 脉动发光：box-shadow 动画
                  boxShadow: [
                    '0 0 8px 2px rgba(34,211,238,0.6)',
                    '0 0 20px 6px rgba(34,211,238,0.9)',
                    '0 0 8px 2px rgba(34,211,238,0.6)',
                  ],
                }}
                transition={{ boxShadow: { repeat: Infinity, duration: 2 } }}
                style={{ pointerEvents: 'none' }}
              />
            </>
          )}

          {/* 提示卡片 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-gray-800/95 backdrop-blur rounded-2xl p-6 max-w-sm w-[90%] border border-gray-600 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 步骤标题 */}
            <div className="text-lg font-semibold text-white mb-2">
              {STEPS[step].title}
            </div>
            {/* 步骤文案 */}
            <div className="text-sm text-gray-300 mb-4">
              {STEPS[step].text}
            </div>

            {/* 导航 */}
            <div className="flex items-center justify-between">
              {/* 步骤指示器（圆点） */}
              <div className="flex gap-1.5">
                {STEPS.map((_, i) => (
                  <div
                    key={i}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      i === step ? 'bg-cyan-400' : 'bg-gray-600'
                    }`}
                  />
                ))}
              </div>
              {/* 按钮组 */}
              <div className="flex gap-2">
                {step > 0 && (
                  <button
                    onClick={handlePrev}
                    className="px-3 py-1.5 text-sm rounded-lg bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors"
                  >
                    上一步
                  </button>
                )}
                <button
                  onClick={handleNext}
                  className="px-3 py-1.5 text-sm rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:opacity-90 transition-opacity"
                >
                  {step === STEPS.length - 1 ? '完成' : '下一步'}
                </button>
                <button
                  onClick={handleSkip}
                  className="px-3 py-1.5 text-sm rounded-lg text-gray-400 hover:text-gray-200 transition-colors"
                >
                  跳过
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
