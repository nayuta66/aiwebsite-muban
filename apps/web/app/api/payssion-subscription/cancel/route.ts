/**
 * 取消 Payssion 订阅 API
 */
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { supabase } from '@/lib/supabaseClient'
import { PayssionSubscriptionService } from '@/lib/payssion-subscription-service'

export async function POST(req: Request) {
  try {
    const { subscriptionId } = await req.json()

    if (!subscriptionId) {
      return NextResponse.json(
        { error: 'Subscription ID is required' },
        { status: 400 }
      )
    }

    // 1. 验证用户身份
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

    // 2. 验证订阅所有权
    const { data: subscription, error: subscriptionError } = await supabase
      .from('song_payssion_subscriptions')
      .select('id, payssion_subscription_id, status, user_id')
      .eq('payssion_subscription_id', subscriptionId)
      .eq('user_id', user.id)
      .single()

    if (subscriptionError || !subscription) {
      return NextResponse.json(
        { error: 'Subscription not found or unauthorized' },
        { status: 404 }
      )
    }

    if (
      subscription.status !== 'active' &&
      subscription.status !== 'completed'
    ) {
      return NextResponse.json(
        { error: 'Subscription is not active' },
        { status: 400 }
      )
    }

    // 3. 调用 Payssion API 取消订阅
    const payssionService = new PayssionSubscriptionService()
    await payssionService.cancelSubscription(subscriptionId)

    // 4. 立即更新本地订阅状态(最优实践：立即反馈给用户)
    // Webhook 收到 subscription.canceled 事件后会再次确认状态
    await supabase
      .from('song_payssion_subscriptions')
      .update({
        status: 'cancelled',
        updated_at: new Date().toISOString(),
      })
      .eq('id', subscription.id)

    console.log(
      `✅ Subscription ${subscriptionId} canceled for user ${user.id}`
    )

    return NextResponse.json({
      message: 'Subscription canceled successfully',
      success: true,
    })
  } catch (error: any) {
    console.error('Cancel subscription error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to cancel subscription' },
      { status: 500 }
    )
  }
}
