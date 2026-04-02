import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { supabase } from '../../../lib/supabaseClient'
import { verifyTurnstileToken } from '@/lib/verification/turnstileVerifier'

const REWARDS = [1, 3, 3, 3, 3]
const MAX_SIGN_NUM = 5

export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies()
    const oauthEmail = cookieStore.get('oauth_email')

    if (!oauthEmail?.value) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { turnstileToken } = body

    if (!turnstileToken) {
      return NextResponse.json(
        { error: 'Missing turnstile token' },
        { status: 400 }
      )
    }

    // 验证人机
    const verifyResult = await verifyTurnstileToken(turnstileToken)
    if (!verifyResult.success) {
      return NextResponse.json(
        { error: 'Human verification failed' },
        { status: 400 }
      )
    }

    // 查询用户
    const { data: user, error: userError } = await supabase
      .from('song_user')
      .select('id, points, membership_status, sign_num, sign_date')
      .eq('email', oauthEmail.value)
      .single()

    if (userError || !user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // 必须是免费用户
    if (user.membership_status !== 'free') {
      return NextResponse.json(
        { error: 'Check-in is only for free users' },
        { status: 403 }
      )
    }

    const currentSignNum = user.sign_num || 0

    // 签到次数已满
    if (currentSignNum >= MAX_SIGN_NUM) {
      return NextResponse.json(
        { error: 'All check-ins completed' },
        { status: 400 }
      )
    }

    // 今日已签到
    const today = new Date().toISOString().split('T')[0]
    if (user.sign_date === today) {
      return NextResponse.json(
        { error: 'Already checked in today' },
        { status: 400 }
      )
    }

    // 计算奖励并更新
    const reward = REWARDS[currentSignNum]
    const newSignNum = currentSignNum + 1
    const newPoints = (user.points || 0) + reward

    const { error: updateError } = await supabase
      .from('song_user')
      .update({
        sign_num: newSignNum,
        sign_date: today,
        points: newPoints,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id)

    if (updateError) {
      console.error('Check-in update error:', updateError)
      return NextResponse.json(
        { error: 'Failed to process check-in' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        sign_num: newSignNum,
        sign_date: today,
        points: newPoints,
        reward,
      },
    })
  } catch (error: any) {
    console.error('Check-in error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    )
  }
}
