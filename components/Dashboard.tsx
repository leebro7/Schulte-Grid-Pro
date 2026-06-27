/**
 * ============================================================
 * 数据看板组件 (components/Dashboard.tsx)
 * ============================================================
 *
 * 数据看板，展示训练统计和历史记录。
 *
 * 功能：
 * 1. 统计卡片：总训练次数、今日训练次数、当前模式最佳成绩
 * 2. 趋势图：最近 10 次成绩折线图（Recharts）
 * 3. 历史记录列表：最近 10 条
 * 4. 数据管理：导出 CSV、清空历史（带二次确认）
 * 5. 响应式：移动端折叠为底部抽屉
 *
 * 数据来源：
 * - useHistoryStore: 历史记录
 * - useGameStore: 当前模式（用于筛选模式专属统计）
 *
 * 图表：
 * - 使用 Recharts 的 LineChart
 * - X 轴：训练次数序号（1-10）
 * - Y 轴：用时（秒）
 * - 仅当有 2 条以上数据时显示
 *
 * 响应式：
 * - 桌面端 (lg+)：右侧固定宽度 (lg:w-80)
 * - 移动端：底部抽屉，点击展开/收起
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useHistoryStore } from '@/store/historyStore';
import { useGameStore } from '@/store/gameStore';
import type { HistoryRecord } from '@/types';

/**
 * 组件 Props
 */
interface DashboardProps {
  highlightRef?: React.RefObject<HTMLDivElement>;  // 引导教程高亮引用
}

/**
 * 模式中文名映射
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
 * 格式化相对时间
 *
 * 将时间戳转换为人类可读的相对时间描述。
 *
 * @param timestamp - 时间戳（毫秒）
 * @returns 相对时间字符串
 *
 * @example
 * formatRelativeTime(Date.now() - 30000);  // "刚刚"
 * formatRelativeTime(Date.now() - 300000); // "5分钟前"
 */
const formatRelativeTime = (timestamp: number): string => {
  const diff = Date.now() - timestamp;
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return '刚刚';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  return `${days}天前`;
};

/**
 * Dashboard 组件
 *
 * @param props - 组件 Props
 * @returns JSX.Element
 */
