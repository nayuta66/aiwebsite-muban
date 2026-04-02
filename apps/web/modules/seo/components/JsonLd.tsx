import type { ReactElement } from 'react'

// 用于输出 Schema.org JSON-LD 的通用组件：
// - JSON-LD 必须以 <script type="application/ld+json"> 形式内联到 HTML 中，搜索引擎才会识别。
// - 这里用 JSON.stringify 生成 JSON 字符串，并通过 dangerouslySetInnerHTML 输出。
type JsonLdValue =
  | Record<string, unknown>
  | Array<Record<string, unknown>>
  | string
  | number
  | boolean
  | null

export function JsonLd({
  id,
  data,
}: {
  id?: string
  data: JsonLdValue
}): ReactElement {
  return (
    <script
      id={id}
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD 规范要求 script 内是“原始 JSON 字符串”，这是行业标准做法。
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  )
}
