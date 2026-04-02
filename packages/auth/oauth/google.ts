import { Google, generateCodeVerifier, generateState } from 'arctic'
import { getBaseUrl } from 'utils'
// import { NextApiResponse } from 'next'
import { redirect } from 'next/navigation'
import { NextRequest, NextResponse } from 'next/server'
import {
  createOauthCallbackHandler,
  createOauthRedirectHandler,
} from '../lib/oauth'
import { supabase } from '../../../apps/web/app/lib/supabaseClient'
import { resolveInitialPointsAndLog } from '../services/signupBonus'
import { logger } from 'logs'

const CALLBACK_URL =
  process.env.NODE_ENV === 'production'
    ? 'https://www.sass-ai-template.ai/api/oauth/google/callback'
    : 'http://localhost:3000/api/oauth/google/callback'

console.log(
  'faith=============process.env.GOOGLE_CLIENT_ID',
  process.env.GOOGLE_CLIENT_ID
)

const DOMAIN = 'https://your-domain.com'

export const googleAuth = new Google(
  process.env.GOOGLE_CLIENT_ID as string,
  process.env.GOOGLE_CLIENT_SECRET as string,
  CALLBACK_URL
)

const GOOGLE_PROIVDER_ID = 'google'

type GoogleUser = {
  sub: string
  email: string
  email_verified?: boolean
  picture?: string
  name: string
}
export const updateUser = async (
  username: string,
  email?: string,
  avatarUrl?: string,
  referrer?: string // ⭐ 新增参数
) => {
  const { data: existingUser, error: searchError } = await supabase
    .from('song_user')
    .select('*')
    .eq('email', email)
    .single()

  if (searchError && searchError.code !== 'PGRST116') {
    console.error('Error checking user:', searchError)
    throw searchError
  }
  console.log('existingUser', existingUser)

  if (existingUser) {
    const { data: updatedUser, error: updateError } = await supabase
      .from('song_user')
      .update({
        last_login_time: new Date().toISOString(),
        email: email || existingUser.email,
        avatar_url: avatarUrl || existingUser.avatar_url,
      })
      .eq('email', email)
      .select()
      .single()

    if (updateError) {
      console.error('Error updating user:', updateError)
      throw updateError
    }

    return updatedUser
  }

  const { points: initialPoints, ip } = await resolveInitialPointsAndLog(
    email as string
  )
  const { data: newUser, error: insertError } = await supabase
    .from('song_user')
    .insert([
      {
        username,
        email,
        avatar_url: avatarUrl,
        last_login_time: new Date().toISOString(),
        points: initialPoints,
        membership_status: 'free',
        membership_level: 'free',
        membership_start_date: null,
        membership_end_date: null,
        updated_at: new Date().toISOString(),
        register_ip: ip,
        register_referrer: referrer || 'direct', // ⭐ 保存 referrer
        register_source: 'Oauth2.0',
      },
    ])
    .select()
    .single()

  if (insertError) {
    console.error('Error creating user:', insertError)
    throw insertError
  }

  return newUser
}
export const googleRouteHandler = createOauthRedirectHandler(
  GOOGLE_PROIVDER_ID,
  () => {
    console.log('faith=============????-GOOGLE_PROIVDER_ID', GOOGLE_PROIVDER_ID)
    const state = generateState()
    const codeVerifier = generateCodeVerifier()
    // console.log('faith=============state-codeVerifier', state, codeVerifier)
    const url = googleAuth.createAuthorizationURL(state, codeVerifier, [
      'profile',
      'email',
    ])

    // console.log('faith=============url', url)

    return {
      state,
      url,
      codeVerifier,
    }
  }
)

export const googleCallbackRouteHandler = createOauthCallbackHandler(
  GOOGLE_PROIVDER_ID,
  async (code, verifier, registerReferrer) => {
    // ⭐ 添加 registerReferrer 参数
    console.log('faith=============code-verifier-', code, verifier)

    // 更精确的环境判断
    const isLocal = process.env.NODE_ENV === 'development'

    console.log('faith=============isLocal-code-verifier', isLocal)

    let googleUser: GoogleUser

    if (isLocal) {
      // 本地环境：请求远程验证接口
      try {
        const response = await fetch(
          'https://www.sass-ai-template.ai/api/oauth/google/validate',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              code,
              verifier,
            }),
          }
        )

        const { googleUser: remoteUser } = await response.json()
        console.log('faith=============remote user', remoteUser)
        googleUser = remoteUser
      } catch (error) {
        console.error('Remote validation failed:', error)
        throw new Error('Failed to validate with remote server')
      }
    } else {
      // 生产环境：使用本地验证逻辑
      try {
        const tokens = await googleAuth.validateAuthorizationCode(
          code,
          verifier as string
        )

        const googleUserResponse = await fetch(
          'https://openidconnect.googleapis.com/v1/userinfo',
          {
            headers: {
              Authorization: `Bearer ${tokens.accessToken()}`,
            },
          }
        )

        googleUser = await googleUserResponse.json()
      } catch (error) {
        console.error('Local validation failed:', error)
        throw new Error('Failed to validate locally')
      }
    }

    // ⭐ 使用从 middleware 传递过来的 registerReferrer
    const finalReferrer = registerReferrer || 'direct'
    console.log(
      `[google-callback] User email: ${googleUser.email}, referrer: ${finalReferrer}`
    )

    // 更新用户信息
    try {
      await updateUser(
        googleUser.name,
        googleUser.email,
        googleUser.picture,
        finalReferrer
      )
    } catch (error) {
      logger.error('更新用户信息失败：', error)
    }

    // 返回用户信息
    return {
      id: googleUser.sub,
      email: googleUser.email,
      name: googleUser.name,
      avatar: googleUser.picture,
    }
  }
)

// export async function googleCallbackRouteHandler(request: NextRequest) {
//   try {
//     const searchParams = request.nextUrl.searchParams
//     const code = searchParams.get('code')
//     const verifier = searchParams.get('verifier')

//     if (!code || !verifier) {
//       return new Response(null, {
//         status: 302,
//         headers: {
//           Location: '/auth/error?error=missing_parameters'
//         }
//       })
//     }

//     const tokens = await googleAuth.validateAuthorizationCode(code, verifier)

//     console.log('faith=============tokenstokens', tokens)

//     const googleUserResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
//       headers: {
//         Authorization: `Bearer ${tokens.accessToken()}`
//       }
//     })

//     if (!googleUserResponse.ok) {
//       throw new Error('Failed to fetch user info')
//     }

//     const googleUser = (await googleUserResponse.json()) as GoogleUser

//     const user = {
//       id: googleUser.sub,
//       email: googleUser.email,
//       name: googleUser.name,
//       avatar: googleUser.picture
//     }

//     console.log('faith=============user', user)

//     // 处理认证成功的情况，这里可以根据需要修改重定向地址和参数
//     return new Response(null, {
//       status: 302,
//       headers: {
//         Location: `/auth/success?email=${encodeURIComponent(user.email)}&name=${encodeURIComponent(user.name)}`
//       }
//     })
//   } catch (error) {
//     console.error('Google OAuth callback error:', error)
//     return new Response(null, {
//       status: 302,
//       headers: {
//         Location: '/auth/error?error=authentication_failed'
//       }
//     })
//   }
// }
