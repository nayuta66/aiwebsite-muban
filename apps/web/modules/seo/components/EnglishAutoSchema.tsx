'use client'

import { JsonLd } from '@seo/components/JsonLd'
import {
  ORGANIZATION_ID,
  SITE_NAME,
  WEBSITE_ID,
  absoluteUrl,
} from '@seo/lib/schema'
import { useLocale } from 'next-intl'
import { usePathname } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'

// 自动注入页面级 Schema（多语言）：
// - WebPage（所有页面）
// - BreadcrumbList（非首页）
// - BlogPosting（博客文章页 /blog/*）
// - SoftwareApplication（站点级实体：由 layout 统一输出）
//
// 为什么做成客户端组件：
// - 站点使用 next-intl / App Router，多数页面标题与 description 在服务端生成。
// - 客户端可直接从 document.title / meta[name=description] 读取最终值，避免逐页手工维护 JSON-LD 文案。
const ROUTE_LABELS: Record<string, string> = {
  'ai-music-generator': 'AI Music Generator',
  'ai-text-to-song': 'AI Text to Song',
  'ai-lyrics-to-song': 'AI Lyrics to Song',
  'ai-lyrics-generator': 'AI Lyrics Generator',
  'ai-vocal-remover': 'AI Vocal Remover',
  'ai-song-cover': 'AI Song Cover',
  'ai-music-video-generator': 'AI Music Video Generator',
  blog: 'Blog',
  docs: 'Docs',
  posts: 'Posts',
  changelog: 'Changelog',
  pricing: 'Pricing',
  contact: 'Contact',
  about: 'About',
  subscriptions: 'Subscriptions',
  wechat: 'WeChat',
  music: 'Music',
  'music-history': 'Music History',
  'send-the-song': 'Send the Song',
}

function toTitleCaseFromSlug(value: string) {
  return value
    .split('-')
    .filter(Boolean)
    .map((part) => part.slice(0, 1).toUpperCase() + part.slice(1))
    .join(' ')
}

// 根据路径选择更具体的 WebPage 子类型（有助于提升主题相关性）
function getPageTypes(pathname: string) {
  if (pathname === '/about') return ['AboutPage', 'WebPage']
  if (pathname === '/contact') return ['ContactPage', 'WebPage']
  if (pathname === '/blog') return ['CollectionPage', 'WebPage']
  if (pathname === '/pricing') return ['CollectionPage', 'WebPage']
  return ['WebPage']
}

// 仅在“产品强相关页”补充 SoftwareApplication，避免把所有页面都硬贴成软件应用导致主题不一致
function shouldIncludeSoftwareApplication(pathname: string) {
  if (pathname === '/') return true
  return [
    '/ai-music-generator',
    '/ai-text-to-song',
    '/ai-lyrics-to-song',
    '/ai-lyrics-generator',
    '/ai-vocal-remover',
    '/ai-song-cover',
    '/ai-music-video-generator',
  ].includes(pathname)
}

