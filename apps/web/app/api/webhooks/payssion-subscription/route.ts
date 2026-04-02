/**
 * Payssion 自动订阅 Webhook 处理器
 * 处理标准的 Payssion 订阅事件，完全独立于现有的一次性支付webhook
 * 使用现有表结构最大化复用，只新增1个订阅核心表
 */
import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'
import { PayssionSubscriptionService } from '@/lib/payssion-subscription-service'

// 验证 Payssion 签名
function verifyPayssionSignature(req: Request, payload: string): boolean {
  const signature = req.headers.get('Payssion-Signature')
  if (!signature) return false

  const payssionService = new PayssionSubscriptionService()
  const webhookSecret = process.env.PAYSSION_WEBHOOK_SECRET_AUTO || ''
  return payssionService.verifyWebhookSignature(
    signature,
    payload,
    webhookSecret
  )
}

export async function POST(req: Request) {
  try {
    const payload = await req.text()
    const event = JSON.parse(payload)

    // 1. 验证签名
    if (!verifyPayssionSignature(req, payload)) {
      console.error('Invalid Payssion signature')
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }

    console.log(
      'Subscription webhook event:',
      event.type,
      event.data?.object?.id
    )

    // 2. 处理订阅专用事件
    switch (event.type) {
      case 'mandate.succeeded':
        await handleMandateSucceeded(event.data.object)
        break
      case 'mandate.canceled':
        await handleMandateCanceled(event.data.object)
        break
      case 'subscription.created':
        await handleSubscriptionCreated(event.data.object)
        break
      case 'payment.succeeded':
        await handleSubscriptionPaymentSucceeded(event.data.object)
        break
      case 'payment.failed':
        await handleSubscriptionPaymentFailed(event.data.object)
        break
      case 'subscription.canceled':
        await handleSubscriptionCanceled(event.data.object)
        break
      case 'subscription.completed':
        await handleSubscriptionCompleted(event.data.object)
        break
      default:
        console.log('Unhandled subscription event:', event.type)
    }

    return NextResponse.json({ received: true })
  } catch (error: any) {
    console.error('Subscription webhook error:', error)
    return NextResponse.json({ error: 'Processing failed' }, { status: 200 })
  }
}

