/**
 * ============================================================
 * 游戏主状态 Store (store/gameStore.ts)
 * ============================================================
 *
 * 使用 Zustand 管理全局游戏状态。
 *
 * 架构设计：
 * - 使用 persist 中间件将用户偏好持久化到 localStorage
 * - partialize 控制只持久化设置项（模式、尺寸等），不持久化游戏过程状态
 * - 网格数据在每次重置时重新生成，保证随机性
 *
 * 状态分类：
 * 1. 持久化状态（写入 localStorage）：mode, gridSize, oddEvenOrder, dynamicEnabled
 * 2. 临时状态（仅内存）：cells, clickedSet, isRunning, isPaused, isComplete, elapsedTime
 *
 * 性能考虑：
 * - clickedSet 使用 Set 而非 Array，保证 O(1) 查找
 * - generateCells 使用 Fisher-Yates 洗牌算法，保证等概率随机
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { GameState, GameMode, GridSize, OddEvenOrder, GridCell } from '@/types';

/**
 * 字母表常量（25个字母）
 *
 * 剔除 I 和 O 的原因：
 * - I 与数字 1 形近
 * - O 与数字 0 形近
 * 在快速识别场景中容易混淆，故剔除。
 */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'.split('');

/**
 * 色彩干扰模式使用的颜色池
 *
 * 选择五种高对比度颜色：
 * - 红 (#ef4444): 醒目，容易引起注意
 * - 蓝 (#3b82f6): 冷静，与红形成对比
 * - 绿 (#22c55e): 与红蓝均不同色
 * - 橙 (#f97316): 暖色调，与蓝绿对比
 * - 紫 (#a855f7): 冷色调，与红橙对比
 *
 * 颜色随机分配，用户需忽略颜色按数字顺序点击。
 */
const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#f97316', '#a855f7'];

/**
 * Fisher-Yates 洗牌算法（Knuth Shuffle）
 *
 * 算法步骤：
 * 1. 从最后一个元素开始，向前遍历
 * 2. 对每个位置 i，随机选择 [0, i] 范围内的索引 j
 * 3. 交换位置 i 和 j 的元素
 *
 * 特性：
 * - 每个排列出现的概率相等（1/n!）
 * - 原地排序，空间复杂度 O(1)
 * - 时间复杂度 O(n)
 *
 * @param arr - 待打乱的数组
 * @returns 打乱后的新数组（不修改原数组，创建副本）
 *
 * @example
 * shuffle([1, 2, 3, 4, 5]); // 可能返回 [3, 1, 5, 2, 4]
 */
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]; // 创建副本，避免修改原数组
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 生成网格数据
 *
 * 根据游戏模式生成对应的值序列，然后创建 GridCell 数组并随机打乱。
 *
 * 各模式的值序列生成规则：
 * - letter: A-Y（25个字母）
 * - odd-even: 奇数序列 + 偶数序列（或反之）
 * - 其他: 1 到 gridSize² 的数字序列
 *
 * @param mode - 游戏模式
 * @param gridSize - 网格尺寸
 * @param oddEvenOrder - 奇偶顺序
 * @returns { cells, expectedSequence }
 *   - cells: 打乱的 GridCell 数组（用于渲染）
 *   - expectedSequence: 期望点击的值序列（用于比对）
 */
function generateCells(
  mode: GameMode,
  gridSize: GridSize,
  oddEvenOrder: OddEvenOrder
): { cells: GridCell[]; expectedSequence: string[] } {
  const total = gridSize * gridSize;
  let values: string[] = [];

  // 根据模式生成有序值序列
  if (mode === 'letter') {
    // 字母模式：取前 25 个字母（A-Y）
    values = LETTERS.slice(0, 25);
  } else if (mode === 'odd-even') {
    // 奇偶模式：分离奇数和偶数，按指定顺序合并
    const odds: string[] = [];
    const evens: string[] = [];
    for (let i = 1; i <= 25; i++) {
      if (i % 2 === 1) odds.push(String(i));
      else evens.push(String(i));
    }
    values = oddEvenOrder === 'odd-first' ? [...odds, ...evens] : [...evens, ...odds];
  } else {
    // 其他模式：生成 1 到 total 的数字序列
    values = Array.from({ length: total }, (_, i) => String(i + 1));
  }

  // 保存期望序列（用于比对点击顺序）
  const expectedSequence = [...values];

  // 创建 GridCell 对象并随机打乱
  const shuffled = shuffle(
    values.map((v, i) => ({
      value: v,
      displayValue: v,
      // 色彩模式下随机分配颜色，其他模式无颜色
      color: mode === 'color' ? COLORS[Math.floor(Math.random() * COLORS.length)] : undefined,
      originalIndex: i,
    }))
  );

  return { cells: shuffled, expectedSequence };
}

