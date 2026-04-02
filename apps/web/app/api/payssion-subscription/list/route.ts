/**
 * 获取用户的 Payssion 订阅列表
 */
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { supabase } from '@/lib/supabaseClient'

export async function GET(req: Request) {
  try {
    const cookieStore = await cookies()
    const oauthEmail = cookieStore.get('oauth_email')

    if (!oauthEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 获取用户信息
    const { data: user, error: userError } = await supabase
      .from('song_user')
      .select('id')
      .eq('email', oauthEmail.value)
      .single()

    if (userError || !user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // 获取用户订阅列表
    const { data: subscriptions, error: subscriptionError } = await supabase
      .from('song_payssion_subscriptions')
      .select(
        `
        id,
        payssion_subscription_id,
        status,
        current_period_start,
        current_period_end,
        times,
        times_completed,
        interval_unit,
        interval_count,
        payment_method,
        created_at,
        song_membership_level:membership_level_id (
          id,
          name,
          price,
          currency
        )
      `
      )
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (subscriptionError) {
      throw subscriptionError
    }

    return NextResponse.json(subscriptions || [])
  } catch (error: any) {
    console.error('Get subscriptions error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to get subscriptions' },
      { status: 500 }
    )
  }
}
