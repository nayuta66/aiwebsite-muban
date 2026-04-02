<!-- OPENSPEC:START -->

# OpenSpec Instructions

These instructions are for AI assistants working in this project.

Always open `@/openspec/AGENTS.md` when the request:

- Mentions planning or proposals (words like proposal, spec, change, plan)
- Introduces new capabilities, breaking changes, architecture shifts, or big performance/security work
- Sounds ambiguous and you need the authoritative spec before coding

Use `@/openspec/AGENTS.md` to learn:

- How to create and apply change proposals
- Spec format and conventions
- Project structure and guidelines

Keep this managed block so 'openspec update' can refresh the instructions.

<!-- OPENSPEC:END -->

# Repository Guidelines

## Project Structure & Module Organization

Keep day-to-day work inside `apps/web`, the Next.js app that renders our user experience. Feature logic belongs in `modules/<feature>`, while reusable UI elements ship from `components/`. Cross-cutting services (Prisma access, tRPC routers, email flows) live under `packages/`, and locale-specific copy resides in `content/`. Automation helpers stay in `scripts/` and `tooling/`, and top-level workspace configs (`turbo.json`, `tsconfig.json`, `biome.json`) orchestrate the monorepo.

## Build, Test, and Development Commands

Run `pnpm install` once per checkout to hydrate all workspaces. Use `pnpm dev` (optionally `--filter <package>`) to launch Turbo and serve the web app at `http://localhost:3000`. Confirm production readiness with `pnpm build`, and rely on `pnpm lint` plus `pnpm format` to satisfy Biome before shipping. `pnpm e2e` starts the dev server and opens Cypress for end-to-end coverage. Database maintenance flows through `pnpm db:push`, `pnpm db:generate`, and `pnpm db:studio`—verify `.env.local` first.

## Coding Style & Naming Conventions

TypeScript is the default language; export types explicitly and justify any `any`. Follow Biome formatting: two-space indent, deterministic import order, and sorted tailwind-style class lists. Mirror the module boundary—server routes end in `page.tsx`, and client components use PascalCase file names such as `WalletConnectButton.tsx`.

## Testing Guidelines

Cypress specs live at `apps/web/cypress/e2e`; name each file after the feature (`playlist-share.cy.ts`). Keep scenarios idempotent by seeding data through API helpers instead of relying on fixtures in the database. Run the full smoke sweep with `pnpm e2e`; once headless support exists, prefer `pnpm --filter web test:e2e` in CI.

## Commit & Pull Request Guidelines

Commits follow Conventional Commit prefixes (`feat:`, `fix:`, `chore:`) with English summaries unless touching localized copy. Group related changes, reference issue IDs in bodies, and keep diffs limited to what you actively worked on. PRs should link test evidence (`pnpm build`, `pnpm e2e`), attach screenshots for UI updates, and call out schema or environment changes so reviewers can prepare.

## 快捷口令

- 当用户输入 `faith` 时，不直接执行具体操作，而是先返回一个编号菜单，让用户选择要执行的动作
- 返回菜单时使用中文，保持精简，格式如下：
- `1. 提交推送`
- `2. 同步快捷口令`
- 当用户在 `faith` 之后输入 `1` 时，表示执行“提交推送”流程
- “提交推送”流程要求如下：
- 先检查当前工作区变更，只提交本次任务直接相关的文件，不要把无关改动一起提交
- commit message 使用中文，并尽量带 Conventional Commit 前缀，例如 `fix:`、`feat:`、`refactor:`
- 默认推送到当前分支对应的远端分支
- 完成后必须用中文回复，并明确说明提交信息、commit hash、推送分支，以及是否有未提交的剩余改动
- 当用户在 `faith` 之后输入 `2` 时，表示执行“同步快捷口令”流程
- “同步快捷口令”流程要求如下：
- 将当前仓库中 `faith` 快捷口令的完整规则同步到 `/Users/bz/Desktop/web3/love_song_pro`、`/Users/bz/Desktop/web3/sass-ai-template`、`/Users/bz/Desktop/web3/musgen`、`/Users/bz/Desktop/web3/cueprompter`
- 如果目标仓库没有 `AGENTS.md`，则创建；如果已有 `AGENTS.md`，则更新其中的“快捷口令”段落，并尽量保留其他现有规则
- 完成后必须用中文回复，并明确说明已同步成功的仓库、失败的仓库，以及是否存在需要人工处理的冲突
- 如果用户输入了未定义编号，先提示编号无效，再重新展示当前可选菜单

## Environment & Configuration Tips

Clone `.env.local.example` to `.env.local` and supply required secrets before running dev servers or database commands. Never commit secrets—sanitized configuration files belong in version control, but `.env*` stays ignored. Coordinate large shifts (database migrations, auth providers) with the team to avoid clashing state.

# Next.js 开发规则

## SSR/客户端渲染规则

### ❌ 禁止直接访问 DOM API

```javascript
// 错误 - 会导致 500 错误
;<Tooltip.Portal container={document.body}>// 内容</Tooltip.Portal>

// 错误 - 服务端没有 window/document
const element = document.getElementById('myId')
window.localStorage.setItem('key', 'value')
```

### ✅ 正确的 DOM 访问方式

1. **环境检查**

```javascript
<Tooltip.Portal
  container={typeof window !== 'undefined' ? document.body : null}
>
  // 内容
</Tooltip.Portal>
```

2. **使用 useEffect**

```javascript
const [mounted, setMounted] = useState(false)

useEffect(() => {
  setMounted(true)
}, [])

if (!mounted) return null
// 渲染需要 DOM 的组件
```

3. **动态导入禁用 SSR**

```javascript
import dynamic from 'next/dynamic'

const ComponentWithDOM = dynamic(() => import('./Component'), {
  ssr: false,
})
```

### 核心原则

- 任何使用 `document`、`window`、`localStorage` 等浏览器 API 的代码必须先检查运行环境
- Portal 组件必须确保在服务端渲染时安全降级
- 涉及 DOM 操作的组件应考虑客户端渲染

### 常见错误场景

- Modal/Tooltip Portal 挂载
- 本地存储访问
- 事件监听器绑定
- 浏览器 API 调用
- 第三方库的客户端功能

### ⚠️ 实际案例：默认状态导致的 SSR 错误

```javascript
// 错误案例 - 会导致 SSR 500 错误
const [activeCategory, setActiveCategory] = useState < string > 'Style'

// 如果 Style 分支包含直接的 DOM 访问：
{
  activeCategory === 'Style' && (
    <Tooltip.Portal container={document.body}>
      {' '}
      // ❌ SSR 时会报错
      <div>内容</div>
    </Tooltip.Portal>
  )
}

// 正确做法
{
  activeCategory === 'Style' && (
    <Tooltip.Portal
      container={typeof window !== 'undefined' ? document.body : null}
    >
      <div>内容</div>
    </Tooltip.Portal>
  )
}
```

### 🔍 调试技巧

- 如果改变组件的默认状态导致 500 错误，检查新状态分支中的 DOM 访问
- 使用 `typeof window !== 'undefined'` 检查客户端环境
- 在 createPortal 中使用条件容器：`container || null`

遵循这些规则可以避免 SSR 500 错误。

### 弹窗使用

统一用 apps/web/modules/shared/components/BaseModal.tsx
用法示例在 apps/web/app/[locale]/(marketing)/demo-1eaf6c/page.tsx
