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

---

## 设计规范 - 配色方案

本项目采用专业音乐制作软件风格的深色主题，参考 SOUNDRAW 设计语言。

### A. 主色调：深色/黑色 (Dark Mode)

| 用途 | 颜色 | 色值 |
|------|------|------|
| 主背景 | 纯黑 | `#000000` |
| 次背景/卡片 | 深灰 | `#1A1A1A` |
| 边框/分隔线 | 暗灰 | `#2D2D2D` |

**设计理由：**
- 专业感：模仿 Ableton Live、FL Studio、Logic Pro 等专业音乐软件的界面风格
- 视觉舒适：适合长时间注视屏幕，减少眼部疲劳
- 凸显内容：深色背景让波形图、按钮和文字更加突出

### B. 强调色

| 用途 | 颜色 | 色值 | 场景 |
|------|------|------|------|
| 品牌渐变起始 | 淡黄色 | `#eff2b2` | 品牌渐变、装饰背景 |
| 品牌渐变结束 | 薄荷绿 | `#d5ffe8` | 品牌渐变、装饰背景 |
| 按钮/CTA色 | 亮黄色 | `#fff990` | 主要 CTA 按钮、关键操作 |
| 高亮色 | 酸性黄 | `#FFE500` | 关键卖点、波形高亮、能量感元素 |

**颜色寓意：**
- 淡黄→薄荷绿渐变：代表"自然"、"清新"、"创造力"
- 亮黄色按钮：代表"能量"、"活力"，醒目且符合音乐的潮流属性

### C. 字体颜色

| 用途 | 颜色 | 色值 |
|------|------|------|
| 主标题 | 纯白 | `#FFFFFF` |
| 正文/副标题 | 浅灰 | `rgba(255,255,255,0.8)` |
| 次要文字 | 中灰 | `rgba(255,255,255,0.6)` |
| 禁用/占位符 | 暗灰 | `rgba(255,255,255,0.3)` |

### D. 渐变规范

主品牌渐变（用于装饰、背景）：
```css
background: linear-gradient(135deg, #eff2b2 0%, #d5ffe8 100%);
```

### E. 设计原则

1. **高对比度**：确保文字在深色背景上清晰可读
2. **克制使用强调色**：霓虹色仅用于 CTA 和关键元素，避免视觉疲劳
3. **层级分明**：通过不同灰度区分内容层级
4. **一致性**：全站保持统一的配色语言
