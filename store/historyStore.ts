/**
 * ============================================================
 * 历史记录 Store (store/historyStore.ts)
 * ============================================================
 *
 * 管理用户的历史训练记录。
 *
 * 设计考虑：
 * - 独立于 gameStore，避免游戏状态变化触发历史记录重渲染
 * - 使用 persist 中间件自动同步到 localStorage
 * - 最多保留 100 条记录，防止 localStorage 溢出
 * - 记录按时间倒序排列（最新在前）
 *
 * 数据流向：
 * 游戏完成 → GameBoard 创建 HistoryRecord → addRecord → 持久化
 * Dashboard → 读取 records → 渲染列表/统计/图表
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { HistoryRecord } from '@/types';

/**
 * 历史记录状态接口
 *
 * records: 记录数组，按 createdAt 倒序排列
 * addRecord: 添加新记录
 * clearRecords: 清空所有记录
 * deleteRecord: 删除单条记录（预留，当前 UI 未使用）
 */
interface HistoryState {
  records: HistoryRecord[];
  addRecord: (record: HistoryRecord) => void;
  clearRecords: () => void;
  deleteRecord: (id: string) => void;
}

/**
 * Zustand 历史记录 Store
 *
 * localStorage key: 'schulte-history-storage'
 *
 * 使用 persist 中间件自动同步。
 * 无需 partialize，因为所有字段都需要持久化。
 */
export const useHistoryStore = create<HistoryState>()(
  persist(
    (set) => ({
      records: [],

      /**
       * 添加新记录
       *
       * 新记录插入数组开头（最新在前）。
       * 超过 100 条时截断尾部（最旧的记录被丢弃）。
       *
       * @param record - 新的历史记录
       */
      addRecord: (record) =>
        set((state) => ({
          records: [record, ...state.records].slice(0, 100),
        })),

      /**
       * 清空所有记录
       *
       * 用于"一键清空历史"功能。
       * 配合 Dashboard 的二次确认弹窗使用。
       */
      clearRecords: () => set({ records: [] }),

      /**
       * 删除单条记录
       *
       * @param id - 要删除的记录 ID
       *
       * 注意：当前 UI 未提供单条删除入口，此方法为预留扩展。
       */
      deleteRecord: (id) =>
        set((state) => ({
          records: state.records.filter((r) => r.id !== id),
        })),
    }),
    {
      name: 'schulte-history-storage',
    }
  )
);