// 处理授权成功 - 自动创建订阅
async function handleMandateSucceeded(mandate: any) {
  console.log('Mandate succeeded:', mandate.id)

  try {
    // 1. 查找对应的订阅记录
    const { data: subscription, error: subscriptionError } = await supabase
      .from('song_payssion_subscriptions')
      .select('*, song_membership_level(*)')
      .eq('payssion_mandate_id', mandate.id)
      .single()

    if (subscriptionError || !subscription) {
      console.error('Subscription record not found for mandate:', mandate.id)
      return
    }

    console.log('Found subscription record:', JSON.stringify(subscription))

    // 2. 创建 Payssion 订阅
    const payssionService = new PayssionSubscriptionService()
    const subscriptionParams = {
      mandateId: mandate.id,
      amount: parseFloat(subscription.song_membership_level.price),
      currency:
        subscription.song_membership_level.currency === 'dollar'
          ? 'USD'
          : subscription.song_membership_level.currency,
      description: `${subscription.song_membership_level.name} 订阅`,
      intervalUnit: subscription.interval_unit as any,
      intervalCount: subscription.interval_count,
      times: subscription.times,
    }
    console.log(
      'Creating subscription with params:',
      JSON.stringify(subscriptionParams)
    )
    const payssionSubscription = await payssionService.createSubscription(
      subscriptionParams
    )

    // 3. 更新本地订阅记录
    await supabase
      .from('song_payssion_subscriptions')
      .update({
        payssion_subscription_id: payssionSubscription.id,
        status: 'active',
        current_period_start: payssionSubscription.current_period_start,
        current_period_end: payssionSubscription.current_period_end,
        updated_at: new Date().toISOString(),
      })
      .eq('id', subscription.id)

    // 4. 更新 pending 订单，绑定 subscription_id
    await supabase
      .from('song_order')
      .update({
        subscription_id: payssionSubscription.id,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', subscription.user_id)
      .eq('payment_method', 'payssion_subscription')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1)

    console.log(`Subscription created successfully: ${payssionSubscription.id}`)
  } catch (error) {
    console.error('Error handling mandate success:', error)
  }
}

// 处理授权取消
async function handleMandateCanceled(mandate: any) {
  console.log('Mandate canceled:', mandate.id, mandate.failure_code)

  // 更新订阅状态为取消
  await supabase
    .from('song_payssion_subscriptions')
    .update({
      status: 'cancelled',
      updated_at: new Date().toISOString(),
    })
    .eq('payssion_mandate_id', mandate.id)
}

// 处理订阅创建确认
async function handleSubscriptionCreated(subscription: any) {
  console.log('Subscription created confirmation:', subscription.id)

  // 更新订阅状态和周期信息
  await supabase
    .from('song_payssion_subscriptions')
    .update({
      status: 'active',
      current_period_start: subscription.current_period_start,
      current_period_end: subscription.current_period_end,
      updated_at: new Date().toISOString(),
    })
    .eq('payssion_subscription_id', subscription.id)
}

// 处理订阅支付成功（续费）- 使用现有表结构
async function handleSubscriptionPaymentSucceeded(payment: any) {
  try {
    console.log('Subscription payment succeeded:', payment.id)

    // 验证这是订阅支付
    if (payment.source !== 'subscription') {
      console.log(
        'Not a subscription payment, skipping. Source:',
        payment.source
      )
      return
    }

    const subscriptionId = payment.source_id // ✅ 正确字段：source_id
    console.log('✅ Subscription ID from payment.source_id:', subscriptionId)

    // 1. 获取订阅信息
    const { data: subscription, error: subscriptionSelectError } =
      await supabase
        .from('song_payssion_subscriptions')
        .select('*, song_membership_level(*)')
        .eq('payssion_subscription_id', subscriptionId)
        .single()

    if (subscriptionSelectError || !subscription) {
      console.error(`Subscription not found: ${subscriptionId}`)
      return
    }

    // 2. 检查是否是首次支付
    const { data: existingOrder } = await supabase
      .from('song_order')
      .select('id, status')
      .eq('subscription_id', subscriptionId)
      .eq('payment_method', 'payssion_subscription')
      .single()

    let orderToProcess

    if (existingOrder && existingOrder.status === 'pending') {
      // 首次支付：更新 pending 订单为 paid
      const { data: updatedOrder } = await supabase
        .from('song_order')
        .update({
          status: 'paid',
          amount: parseFloat(payment.amount),
          currency: payment.currency,
          paypro_order_id: payment.id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingOrder.id)
        .select()
        .single()

      orderToProcess = updatedOrder
      console.log(`First payment: Updated order ${existingOrder.id} to paid`)
    } else {
      // 续费：创建新的 paid 订单
      const orderNumber = `PAYSSION-${Date.now()}-${Math.floor(
        Math.random() * 1000
      )}`
      const { data: renewalOrder, error: orderError } = await supabase
        .from('song_order')
        .insert({
          email: '',
          country: 'ru',
          user_id: subscription.user_id,
          order_number: orderNumber,
          product_id: subscription.membership_level_id.toString(),
          amount: parseFloat(payment.amount),
          currency: payment.currency,
          status: 'paid',
          payment_method: 'payssion_subscription',
          subscription_id: subscriptionId,
          paypro_order_id: payment.id,
        })
        .select()
        .single()

      if (orderError) {
        console.error('Failed to create renewal order:', orderError)
        return
      }

      orderToProcess = renewalOrder
      console.log(`Renewal payment: Created new order ${orderNumber}`)
    }

    // 3. 更新订阅完成次数（不再从 payment 获取 period,因为 payment 对象没有这些字段）
    await supabase
      .from('song_payssion_subscriptions')
      .update({
        times_completed: subscription.times_completed + 1,
        updated_at: new Date().toISOString(),
      })
      .eq('id', subscription.id)

    // 4. 计算会员到期时间（✅ 对齐 Stripe：使用当前时间 + duration_days）
    const membershipEndDate = new Date()
    membershipEndDate.setDate(
      membershipEndDate.getDate() +
        subscription.song_membership_level.duration_days
    )

    // 获取用户当前信息
    const { data: user, error: userSelectError } = await supabase
      .from('song_user')
      .select('points, membership_status, membership_level')
      .eq('id', subscription.user_id)
      .single()

    if (userSelectError) {
      console.error('Failed to get user info:', userSelectError)
      return
    }

    // 开通/续费套餐时直接设置为套餐的积分数量,不累加
    const newPoints = parseInt(subscription.song_membership_level.points || '0')

    // 5. 更新用户会员状态（复用现有song_user表字段）
    await supabase
      .from('song_user')
      .update({
        membership_status: 'active',
        membership_level: subscription.song_membership_level.name,
        membership_start_date: new Date().toISOString(), // ✅ 使用当前时间
        membership_end_date: membershipEndDate.toISOString(),
        points: newPoints,
        updated_at: new Date().toISOString(),
      })
      .eq('id', subscription.user_id)

    console.log('✅ 用户会员状态已更新')
    console.log('  - 会员等级:', subscription.song_membership_level.name)
    console.log('  - 结束日期:', membershipEndDate.toISOString())
    console.log('  - 旧积分:', user?.points || 0)
    console.log('  - 套餐积分:', subscription.song_membership_level.points || 0)
    console.log('  - 新积分(直接设置):', newPoints)

    // 6. 记录会员变更历史（复用现有song_membership_log表）
    await supabase.from('song_membership_log').insert({
      user_id: subscription.user_id,
      order_id: orderToProcess?.id || null,
      old_status: user?.membership_status || 'free',
      new_status: 'active',
      old_level: user?.membership_level || 'free',
      new_level: subscription.song_membership_level.name,
      start_date: new Date().toISOString(), // ✅ 使用当前时间
      end_date: membershipEndDate.toISOString(),
      change_reason:
        existingOrder?.status === 'pending'
          ? 'subscription_first_payment'
          : 'subscription_renewal',
      transaction_id: payment.id,
    })

    console.log(
      `Subscription payment succeeded for user ${
        subscription.user_id
      }, order: ${orderToProcess?.order_number || orderToProcess?.id}`
    )
  } catch (error) {
    console.error('Error handling subscription payment success:', error)
  }
}

// 处理订阅支付失败
async function handleSubscriptionPaymentFailed(payment: any) {
  try {
    console.log('Subscription payment failed:', payment.id)

    // 验证这是订阅支付
    if (payment.source !== 'subscription') {
      console.log('Not a subscription payment, skipping')
      return
    }

    const subscriptionId = payment.source_id // ✅ 正确字段：source_id

    // 1. 获取订阅信息
    const { data: subscription, error: subscriptionSelectError } =
      await supabase
        .from('song_payssion_subscriptions')
        .select('*, song_user(email)')
        .eq('payssion_subscription_id', subscriptionId)
        .single()

    if (subscriptionSelectError || !subscription) {
      console.error(`Subscription not found: ${subscriptionId}`)
      return
    }

    // 2. 创建失败订单记录（复用现有song_order表）
    const orderNumber = `PAYSSION-${Date.now()}-${Math.floor(
      Math.random() * 1000
    )}-FAILED`
    await supabase.from('song_order').insert({
      email: '',
      user_id: subscription.user_id,
      order_number: orderNumber,
      product_id: subscription.membership_level_id.toString(),
      amount: parseFloat(payment.amount || '0'),
      currency: payment.currency || 'USD',
      status: 'failed',
      payment_method: 'payssion_subscription',
      subscription_id: subscriptionId,
      paypro_order_id: payment.id,
    })

    // 3. 发送支付失败通知
    console.log(
      `Payment failed for subscription ${subscriptionId}, user: ${subscription.song_user?.email}`
    )

    // 4. 检查连续失败次数（查询最近的失败订单）
    const { data: recentFailedOrders } = await supabase
      .from('song_order')
      .select('id')
      .eq('user_id', subscription.user_id)
      .eq('payment_method', 'payssion_subscription')
      .eq('status', 'failed')
      .gte(
        'created_at',
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
      )

    if (recentFailedOrders && recentFailedOrders.length >= 3) {
      // 连续失败3次，暂停订阅
      await supabase
        .from('song_payssion_subscriptions')
        .update({
          status: 'paused',
          updated_at: new Date().toISOString(),
        })
        .eq('id', subscription.id)

      console.log(
        `Subscription ${subscriptionId} paused due to repeated payment failures`
      )
    }
  } catch (error) {
    console.error('Error handling subscription payment failure:', error)
  }
}

// 处理订阅取消
async function handleSubscriptionCanceled(subscription: any) {
  console.log('Subscription canceled:', subscription.id)

  await supabase
    .from('song_payssion_subscriptions')
    .update({
      status: 'cancelled',
      updated_at: new Date().toISOString(),
    })
    .eq('payssion_subscription_id', subscription.id)
}

// 处理订阅完成
async function handleSubscriptionCompleted(subscription: any) {
  console.log('Subscription completed:', subscription.id)

  await supabase
    .from('song_payssion_subscriptions')
    .update({
      status: 'completed',
      updated_at: new Date().toISOString(),
    })
    .eq('payssion_subscription_id', subscription.id)
}