export const Dashboard = ({ highlightRef }: DashboardProps) => {
  // 从 store 读取状态
  const records = useHistoryStore((s) => s.records);
  const clearRecords = useHistoryStore((s) => s.clearRecords);
  const mode = useGameStore((s) => s.mode);

  // 本地 UI 状态
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  /**
   * 检测移动端
   *
   * 监听 window resize 事件，动态切换 isMobile 状态。
   * 断点：768px (md)。
   */
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // ==================== 统计计算 ====================

  // 总训练次数
  const totalCount = records.length;

  // 今日训练次数（基于本地日期字符串比较）
  const today = new Date().toDateString();
  const todayCount = records.filter(
    (r) => new Date(r.createdAt).toDateString() === today
  ).length;

  // 当前模式的最佳成绩
  const modeRecords = records.filter((r) => r.mode === mode);
  const bestTime = modeRecords.length > 0
    ? Math.min(...modeRecords.map((r) => r.time))
    : null;

  // 图表数据：最近 10 次，正序排列
  const chartData = modeRecords
    .slice(0, 10)
    .reverse()
    .map((r, i) => ({
      index: i + 1,
      time: Number((r.time / 1000).toFixed(2)),
    }));

  /**
   * 导出 CSV
   *
   * 将历史记录导出为 schulte_history.csv 文件。
   * 使用 Blob 创建文件，通过临时 <a> 元素触发下载。
   *
   * CSV 字段：模式, 规格, 用时(秒), 时间
   */
  const handleExportCSV = useCallback(() => {
    const header = '模式,规格,用时(秒),时间\n';
    const rows = records.map(
      (r) =>
        `${MODE_LABELS[r.mode] || r.mode},${r.gridSize}×${r.gridSize},${(r.time / 1000).toFixed(2)},${new Date(r.createdAt).toLocaleString()}`
    );
    const csv = header + rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'schulte_history.csv';
    a.click();
    URL.revokeObjectURL(url);
  }, [records]);

  /**
   * 清空历史记录
   */
  const handleClear = () => {
    clearRecords();
    setShowConfirmClear(false);
  };

  // ==================== 看板内容 ====================
  const content = (
    <div className="flex flex-col gap-4 w-full">
      {/* 统计卡片 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="bg-gray-800/60 rounded-xl p-3 border border-gray-700/50">
          <div className="text-xs text-gray-400">总训练次数</div>
          <div className="text-2xl font-bold text-cyan-400">{totalCount}</div>
        </div>
        <div className="bg-gray-800/60 rounded-xl p-3 border border-gray-700/50">
          <div className="text-xs text-gray-400">今日训练</div>
          <div className="text-2xl font-bold text-blue-400">{todayCount}</div>
        </div>
        <div className="bg-gray-800/60 rounded-xl p-3 border border-gray-700/50 col-span-2 sm:col-span-1">
          <div className="text-xs text-gray-400">当前模式最佳</div>
          <div className="text-lg font-bold text-emerald-400">
            {bestTime !== null
              ? `${MODE_LABELS[mode]} 🏆 ${(bestTime / 1000).toFixed(2)}s`
              : '暂无记录'}
          </div>
        </div>
      </div>

      {/* 趋势图 */}
      {chartData.length > 1 && (
        <div className="bg-gray-800/60 rounded-xl p-3 border border-gray-700/50">
          <div className="text-xs text-gray-400 mb-2">趋势图（最近10次）</div>
          <ResponsiveContainer width="100%" height={120}>
            <LineChart data={chartData}>
              <XAxis dataKey="index" tick={{ fontSize: 10, fill: '#9ca3af' }} />
              <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} />
              <Tooltip
                contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }}
                labelStyle={{ color: '#9ca3af' }}
                formatter={(value) => [`${value}s`, '用时']}
              />
              <Line
                type="monotone"
                dataKey="time"
                stroke="#22d3ee"
                strokeWidth={2}
                dot={{ fill: '#22d3ee', r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* 历史记录列表 */}
      <div className="bg-gray-800/60 rounded-xl p-3 border border-gray-700/50">
        <div className="flex justify-between items-center mb-2">
          <div className="text-xs text-gray-400">历史记录</div>
          <div className="flex gap-2">
            <button
              onClick={handleExportCSV}
              className="text-xs px-2 py-1 rounded bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors"
            >
              导出 CSV
            </button>
            <button
              onClick={() => setShowConfirmClear(true)}
              className="text-xs px-2 py-1 rounded bg-red-900/50 text-red-300 hover:bg-red-800/50 transition-colors"
            >
              清空
            </button>
          </div>
        </div>
        <div className="max-h-48 overflow-y-auto space-y-1">
          {records.length === 0 ? (
            <div className="text-xs text-gray-500 text-center py-4">暂无记录</div>
          ) : (
            records.slice(0, 10).map((r) => (
              <div
                key={r.id}
                className="text-xs text-gray-300 flex justify-between py-1 border-b border-gray-700/30"
              >
                <span>
                  {MODE_LABELS[r.mode]} {r.gridSize}×{r.gridSize}
                </span>
                <span className="text-cyan-400">{(r.time / 1000).toFixed(2)}s</span>
                <span className="text-gray-500">{formatRelativeTime(r.createdAt)}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 清空确认弹窗 */}
      <AnimatePresence>
        {showConfirmClear && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            onClick={() => setShowConfirmClear(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-gray-800 rounded-xl p-6 border border-gray-600 shadow-2xl max-w-sm mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-lg font-semibold text-white mb-2">确认清空？</div>
              <div className="text-sm text-gray-400 mb-4">此操作将删除所有历史记录，不可恢复。</div>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setShowConfirmClear(false)}
                  className="px-4 py-2 rounded-lg bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleClear}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-500 transition-colors"
                >
                  确认清空
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  // ==================== 响应式渲染 ====================

  // 移动端：底部抽屉
  if (isMobile) {
    return (
      <div ref={highlightRef} className="fixed bottom-0 left-0 right-0 z-40">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full py-3 bg-gray-800/90 backdrop-blur border-t border-gray-700 text-cyan-400 font-medium text-sm"
        >
          {isExpanded ? '收起数据看板 ▼' : '展开数据看板 ▲'}
        </button>
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: 'auto' }}
              exit={{ height: 0 }}
              className="overflow-y-auto max-h-[60vh] bg-gray-900/95 backdrop-blur p-4"
            >
              {content}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // 桌面端：侧边栏
  return (
    <div ref={highlightRef} className="w-full max-w-sm">
      {content}
    </div>
  );
};
