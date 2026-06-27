# 舒尔特方格 Pro —— 注意力训练全能工具

基于 **Next.js 14 (App Router)** + **TypeScript** + **Tailwind CSS** + **Zustand** + **Framer Motion** 构建的专业注意力训练 Web 应用。

## ✨ 功能特性

### 🎮 6 种训练模式

| 模式                | 说明                                           |
| :------------------ | :--------------------------------------------- |
| **经典 5×5** | 标准顺序点击 1→2→3→...→25                  |
| **规模进阶**  | 6×6 / 7×7 可选，挑战更大网格                 |
| **字母模式**  | 按字母表顺序 A→B→C→...→Y 点击（剔除 I、O） |
| **色彩干扰**  | 数字随机着色，需忽略颜色按数字顺序点击         |
| **奇偶交替**  | 先奇后偶或先偶后奇，支持切换                   |
| **动态模式**  | 每 2 秒随机交换两个数字位置                    |

### 📊 数据看板

- 总训练次数、今日训练次数统计
- 当前模式最佳成绩
- 最近 10 次成绩趋势图（Recharts）
- 历史记录列表（最多 100 条）
- 一键导出 CSV
- 清空历史（带二次确认）

### 🎯 引导教程

- 首次访问自动弹出 4 步引导
- 高亮区域脉动发光效果
- 支持跳过和上一步/下一步

### 🎨 视觉与交互

- 深邃太空灰 + 霓虹蓝绿渐变主题
- 深色/浅色模式一键切换
- 网格入场动画、点击水波纹效果
- 错误点击抖动反馈
- 响应式设计（桌面/平板/手机）

### 🔊 音效系统

- Web Audio API 合成音效（无需外部文件）
- 正确/错误/完成三种音效
- 全局静音开关

### ⌨️ 键盘快捷键

| 快捷键    | 功能              |
| :-------- | :---------------- |
| `R`     | 重置当前模式      |
| `M`     | 切换下一个模式    |
| `D`     | 切换深色/浅色模式 |
| `H`     | 显示/隐藏数据看板 |
| `Space` | 暂停/继续计时     |

## 🚀 快速开始

### 本地运行

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build

# 生产模式
npm run start
```

### 部署到 Vercel

```bash
# 安装 Vercel CLI
npm i -g vercel

# 部署
npx vercel --prod
```

或直接推送至 GitHub，在 Vercel 中导入仓库即可零配置部署。

## 📁 项目结构

```
schulte-grid-pro/
├── app/
│   ├── layout.tsx          # 根布局
│   ├── page.tsx            # 入口页
│   └── globals.css         # 全局样式
├── components/
│   ├── GameBoard.tsx       # 主游戏组件
│   ├── Grid.tsx            # 网格组件
│   ├── Timer.tsx           # 计时器
│   ├── ModeSelector.tsx    # 模式切换栏
│   ├── Dashboard.tsx       # 数据看板
│   ├── Tutorial.tsx        # 引导教程
│   ├── AboutModal.tsx      # 关于弹窗
│   └── Toast.tsx           # 轻提示
├── store/
│   ├── gameStore.ts        # Zustand 主 store
│   └── historyStore.ts     # 历史记录 store
├── hooks/
│   ├── useTimer.ts         # 计时器 Hook
│   └── useSound.ts         # 音效 Hook
├── types/
│   └── index.ts            # TypeScript 类型
├── tailwind.config.js
├── package.json
└── README.md
```

## 🏆 成绩参考

| 水平           | 25格用时             |
| :------------- | :------------------- |
| 普通人         | 15 ~ 20 秒           |
| 中国飞行员平均 | 6.25 秒              |
| 航天员杨利伟   | **3.04 秒** 🚀 |

## 📄 License

MIT
