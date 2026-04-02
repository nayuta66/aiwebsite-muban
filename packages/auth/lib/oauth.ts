import { OAuth2RequestError } from 'arctic'
import { db } from 'database'
import { logger } from 'logs'
import { cookies } from 'next/headers'
import { createSessionCookie } from './cookies'
import { createSession, generateSessionToken } from './sessions'

export function createOauthRedirectHandler(
  providerId: string,
  createAuthorizationTokens: () => {
    state: string
    codeVerifier?: string
    url: URL
  }
) {
  return async () => {
    const cookieStore = await cookies()
    const { url, state, codeVerifier } = createAuthorizationTokens()

    cookieStore.set(`${providerId}_oauth_state`, state, {
      httpOnly: true,
      secure: process.env.NODE_ENV !== 'development',
      path: '/',
      maxAge: 60 * 60,
      sameSite: 'lax',
    })

    if (codeVerifier) {
      // store code verifier as cookie
      cookieStore.set('code_verifier', codeVerifier, {
        secure: process.env.NODE_ENV !== 'development',
        path: '/',
        httpOnly: true,
        maxAge: 60 * 10, // 10 min
      })
    }

    return Response.redirect(url)
  }
}

// 这里是辅助函数的定义
// function serializeCookieOptions(options: {
//   httpOnly?: boolean
//   secure?: boolean
//   sameSite?: 'strict' | 'lax' | 'none'
//   path?: string
//   maxAge?: number
// }) {
//   const parts = []

//   if (options.httpOnly) parts.push('HttpOnly')
//   if (options.secure) parts.push('Secure')
//   if (options.sameSite) parts.push(`SameSite=${options.sameSite}`)
//   if (options.path) parts.push(`Path=${options.path}`)
//   if (options.maxAge) parts.push(`Max-Age=${options.maxAge}`)

//   return parts.join('; ')
// }

// serializeCookieOptions 函数简化为只处理cookie选项
function serializeCookieOptions(options: {
  httpOnly?: boolean
  secure?: boolean
  sameSite?: 'strict' | 'lax' | 'none'
  path?: string
  maxAge?: number
}) {
  const parts = []

  if (options.httpOnly) parts.push('HttpOnly')
  if (options.secure) parts.push('Secure')
  if (options.sameSite) parts.push(`SameSite=${options.sameSite}`)
  if (options.path) parts.push(`Path=${options.path}`)
  if (options.maxAge) parts.push(`Max-Age=${options.maxAge}`)

  return parts.join('; ')
}

export function createOauthCallbackHandler(
  providerId: string,
  validateAuthorizationCode: (
    code: string,
    codeVerifier?: string,
    referrer?: string // ⭐ 新增参数
  ) => Promise<{
    email: string
    name?: string
    id: string
    avatar?: string
  }>
) {
  return async (req: Request) => {
    const cookieStore = await cookies()
    const url = new URL(req.url)
    const code = url.searchParams.get('code')
    const state = url.searchParams.get('state')
    const storedState =
      cookieStore.get(`${providerId}_oauth_state`)?.value ?? null
    const storedCodeVerifier = cookieStore.get('code_verifier')?.value ?? null

    // ⭐ 新增：从 cookie 中读取 register_referrer
    const registerReferrer =
      cookieStore.get('register_referrer')?.value ?? 'direct'
    console.log(
      `[oauth-callback] register_referrer from cookie: ${registerReferrer}`
    )

    console.log('faith=============code', code)
    console.log('faith=============state', state)
    console.log('faith=============storedState', storedState)
    console.log(
      'faith=============faithfaithfaithfaithfaithfaithfaithfaithfaithfaithfaithfaithfaith'
    )

    if (!code || !state || !storedState || state !== storedState) {
      logger.error(
        `Invalid state or code parameters for provider ${providerId}`
      )

      return new Response(null, {
        status: 400,
      })
    }

    console.log('faith=============8888888888888888888888888888888???')

    const cookieOptions = {
      // 只在 HTTPS 连接中传输 cookie
      secure: process.env.NODE_ENV === 'production', // 生产环境为 true，开发环境为 false

      // Cookie 的 SameSite 属性，用于防止 CSRF 攻击
      sameSite: 'lax' as const, // 允许在用户点击链接时发送 cookie

      // Cookie 的作用路径
      path: '/', // 在整个网站都可以访问这个 cookie

      // Cookie 的过期时间（以秒为单位）
      // maxAge: 60 * 60 * 24 * 7 // 7天
      maxAge: 60 * 60 * 24 * 1, // 1天
      // 60 秒 * 60 分钟 * 24 小时 * 7 天 = 604800 秒
    }

    console.log(
      'faith=============99999999999998999999',
      code,
      storedCodeVerifier
    )
    try {
      const oauthUser = await validateAuthorizationCode(
        code,
        storedCodeVerifier ?? undefined,
        registerReferrer // ⭐ 传递 referrer
      )

      console.log('faith=============7777777777777777777777777777', oauthUser)
      const headers = new Headers()

      // 使用 cookieStore 读取登录返回路径
      const loginReturnPath = cookieStore.get('loginReturnPath')?.value
      console.log(
        'faith=============loginReturnPath from cookieStore:',
        loginReturnPath
      )
      console.log('faith=============all cookies:', cookieStore.getAll())

      // 设置重定向目标：如果有保存的路径则使用它，否则默认为首页
      const redirectTarget = loginReturnPath
        ? decodeURIComponent(loginReturnPath)
        : '/'
      console.log('faith=============redirectTarget:', redirectTarget)
      headers.set('Location', redirectTarget)

      // 清除 loginReturnPath cookie（已使用）
      if (loginReturnPath) {
        cookieStore.delete('loginReturnPath')
      }

      // headers.set('Location', '/')
      console.log('faith=============888888888888888888888888888')

      // 先编码cookie的值
      const encodedEmail = encodeURIComponent(oauthUser.email)
      const encodedId = encodeURIComponent(oauthUser.id)

      // 使用编码后的值设置cookie
      headers.append(
        'Set-Cookie',
        `oauth_email=${encodedEmail}; ${serializeCookieOptions(cookieOptions)}`
      )
      headers.append(
        'Set-Cookie',
        `oauth_id=${encodedId}; ${serializeCookieOptions(cookieOptions)}`
      )

      if (oauthUser.name) {
        const encodedName = encodeURIComponent(oauthUser.name)
        headers.append(
          'Set-Cookie',
          `oauth_name=${encodedName}; ${serializeCookieOptions(cookieOptions)}`
        )
      }

      if (oauthUser.avatar) {
        const encodedAvatar = encodeURIComponent(oauthUser.avatar)
        headers.append(
          'Set-Cookie',
          `oauth_avatar=${encodedAvatar}; ${serializeCookieOptions(
            cookieOptions
          )}`
        )
      }

      console.log('faith=============oauthUser', oauthUser)
      return new Response(null, {
        status: 302,
        headers,
      })
    } catch (e) {
      logger.error('Could not handle oAuth request', e)

      if (e instanceof OAuth2RequestError) {
        return new Response(null, {
          status: 400,
        })
      }

      return new Response(null, {
        status: 500,
      })
    }
  }
}
