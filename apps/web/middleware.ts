import { routing } from '@i18n/routing'
import createMiddleware from 'next-intl/middleware'
import type { NextRequest } from 'next/server'
import { handleGeoLocation } from './app/utils/geoLocation'

const intlMiddleware = createMiddleware(routing)

export default async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const referer = req.headers.get('referer')
  const response = await intlMiddleware(req)
  // 如果是登录页面且有 referer

  console.log('faith=============pathname-pathname', pathname)
  if (pathname.includes('/auth/login') && referer) {
    try {
      const refererUrl = new URL(referer)

      // 确保 referer 来自同一网站且不是认证相关页面
      if (
        refererUrl.origin === req.nextUrl.origin &&
        !refererUrl.pathname.includes('/auth/') &&
        !refererUrl.pathname.includes('/api/')
      ) {
        console.log('保存返回路径:', refererUrl.pathname)

        // 获取响应并设置 cookie

        response.cookies.set('loginReturnPath', refererUrl.pathname, {
          path: '/',
          httpOnly: false, // 允许客户端 JavaScript 访问
          sameSite: 'lax', // 改为 lax，允许从外部 OAuth 跳转回来时携带 cookie
          maxAge: 60 * 5, // 5分钟过期
        })

        return response
      }
    } catch (e) {
      console.error('处理 referer 失败:', e)
    }
  }

  if (!req.cookies.has('register_referrer')) {
    // 优先级：gclid (Google Ads) > URL 参数 ref > HTTP Referer 头 > 'direct'
    let registerReferrer = 'direct'

    // 1. 先检查是否来自 Google Ads（有 gclid 参数）
    const gclid = req.nextUrl.searchParams.get('gclid')
    if (gclid) {
      registerReferrer = 'google_ads'
    } else {
      // 2. 尝试从 URL 参数获取 ref
      const refParam = req.nextUrl.searchParams.get('ref')
      if (refParam) {
        registerReferrer = refParam
      } else {
        // 3. 再从 HTTP Referer 头获取
        const httpReferer = req.headers.get('referer')
        if (httpReferer) {
          registerReferrer = httpReferer
        }
      }
    }

    console.log(`[middleware] Captured register_referrer: ${registerReferrer}`)

    response.cookies.set('register_referrer', registerReferrer, {
      maxAge: 60 * 60 * 24 * 30, // 30天
      path: '/',
      sameSite: 'lax',
      httpOnly: false,
    })
  }

  // 使用封装的地理位置处理函数
  const {
    country,
    isEU,
    response: geoResponse,
  } = handleGeoLocation(req, response, {
    // 可以传入自定义选项
    cookieMaxAge: 60 * 60 * 24 * 30, // 比如改成30天
    cookieSameSite: 'lax',
  })

  console.log(country, 'country', isEU)

  return geoResponse
}
//

export const config = {
  matcher: ['/((?!api|_next|.*\\..*).*)'],
}
