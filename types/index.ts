/**
 * ============================================================
 * 类型定义文件 (types/index.ts)
 * ============================================================
 *
 * 本文件定义整个应用所有共享的 TypeScript 类型和接口。
 * 包括：游戏模式、网格尺寸、网格单元、历史记录、游戏状态等。
 *
 * 设计原则：
 * - 使用 type 而非 union string，确保类型安全
 * - 使用 interface 定义复杂对象结构
 * - 所有类型均可导出供其他模块使用
 */

/**
 * 游戏类型枚举（联合类型）
 *
 * 定义所有可用的训练模式标识符。
 * 每个模式对应不同的游戏规则和网格生成逻辑：
 * - classic: 标准 5×5 数字网格，按 1-25 顺序点击
 * - advanced: 6×6 或 7×7 数字网格，挑战更大规模
 * - letter: 5×5 字母网格，按 A-Y 顺序点击（剔除 I、O 避免混淆）
 * - color: 5×5 数字网格，每个数字随机着色，需忽略颜色
 * - odd-even: 5×5 数字网格，先点奇数再点偶数（或反之）
 * - dynamic: 5×5 数字网格，每 2 秒随机交换两个数字位置
 */
export type GameMode =
  | 'classic'
  | 'advanced'
  | 'letter'
  | 'color'
  | 'odd-even'
  | 'dynamic';

/**
 * 网格尺寸类型
 *
 * 限制为 5、6、7 三种规格。
 * - 5: 经典模式（25 格）
 * - 6: 进阶模式（36 格）
 * - 7: 高级模式（49 格）
 */
export type GridSize = 5 | 6 | 7;

/**
 * 奇偶交替顺序
 *
 * 控制"奇偶交替"模式的点击顺序：
 * - odd-first: 先从小到大点奇数(1,3,5...25)，再点偶数(2,4,6...24)
 * - even-first: 先从小到大点偶数(2,4,6...24)，再点奇数(1,3,5...25)
 */
export type OddEvenOrder = 'odd-first' | 'even-first';

/**
 * 模式配置接口
 *
 * 用于配置驱动的模式列表渲染。
 * 可用于未来扩展为配置文件驱动的模式注册。
 */
export interface ModeConfig {
  id: GameMode;       // 模式标识
  label: string;      // 显示名称（中文）
  description: string; // 模式说明
}

/**
 * 网格单元数据
 *
 * 描述单个格子的完整数据。
 * 每个格子包含实际值（用于比对）和显示值（用于 UI），
 * 以及可选的颜色（色彩干扰模式专用）。
 */
export interface GridCell {
  value: string;           // 实际值，用于顺序比对（如 "1", "A", "3"）
  displayValue: string;    // 显示给用户的值（通常与 value 相同）
  color?: string;          // 色彩模式下的文字颜色（HEX 格式，如 "#ef4444"）
  originalIndex: number;   // 原始索引位置（用于调试和 key 生成）
}

/**
 * 历史记录条目
 *
 * 每次完成训练后生成一条记录，存入 historyStore。
 * 包含本次训练的全部元数据。
 */
export interface HistoryRecord {
  id: string;              // 唯一标识（UUID v4）
  mode: GameMode;          // 游戏模式
  modeLabel: string;       // 模式中文名（用于显示）
  gridSize: number;        // 网格规格（5/6/7）
  time: number;            // 用时（毫秒，精确到厘秒）
  createdAt: number;       // 完成时间戳（Date.now()）
}

/**
 * 游戏状态接口（Zustand Store 的 State 类型）
 *
 * 定义 gameStore 的完整状态形状，包括：
 * - 所有响应式状态字段
 * - 所有操作方法（setters 和 action）
 *
 * Zustand 约定：操作方法以 set 或动词开头。
 * 状态字段使用 is/has 前缀表示布尔值。
 */
export interface GameState {
  // ==================== 核心游戏状态 ====================

  mode: GameMode;                  // 当前选中的游戏模式
  gridSize: GridSize;              // 当前网格尺寸（仅 advanced 模式可变）
  oddEvenOrder: OddEvenOrder;      // 奇偶交替顺序（仅 odd-even 模式）
  cells: GridCell[];               // 网格数据数组（长度为 gridSize²）
  clickedSet: Set<number>;         // 已点击的格子索引集合（Set 保证唯一性）
  nextExpected: number;            // 下一个期望点击的位置（在 expectedSequence 中的索引）
  isRunning: boolean;              // 计时器是否运行中（首次点击后置为 true）
  isPaused: boolean;               // 是否暂停（Space 键切换）
  isComplete: boolean;             // 是否完成（所有格子点击完毕）
  elapsedTime: number;             // 已用时间（毫秒）
  expectedSequence: string[];      // 期望点击的值序列（用于比对）
  dynamicEnabled: boolean;         // 动态模式开关（每 2 秒交换格子位置）

  // ==================== 操作方法 ====================

  setMode: (mode: GameMode) => void;                    // 切换游戏模式
  setGridSize: (size: GridSize) => void;                // 设置网格尺寸
  setOddEvenOrder: (order: OddEvenOrder) => void;       // 设置奇偶顺序
  setCells: (cells: GridCell[]) => void;                // 设置网格数据
  setNextExpected: (n: number) => void;                 // 设置下一个期望位置
  setDynamicEnabled: (v: boolean) => void;              // 设置动态模式开关
  clickCell: (index: number) => void;                   // 处理格子点击
  startGame: () => void;                                // 开始游戏
  pauseGame: () => void;                                // 暂停游戏
  resumeGame: () => void;                               // 继续游戏
  resetGame: () => void;                                // 重置游戏
  setElapsedTime: (t: number) => void;                  // 更新已用时间
  shuffleCells: () => void;                             // 重新打乱格子
  swapRandomCells: () => void;                          // 动态模式：随机交换两个格子
}
