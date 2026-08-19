# FIRE 计算器

FIRE（财务自由，提前退休）测算工具。输入当前年龄、可投资净资产、每月收支等数字，即可测算何时可以开始 FIRE、距离目标还有多久，以及资金预计能支持到几岁。所有计算均在浏览器本地完成，无需注册。

产品规则见 `PRD.md`，交互与文案规范见 `交互设计.md`。

## 技术栈

- React 19 + TypeScript（Vite 构建）
- 计算引擎为独立纯模块（`src/engine/`），Vitest 单元测试
- Node + Express 静态服务（生产部署用）
- pnpm 包管理

## 常用命令

```bash
pnpm install      # 安装依赖
pnpm dev          # 开发服务器（默认 http://localhost:5173）
pnpm test         # 运行引擎测试
pnpm typecheck    # 类型检查
pnpm build        # 类型检查 + 生产构建（输出 dist/）
pnpm start        # Express 服务 dist/（需先 build，默认端口 3000）
pnpm preview      # Vite 预览构建产物
```

## 目录结构

```
src/
  engine/          # 纯计算模块：fire.ts（模拟引擎）、validate.ts（校验）、format.ts（格式化）及测试
  components/      # NumberField、AssetChart、ResultsPanel 等 UI 组件
  App.tsx          # 页面编排：表单状态、校验联动、实时结果
  styles.css       # 设计令牌与全部样式（浅色背景、深蓝灰主色、单一强调色）
server/index.mjs   # Express 静态服务与 /api/health
```

## 部署

### GitHub Pages（自动部署）

推送到 `main` 分支即触发 `.github/workflows/deploy.yml`：CI 用 pnpm 安装依赖、执行 `pnpm build`，并把 `dist/` 发布到 GitHub Pages。首次使用需在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。构建使用相对资源路径（`vite.config.ts` 中 `base: './'`），适配项目站点子路径。

### 自托管 / 本地生产模式

```bash
pnpm build && pnpm start   # Express 服务 dist/，默认端口 3000
```

## 核心计算规则

- 目标资产 = FIRE 后月支出 × 12 ÷ 安全提取率（默认 4%，高级设置可改）
- 按月模拟：积累期月初加入储蓄后按实际收益率复利；FIRE 后月初提取支出后复利
- 100 岁前无法开始 FIRE 显示"100 岁前无法实现 FIRE"；FIRE 后资金撑过 100 岁显示 `inf` 并附解释——两者严格区分
- 支出超过收入不是输入错误，显示缺口提示，结果按"无法持续积累"处理
