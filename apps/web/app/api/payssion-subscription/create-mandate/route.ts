/**
 * Payssion 订阅授权API
 * 负责创建 Customer 和 Mandate，为自动订阅做准备
 * 完全独立于现有支付流程
 */
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { supabase } from '@/lib/supabaseClient'
import { PayssionSubscriptionService } from '@/lib/payssion-subscription-service'
import { DailyAnalyticsService } from '@/lib/services/dailyAnalyticsService'

export async function POST(req: Request) {
  try {
    const {
      membershipLevelId,
      paymentMethod,
      isYearly,
      isMobile = false,
      trialDays,
    } = await req.json()
    // 0. 检查环境变量开关 - 如果关闭则转发到一次性支付接口
    const enableAutoSubscription =
      process.env.NEXT_PUBLIC_PAYSSION_ENABLE_AUTO === 'true'
    if (!enableAutoSubscription) {
      console.log(
        '[Payssion Subscription] Feature disabled, forwarding to one-time payment'
      )

      // 调用一次性支付的API逻辑
      const subscribeApiUrl = `${
        process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
      }/api/membership/subscribe`
      const response = await fetch(subscribeApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: req.headers.get('cookie') || '', // 转发cookie
        },
        body: JSON.stringify({
          membershipLevelId,
          isYearly,
          paymentMethod: 'other',
          paymentChannel: paymentMethod,
          isMobile,
        }),
      })

      const data = await response.json()
      return NextResponse.json(data, { status: response.status })
    }
    // 1. 验证支付方式是否支持订阅
    if (!PayssionSubscriptionService.isSubscriptionSupported(paymentMethod)) {
      return NextResponse.json(
        {
          error: `Payment method ${paymentMethod} does not support subscriptions. Supported methods: ${PayssionSubscriptionService.SUPPORTED_SUBSCRIPTION_METHODS.join(
            ', '
          )}`,
        },
        { status: 400 }
      )
    }

    // 2. 获取当前用户 - 从cookie中获取用户信息
    const cookieStore = await cookies()
    const oauthEmail = cookieStore.get('oauth_email')

    if (!oauthEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 从song_user表获取完整用户信息
    const { data: user, error: userError } = await supabase
      .from('song_user')
      .select('id, email, username, country') // 获取Payssion Customer需要的字段
      .eq('email', oauthEmail.value)
      .single()

    if (userError || !user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // 3. 获取会员等级信息 - 复用现有逻辑
    const mappedLevelId = isYearly
      ? membershipLevelId === 1
        ? 4
        : membershipLevelId === 2
        ? 5
        : membershipLevelId === 3
        ? 6
        : membershipLevelId
      : membershipLevelId

    const { data: membershipLevel, error: levelError } = await supabase
      .from('song_membership_level')
      .select('id, name, price, currency, duration_days, points') // 获取订阅所需的所有字段
      .eq('id', mappedLevelId)
      .single()

    if (levelError || !membershipLevel) {
      return NextResponse.json(
        { error: 'Invalid membership level' },
        { status: 400 }
      )
    }

    const payssionService = new PayssionSubscriptionService()

    // 4. 创建Payssion Customer - 传输用户基本信息
    // 入参映射：user.email -> Customer.email, user.id -> Customer.reference
    const payssionCustomer = await payssionService.createCustomer({
      id: user.id, // 作为reference传给Payssion
      email: user.email, // 作为email传给Payssion
      username: user.username || 'User', // 可选的用户名
    })

    // 5. 创建Payssion Mandate - 传输支付授权信息
    // 入参映射：paymentMethod -> payment_method, 固定web -> terminal_type
    const payssionMandate = await payssionService.createMandate(
      payssionCustomer.id, // Payssion返回的customer_id
      paymentMethod // 前端选择的支付方式：card_ru/sberpay_ru/yoomoney_ru
    )

    // 6. 准备订阅参数 - 为后续订阅创建准备数据
    const subscriptionParams = {
      mandateId: payssionMandate.id,
      amount: parseFloat(membershipLevel.price), // song_membership_level.price
      currency:
        membershipLevel.currency === 'dollar'
          ? 'USD'
          : membershipLevel.currency, // 处理货币映射
      description: `${membershipLevel.name} 订阅`, // song_membership_level.name
      intervalUnit: isYearly ? 'year' : ('month' as 'year' | 'month'), // 前端选择转换
      intervalCount: 1, // 固定值
      times: -1, // 无限次续费
      trialEnd: trialDays
        ? new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000).toISOString()
        : undefined,
    }

    // 7. 创建 pending 订单
    const orderNumber = `PAYSSION-${Date.now()}-${Math.floor(Math.random() * 1000)}-${
      isMobile ? 'M' : 'P'
    }`
    const { data: order, error: orderError } = await supabase
      .from('song_order')
      .insert({
        email: user.email,
        country: user.country,
        user_id: user.id,
        order_number: orderNumber,
        product_id: membershipLevel.id.toString(),
        amount: parseFloat(membershipLevel.price),
        currency:
          membershipLevel.currency === 'dollar'
            ? 'USD'
            : membershipLevel.currency.toUpperCase(),
        status: 'pending',
        payment_method: 'payssion_subscription',
      })
      .select()
      .single()

    if (orderError) {
      console.error('Failed to create order:', orderError)
      throw new Error('Failed to create order')
    }

    // 记录订单创建事件到分析系统
    try {
      await DailyAnalyticsService.increment('created_orders_count', 1)
    } catch (analyticsError) {
      console.error('Failed to update analytics:', analyticsError)
      // 不中断主流程，继续执行
    }

    // 8. 保存到本地数据库（为webhook处理准备）
    const { data: subscription, error: subscriptionError } = await supabase
      .from('song_payssion_subscriptions')
      .insert({
        user_id: user.id,
        payssion_customer_id: payssionCustomer.id,
        payssion_mandate_id: payssionMandate.id,
        payssion_subscription_id: null, // 暂时为空，等订阅创建后更新
        membership_level_id: membershipLevel.id,
        interval_unit: subscriptionParams.intervalUnit,
        interval_count: subscriptionParams.intervalCount,
        times: subscriptionParams.times,
        payment_method: paymentMethod,
        status: 'pending', // 等待授权完成
      })
      .select()
      .single()

    if (subscriptionError) {
      console.error('Failed to save subscription record:', subscriptionError)
      throw new Error('Failed to save subscription record')
    }

    return NextResponse.json({
      subscriptionId: subscription.id,
      orderId: order.id,
      orderNumber: orderNumber,
      mandateId: payssionMandate.id,
      authorizationUrl: payssionMandate.action?.redirect_to_url?.url,
      customerId: payssionCustomer.id,
      status: payssionMandate.status,
      subscriptionParams, // 返回给前端，用于显示订阅信息
    })
  } catch (error: any) {
    console.error('Create mandate error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create mandate' },
      { status: 500 }
    )
  }
}

/**
 * 获取用户当前的订阅列表
 */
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
