// 站点级 Schema 常量与构建器（只放“不会频繁变化”的信息）
// 说明：
// - `@id` 用于在 JSON-LD 的 @graph 里做实体引用（例如 WebSite.publisher -> Organization）。
// - 统一使用绝对 URL，避免搜索引擎在不同环境下解析出错。
import { SITE_SOFTWARE_APPLICATION_RATINGS } from '../data/siteRatings'

export const SITE_ORIGIN = 'https://www.sass-ai-template.ai'
export const SITE_NAME = 'sass-ai-template'
export const SUPPORT_EMAIL = 'support@sass-ai-template.ai'

// 稳定的实体 ID（建议长期保持不变，利于搜索引擎建立实体关联）
export const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`
export const WEBSITE_ID = `${SITE_ORIGIN}/#website`

// 把相对路径拼成绝对 URL（规范化 URL 输出）
export function absoluteUrl(pathname: string): string {
  return new URL(pathname, SITE_ORIGIN).toString()
}

// Organization：站点主体（品牌/公司/团队），用于 publisher、author、contact 等引用
export function organizationJsonLd() {
  return {
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: SITE_NAME,
    url: SITE_ORIGIN,
    logo: `${SITE_ORIGIN}/favicon_io/apple-touch-icon.png`,
    email: SUPPORT_EMAIL,
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: SUPPORT_EMAIL,
      },
    ],
  }
}

// WebSite：站点实体（用于表明这是一个网站，并与 Organization 关联）
export function websiteJsonLd() {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: `${SITE_ORIGIN}/`,
    name: SITE_NAME,
    publisher: { '@id': ORGANIZATION_ID },
  }
}

// SoftwareApplication：产品/工具实体（适用于 AI Music Generator 这类在线应用）
// 注意：这里是“全站共用的基础版本”，具体页面里会再补充 potentialAction / WebPage 关联等信息。
export function softwareApplicationJsonLd() {
  const ratings = SITE_SOFTWARE_APPLICATION_RATINGS

  return {
    '@type': 'SoftwareApplication',
    '@id': `${SITE_ORIGIN}/#softwareapplication`,
    name: SITE_NAME,
    url: SITE_ORIGIN,
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    aggregateRating: ratings.aggregateRating,
    review: ratings.reviews.map((review) => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: review.authorName },
      datePublished: review.datePublished,
      name: review.reviewTitle,
      reviewBody: review.reviewBody,
      reviewRating: {
        '@type': 'Rating',
        ratingValue: review.ratingValue,
        bestRating: 5,
        worstRating: 1,
      },
    })),
  }
}