export default function EnglishAutoSchema() {
  const locale = useLocale()
  // 使用 next/navigation 的 pathname，确保拿到真实 URL（包含 locale 前缀的那种）
  const pathname = usePathname()
  const [title, setTitle] = useState<string | null>(null)
  const [description, setDescription] = useState<string | null>(null)
  const [ogImage, setOgImage] = useState<string | null>(null)
  const [publishedTime, setPublishedTime] = useState<string | null>(null)
  const [modifiedTime, setModifiedTime] = useState<string | null>(null)

  useEffect(() => {
    const updateFromDocument = () => {
      setTitle(document.title || null)
      setDescription(
        document
          .querySelector('meta[name="description"]')
          ?.getAttribute('content') || null
      )
      setOgImage(
        document
          .querySelector('meta[property="og:image"]')
          ?.getAttribute('content') || null
      )
      setPublishedTime(
        document
          .querySelector('meta[property="article:published_time"]')
          ?.getAttribute('content') || null
      )
      setModifiedTime(
        document
          .querySelector('meta[property="article:modified_time"]')
          ?.getAttribute('content') || null
      )
    }

    // 等待本次路由渲染/Head 更新后再读取 meta（避免拿到旧值）
    const timeout = window.setTimeout(updateFromDocument, 0)
    return () => window.clearTimeout(timeout)
  }, [locale, pathname])

  const data = useMemo(() => {
    // 用当前 URL 生成 canonical（包含 locale 前缀的路径）
    const url = absoluteUrl(pathname ?? '/')

    // 面包屑（BreadcrumbList）：只有非首页才输出
    const rawSegments = (pathname ?? '/').split('/').filter(Boolean)
    // 去掉 locale 前缀段（例如 /de/pricing -> ['pricing']），避免面包屑出现 “de”
    const localePrefixed = rawSegments.length > 0 && rawSegments[0] === locale
    const segments =
      rawSegments.length > 0 && rawSegments[0] === locale
        ? rawSegments.slice(1)
        : rawSegments
    const pathnameWithoutLocale = `/${segments.join('/')}`
    const types = getPageTypes(pathnameWithoutLocale)
    const localePrefix = localePrefixed ? `/${locale}` : ''
    const breadcrumbItems =
      segments.length === 0
        ? null
        : [
            {
              '@type': 'ListItem',
              position: 1,
              name: SITE_NAME,
              item: absoluteUrl(localePrefix || '/'),
            },
            ...segments.map((segment, index) => {
              const itemPath = `${localePrefix}/${segments
                .slice(0, index + 1)
                .join('/')}`
              const name =
                ROUTE_LABELS[segment] ??
                (index === segments.length - 1 && title
                  ? title.replace(` | ${SITE_NAME}`, '')
                  : toTitleCaseFromSlug(segment))
              return {
                '@type': 'ListItem',
                position: index + 2,
                name,
                item: absoluteUrl(itemPath),
              }
            }),
          ]

    const webPage: Record<string, unknown> = {
      '@type': types,
      '@id': `${url}#webpage`,
      url,
      name: title ?? SITE_NAME,
      description: description ?? undefined,
      isPartOf: { '@id': WEBSITE_ID },
      publisher: { '@id': ORGANIZATION_ID },
      inLanguage: locale,
    }

    const graph = [webPage]
    if (breadcrumbItems) {
      graph.push({
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: breadcrumbItems,
      })
      webPage.breadcrumb = { '@id': `${url}#breadcrumb` }
    }

    // 博客文章页：补充 BlogPosting（如果页面有 og:image / article:*_time，会自动带上）
    if (pathnameWithoutLocale.startsWith('/blog/')) {
      const blogPosting = {
        '@type': 'BlogPosting',
        '@id': `${url}#blogposting`,
        url,
        headline: title ?? SITE_NAME,
        description: description ?? undefined,
        image: ogImage ? [ogImage] : undefined,
        datePublished: publishedTime ?? undefined,
        dateModified: modifiedTime ?? undefined,
        author: { '@id': ORGANIZATION_ID },
        publisher: { '@id': ORGANIZATION_ID },
        mainEntityOfPage: { '@id': `${url}#webpage` },
        inLanguage: locale,
      }

      graph.push(blogPosting)
      webPage.mainEntity = { '@id': `${url}#blogposting` }
    }

    // SoftwareApplication 已作为“站点级 Schema”在 layout 中输出（全站共用），这里不重复输出。

    return {
      '@context': 'https://schema.org',
      '@graph': graph,
    }
  }, [
    description,
    locale,
    modifiedTime,
    ogImage,
    pathname,
    publishedTime,
    title,
  ])

  if (!data) return null

  // schema-org-page：页面级 JSON-LD（每个页面一个，方便排查与验证）
  return <JsonLd id="schema-org-page" data={data} />
}
