const BASE_URL = 'https://www.sass-ai-template.ai'

// 根据 Next.js `[locale]` 路由规则，生成当前页面的 canonical 绝对地址
const localePathMap: Record<string, string> = {
  en: '',
  de: '/de',
  es: '/es',
  fr: '/fr',
  ja: '/ja',
  ko: '/ko',
  pt: '/pt',
  ru: '/ru',
  th: '/th',
  vi: '/vi',
  'zh-CN': '/zh-CN',
  'zh-HK': '/zh-HK',
  'zh-TW': '/zh-TW',
}

// `routePath` 传入页面的 pathname（例如 `/pricing`），会自动补全 locale 前缀
export function buildCanonicalUrl(locale: string, routePath = ''): string {
  const localePath = localePathMap[locale] ?? ''

  if (!routePath) return `${BASE_URL}${localePath}`

  const normalizedRoutePath = routePath.startsWith('/')
    ? routePath
    : `/${routePath}`

  return `${BASE_URL}${localePath}${normalizedRoutePath}`
}
