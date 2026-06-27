/**
 * ============================================================
 * 入口页 (app/page.tsx)
 * ============================================================
 *
 * 首页（Server Component）。
 *
 * 职责：
 * - 仅导入并渲染 GameBoard 客户端组件
 *
 * 为什么是 Server Component？
 * - 减少客户端 JavaScript 体积
 * - 首屏 HTML 不包含 JavaScript 即可渲染基本结构
 * - GameBoard 作为客户端组件，处理所有交互逻辑
 *
 * 数据流：
 * page.tsx (Server) → GameBoard (Client) → 子组件
 */

import { GameBoard } from '@/components/GameBoard';

/**
 * 首页组件
 *
 * @returns JSX.Element
 */
export default function Page() {
  return <GameBoard />;
}