/**
 * Zustand 主 Store
 *
 * 使用 persist 中间件将部分状态持久化到 localStorage。
 * localStorage key: 'schulte-game-storage'
 *
 * partialize 函数决定哪些字段写入持久化：
 * - 持久化：用户偏好设置（模式、尺寸、奇偶顺序、动态开关）
 * - 不持久化：游戏过程数据（每次重置时重新生成）
 *
 * 为什么不在 store 初始化时生成 cells？
 * - persist 中间件在 hydration 时可能读到空数组
 * - GameBoard 组件在 useEffect 中调用 shuffleCells 确保数据就绪
 */
export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      // ==================== 初始状态 ====================
      mode: 'classic',              // 默认模式：经典 5×5
      gridSize: 5,                  // 默认尺寸：5×5
      oddEvenOrder: 'odd-first',    // 默认顺序：先奇后偶
      cells: [],                    // 初始为空，由组件初始化时填充
      clickedSet: new Set<number>(),// 已点击集合初始为空
      nextExpected: 0,              // 初始期望位置：0（第一个）
      isRunning: false,             // 初始未运行
      isPaused: false,              // 初始未暂停
      isComplete: false,            // 初始未完成
      elapsedTime: 0,               // 初始用时：0ms
      expectedSequence: [],         // 初始期望序列为空
      dynamicEnabled: false,        // 动态模式默认关闭

      // ==================== 模式设置 ====================

      /**
       * 切换游戏模式
       *
       * 切换后自动重置所有游戏状态并生成新网格。
       * 这是模式切换的唯一入口，确保状态一致性。
       *
       * @param mode - 新的游戏模式
       */
      setMode: (mode) => {
        const { gridSize, oddEvenOrder } = get();
        const { cells, expectedSequence } = generateCells(mode, gridSize, oddEvenOrder);
        set({
          mode,
          cells,
          expectedSequence,
          clickedSet: new Set<number>(),
          nextExpected: 0,
          isRunning: false,
          isPaused: false,
          isComplete: false,
          elapsedTime: 0,
        });
      },

      /**
       * 设置网格尺寸（仅 advanced 模式）
       *
       * 6×6 = 36 格，7×7 = 49 格。
       * 切换尺寸后重新生成网格。
       *
       * @param gridSize - 新的网格尺寸
       */
      setGridSize: (gridSize) => {
        const { mode, oddEvenOrder } = get();
        const { cells, expectedSequence } = generateCells(mode, gridSize, oddEvenOrder);
        set({
          gridSize,
          cells,
          expectedSequence,
          clickedSet: new Set<number>(),
          nextExpected: 0,
          isRunning: false,
          isPaused: false,
          isComplete: false,
          elapsedTime: 0,
        });
      },

      /**
       * 设置奇偶顺序（仅 odd-even 模式）
       *
       * 切换顺序后重新生成网格。
       *
       * @param oddEvenOrder - 新的奇偶顺序
       */
      setOddEvenOrder: (oddEvenOrder) => {
        const { mode, gridSize } = get();
        const { cells, expectedSequence } = generateCells(mode, gridSize, oddEvenOrder);
        set({
          oddEvenOrder,
          cells,
          expectedSequence,
          clickedSet: new Set<number>(),
          nextExpected: 0,
          isRunning: false,
          isPaused: false,
          isComplete: false,
          elapsedTime: 0,
        });
      },

      // ==================== 简单 Setters ====================
      setCells: (cells) => set({ cells }),
      setNextExpected: (nextExpected) => set({ nextExpected }),
      setDynamicEnabled: (dynamicEnabled) => set({ dynamicEnabled }),

      /**
       * 处理格子点击
       *
       * 核心游戏逻辑，每次点击格子时调用。
       *
       * 执行流程：
       * 1. 前置检查：游戏是否完成/暂停，格子是否已点击
       * 2. 比对：cell.value 是否等于 expectedSequence[nextExpected]
       * 3. 更新：将索引加入 clickedSet，递增 nextExpected
       * 4. 状态：首次点击触发 isRunning=true，最后点击触发 isComplete=true
       *
       * 注意：计时器由 GameBoard 组件管理，不在 store 中处理。
       * 这样设计的好处是计时器逻辑集中，便于暂停/恢复。
       *
       * @param index - 被点击的格子在 cells 数组中的索引
       */
      clickCell: (index) => {
        const state = get();
        // 前置条件检查
        if (state.isComplete || state.isPaused) return;
        if (state.clickedSet.has(index)) return;

        // 获取当前格子的值
        const cell = state.cells[index];
        // 获取期望的下一个值
        const expectedValue = state.expectedSequence[state.nextExpected];

        // 值不匹配则忽略（不触发任何状态变化）
        if (cell.value !== expectedValue) return;

        // 创建新的 Set（不可变更新）
        const newClicked = new Set(state.clickedSet);
        newClicked.add(index);

        // 判断是否是首次点击（用于启动计时）
        const wasNotRunning = !state.isRunning;
        // 判断是否已完成（已点击数量等于总数量）
        const isNowComplete = newClicked.size === state.expectedSequence.length;

        set({
          clickedSet: newClicked,
          nextExpected: state.nextExpected + 1,
          isRunning: true,        // 首次点击启动计时
          isComplete: isNowComplete,
          isPaused: false,
        });
      },

      // ==================== 游戏控制 ====================
      startGame: () => set({ isRunning: true, isPaused: false }),
      pauseGame: () => set({ isPaused: true }),
      resumeGame: () => set({ isPaused: false }),

      /**
       * 重置游戏
       *
       * 保持当前模式和设置，重新生成网格。
       * 用于"重新开始"操作（R 键或重置按钮）。
       */
      resetGame: () => {
        const { mode, gridSize, oddEvenOrder } = get();
        const { cells, expectedSequence } = generateCells(mode, gridSize, oddEvenOrder);
        set({
          cells,
          expectedSequence,
          clickedSet: new Set<number>(),
          nextExpected: 0,
          isRunning: false,
          isPaused: false,
          isComplete: false,
          elapsedTime: 0,
        });
      },

      setElapsedTime: (elapsedTime) => set({ elapsedTime }),

      /**
       * 重新打乱格子
       *
       * 与 resetGame 类似，但语义上强调"打乱"。
       * 可用于未来添加"换一组数字"功能。
       */
      shuffleCells: () => {
        const { mode, gridSize, oddEvenOrder } = get();
        const { cells, expectedSequence } = generateCells(mode, gridSize, oddEvenOrder);
        set({
          cells,
          expectedSequence,
          clickedSet: new Set<number>(),
          nextExpected: 0,
          isRunning: false,
          isPaused: false,
          isComplete: false,
          elapsedTime: 0,
        });
      },

      /**
       * 动态模式：随机交换两个未点击格子的位置
       *
       * 由 GameBoard 的 useEffect 每 2 秒调用一次。
       *
       * 实现逻辑：
       * 1. 获取所有未点击的格子索引
       * 2. 随机选择两个不同的索引
       * 3. 交换它们在 cells 数组中的位置
       *
       * 注意：只交换位置，不改变 clickedSet 中的索引。
       * 因为 clickedSet 记录的是"位置"而非"值"。
       */
      swapRandomCells: () => {
        const { cells, clickedSet } = get();
        if (cells.length < 2) return;
        // 获取未点击的索引列表
        const available = cells
          .map((_, i) => i)
          .filter((i) => !clickedSet.has(i));
        if (available.length < 2) return;
        // 随机选两个位置
        const shuffled = shuffle(available);
        const [a, b] = [shuffled[0], shuffled[1]];
        // 交换位置
        const newCells = [...cells];
        [newCells[a], newCells[b]] = [newCells[b], newCells[a]];
        set({ cells: newCells });
      },
    }),
    {
      // persist 配置
      name: 'schulte-game-storage',  // localStorage key
      // 只持久化用户偏好设置
      partialize: (state) => ({
        mode: state.mode,
        gridSize: state.gridSize,
        oddEvenOrder: state.oddEvenOrder,
        dynamicEnabled: state.dynamicEnabled,
      }),
    }
  )
);
