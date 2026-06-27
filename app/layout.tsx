/**
 * ============================================================
 * 根布局 (app/layout.tsx)
 * ============================================================
 *
 * 所有页面都渲染在此布局内。
 *
 * 职责：
 * 1. 设置 HTML lang 属性（zh-CN），帮助浏览器正确渲染中文
 * 2. 设置默认 dark 类，启用深色模式
 * 3. 导入全局样式（globals.css）
 * 4. 配置 SEO 元数据
 *
 * 注意：这是一个 Server Component（没有 'use client'）。
 * 所有客户端交互由 GameBoard 组件处理。
 */

import type { Metadata } from 'next';
import './globals.css';

/**
 * SEO 元数据
 *
 * 用于：
 * - <title> 标签
 * - <meta name="description"> 标签
 * - 社交分享（Open Graph）
 */
export const metadata: Metadata = {
  title: '舒尔特方格 Pro —— 注意力训练全能工具',
  description: '通过舒尔特方格训练你的注意力、视觉广度和反应速度。支持多种模式、数据看板、趋势分析。',
};

/**
 * 根布局组件
 *
 * @param children - 子组件（page.tsx 渲染的内容）
 * @returns JSX.Element
 */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
