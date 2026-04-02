import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { logger } from 'logs'
import { supabase } from '@/lib/supabaseClient'
import { CreemService } from '@/lib/creem-service'

export async function POST(req: NextRequest) {
  console.log('🔔 Creem Webhook 收到请求!')

  try {
    const body = await req.text()
    const headersList = await headers()
    const signature = headersList.get('creem-signature')

    console.log('📋 请求头信息:')
    console.log('  - creem-signature:', signature)
    console.log('  - 所有请求头:', Array.from(headersList.entries()))
    console.log('📦 请求体长度:', body.length)
    console.log('📦 请求体前100字符:', body.substring(0, 100))

    if (!signature) {
      logger.error('缺少 creem-signature header')
      return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
    }

    const isValid = CreemService.verifyWebhookSignature(body, signature)
    console.log('✅ 签名验证结果:', isValid)

    if (!isValid) {
      logger.error('Webhook 签名验证失败')
      console.error('❌ 签名不匹配:')
      console.error('  - 收到的签名:', signature)
      console.error('  - 环境变量 CREEM_WEBHOOK_SECRET:', process.env.CREEM_WEBHOOK_SECRET ? '已设置' : '未设置')
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }

    const event = JSON.parse(body)
    console.log('📩 Creem Event Type:', event.eventType)
    console.log('📦 完整Event对象:', JSON.stringify(event, null, 2))

    switch (event.eventType) {
      case 'checkout.completed':
        await handleCheckoutCompleted(event)
        break

      case 'subscription.paid':
      case 'subscription.trialing':
        await handleSubscriptionPayment(event)
        break

      case 'subscription.active':
        console.log('ℹ️ subscription.active 事件（仅同步，不处理权限）')
        break

      case 'subscription.update':
        console.log('ℹ️ subscription.update 事件（订阅条款变更）')
        break

      case 'subscription.canceled':
      case 'subscription.expired':
      case 'subscription.paused':
        await handleSubscriptionRevoked(event)
        break

      case 'refund.created':
      case 'dispute.created':
        await handleSubscriptionRevoked(event)
        break

      default:
        logger.warn(`未处理的事件类型: ${event.eventType}`)
    }

    return NextResponse.json({ received: true }, { status: 200 })
  } catch (error: any) {
    logger.error('Creem Webhook 处理失败:', error)
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}

async function handleCheckoutCompleted(event: any) {
  const { subscription, metadata, product } = event.object

  console.log('\n💰 ========== Creem 支付完成 ==========')
  console.log('订阅ID:', subscription?.id)
  console.log('订单号:', metadata?.orderNumber)
  console.log('产品:', product?.name)
  console.log('金额:', product?.price / 100, product?.currency)
  console.log('完整object结构:', JSON.stringify(event.object, null, 2))
  console.log('====================================\n')

  const orderNumber = metadata?.orderNumber

  const { data: existingOrder, error: orderQueryError } = await supabase
    .from('song_order')
    .select('id, user_id, status')
    .eq('order_number', orderNumber)
    .single()

  if (orderQueryError || !existingOrder) {
    console.error('❌ 订单不存在:', orderNumber)
    return
  }

  if (existingOrder.status === 'paid') {
    console.log('⚠️ 订单状态已是 paid，检查是否需要重新处理积分...')

    // 检查是否有会员变更日志，如果没有说明之前处理失败了
    const { data: membershipLog } = await supabase
      .from('song_membership_log')
      .select('id')
      .eq('order_id', existingOrder.id)
      .single()

    if (membershipLog) {
      console.log('✅ 订单已完整处理，跳过')
      return
    }

    console.log('⚠️ 未找到会员变更日志，重新处理积分授予...')
    await grantUserAccess({
      userId: existingOrder.user_id,
      orderId: existingOrder.id,
      amount: product?.price / 100,
      currency: product?.currency,
      transactionId: subscription?.id,
      membershipLevelId: metadata?.membershipLevelId,
    })
    console.log('🎉 积分重新处理完成!\n')
    return
  }

  console.log('ℹ️ 这是首次支付，订单状态为 pending，现在更新为 paid')

  await supabase
    .from('song_order')
    .update({
      status: 'paid',
      amount: product?.price / 100,
      currency: product?.currency.toUpperCase(),
      subscription_id: subscription?.id,
      updated_at: new Date().toISOString(),
    })
    .eq('id', existingOrder.id)

  console.log('✅ 订单已更新为 paid')

  await grantUserAccess({
    userId: existingOrder.user_id,
    orderId: existingOrder.id,
    amount: product?.price / 100,
    currency: product?.currency,
    transactionId: subscription?.id,
    membershipLevelId: metadata?.membershipLevelId,
  })

  console.log('🎉 Creem 首次支付处理完成!\n')
}

async function handleSubscriptionPayment(event: any) {
  const subscription = event.object
  const { metadata, product, customer } = subscription

  console.log('\n🔄 ========== Creem 订阅支付/激活 ==========')
  console.log('订阅 ID:', subscription.id)
  console.log('状态:', subscription.status)
  console.log('完整subscription结构:', JSON.stringify(subscription, null, 2))
  console.log('====================================\n')

  const { data: originalOrder } = await supabase
    .from('song_order')
    .select('user_id, product_id, currency, email, country')
    .eq('subscription_id', subscription.id)
    .order('created_at', { ascending: true })
    .limit(1)
    .single()

  if (!originalOrder) {
    console.error('❌ 找不到原始订单，subscription_id:', subscription.id)
    console.log('尝试通过metadata.orderNumber查找...')

    if (metadata?.orderNumber) {
      const { data: orderByNumber } = await supabase
        .from('song_order')
        .select('user_id, product_id, currency, email, country, id, status')
        .eq('order_number', metadata.orderNumber)
        .single()

      if (orderByNumber) {
        console.log('✅ 通过orderNumber找到订单')

        if (orderByNumber.status === 'paid') {
          console.log(
            '⚠️ 订单已经是 paid 状态（可能被 checkout.completed 提前处理），跳过'
          )
          return
        }

        console.log('ℹ️ 订单为 pending，现在更新为 paid 并授予权限')
        await supabase
          .from('song_order')
          .update({
            subscription_id: subscription.id,
            status: 'paid',
            amount: product.price / 100,
            currency: product.currency.toUpperCase(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', orderByNumber.id)

        await grantUserAccess({
          userId: orderByNumber.user_id,
          orderId: orderByNumber.id,
          amount: product.price / 100,
          currency: product.currency,
          transactionId: subscription.id,
          membershipLevelId: metadata?.membershipLevelId,
        })
        console.log('🎉 订阅首次支付处理完成!\n')
        return
      }
    }

    console.error('❌ 无法找到订单')
    return
  }

  const renewalOrderNumber = `CREEM-RENEW-${Date.now()}-${Math.floor(
    Math.random() * 1000
  )}`

  const { data: renewalOrder, error: renewalError } = await supabase
    .from('song_order')
    .insert({
      email: originalOrder.email || customer.email,
      country: originalOrder.country,
      user_id: originalOrder.user_id,
      order_number: renewalOrderNumber,
      product_id: originalOrder.product_id,
      amount: product.price / 100,
      currency: product.currency.toUpperCase(),
      status: 'paid',
      payment_method: 'creem',
      subscription_id: subscription.id,
    })
    .select()
    .single()

  if (renewalError) {
    console.error('❌ 创建续费订单失败:', renewalError)
    return
  }

  console.log('✅ 续费订单已创建:', renewalOrderNumber)

  await grantUserAccess({
    userId: originalOrder.user_id,
    orderId: renewalOrder.id,
    amount: product.price / 100,
    currency: product.currency,
    transactionId: subscription.id,
    membershipLevelId: metadata?.membershipLevelId,
  })

  console.log('🎉 订阅续费处理完成!\n')
}

async function handleSubscriptionRevoked(event: any) {
  const subscription = event.object

  console.log('\n❌ ========== Creem 权限撤销 ==========')
  console.log('订阅 ID:', subscription.id)
  console.log('事件类型:', event.eventType)
  console.log('====================================\n')

  const { data: order } = await supabase
    .from('song_order')
    .select('user_id')
    .eq('subscription_id', subscription.id)
    .limit(1)
    .single()

  if (!order) {
    console.error('❌ 找不到关联订单')
    return
  }

  const { data: user } = await supabase
    .from('song_user')
    .select('membership_end_date')
    .eq('id', order.user_id)
    .single()

  if (!user) return

  if (event.eventType === 'subscription.canceled') {
    // 用户取消订阅，将状态改为 suspended
    await supabase
      .from('song_user')
      .update({
        membership_status: 'suspended',
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.user_id)

    console.log('✅ 用户订阅已取消，状态已更新为 suspended')
    console.log('ℹ️ 定时任务将在会员到期后自动清零积分')
  } else if (event.eventType === 'subscription.expired') {
    // 订阅过期，将状态改为 suspended
    await supabase
      .from('song_user')
      .update({
        membership_status: 'suspended',
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.user_id)

    console.log('✅ 订阅已过期，状态已更新为 suspended')
  } else if (event.eventType === 'subscription.paused') {
    // 订阅暂停，将状态改为 suspended
    await supabase
      .from('song_user')
      .update({
        membership_status: 'suspended',
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.user_id)

    console.log('✅ 订阅已暂停，状态已更新为 suspended')
  } else if (
    event.eventType === 'refund.created' ||
    event.eventType === 'dispute.created'
  ) {
    // 退款或争议，将状态改为 refunded
    await supabase
      .from('song_user')
      .update({
        membership_status: 'refunded',
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.user_id)

    console.log(
      `✅ 用户会员已撤销（${event.eventType}），状态已更新为 refunded`
    )
  } else {
    console.log(`ℹ️ 订阅状态变更: ${event.eventType}`)
  }

  console.log('🎉 权限撤销处理完成!\n')
}

async function grantUserAccess(params: {
  userId: string
  orderId: string
  amount: number
  currency: string
  transactionId: string
  membershipLevelId?: string
}) {
  const { userId, orderId, amount, transactionId, membershipLevelId } = params

  const { data: user } = await supabase
    .from('song_user')
    .select('membership_status, membership_level, points')
    .eq('id', userId)
    .single()

  if (!user) {
    console.error('❌ 用户不存在:', userId)
    return
  }

  let membershipLevel

  if (membershipLevelId) {
    const { data } = await supabase
      .from('song_membership_level')
      .select('*')
      .eq('id', membershipLevelId)
      .eq('is_active', true)
      .single()
    membershipLevel = data
  } else {
    const { data } = await supabase
      .from('song_membership_level')
      .select('*')
      .eq('price', amount)
      .eq('is_active', true)
      .single()
    membershipLevel = data
  }

  if (!membershipLevel) {
    console.error('❌ 未找到匹配的会员等级', membershipLevelId ? `ID: ${membershipLevelId}` : `价格: ${amount}`)
    return
  }

  console.log('✅ 找到会员等级:', membershipLevel.name)

  // 检查是否为积分购买（level 8 或 9）
  const isCreditPurchase =
    String(membershipLevel.id) === '8' || String(membershipLevel.id) === '9'

  const membershipEndDate = new Date()
  membershipEndDate.setDate(
    membershipEndDate.getDate() + membershipLevel.duration_days
  )

  const newPoints = parseInt(membershipLevel.points || 0)

  if (isCreditPurchase) {
    // 一次性购买积分：直接增加积分，不改变会员等级
    console.log('💳 一次性购买积分')

    await supabase
      .from('song_user')
      .update({
        membership_status: 'active',
        membership_level: membershipLevel.name,
        membership_start_date: new Date().toISOString(),
        membership_end_date: membershipEndDate.toISOString(),
        points: newPoints,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)

    console.log('✅ 用户积分已更新')
    console.log('  - 会员等级:', membershipLevel.name)
    console.log('  - 结束日期:', membershipEndDate.toISOString())
    console.log('  - 新积分:', newPoints)

    await supabase.from('song_membership_log').insert({
      user_id: userId,
      order_id: orderId,
      old_status: user.membership_status || 'free',
      new_status: 'active',
      old_level: user.membership_level || 'free',
      new_level: membershipLevel.name,
      start_date: new Date().toISOString(),
      end_date: membershipEndDate.toISOString(),
      change_reason: 'credit_purchase',
      transaction_id: transactionId,
    })
  } else {
    // 订阅购买：原有逻辑
    console.log('🔄 订阅购买')

    await supabase
      .from('song_user')
      .update({
        membership_status: 'active',
        membership_level: membershipLevel.name,
        membership_start_date: new Date().toISOString(),
        membership_end_date: membershipEndDate.toISOString(),
        points: newPoints,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)

    console.log('✅ 用户会员状态已更新')
    console.log('  - 会员等级:', membershipLevel.name)
    console.log('  - 结束日期:', membershipEndDate.toISOString())
    console.log('  - 新积分:', newPoints)

    await supabase.from('song_membership_log').insert({
      user_id: userId,
      order_id: orderId,
      old_status: user.membership_status || 'free',
      new_status: 'active',
      old_level: user.membership_level || 'free',
      new_level: membershipLevel.name,
      start_date: new Date().toISOString(),
      end_date: membershipEndDate.toISOString(),
      change_reason: 'creem_subscription',
      transaction_id: transactionId,
    })
  }

  console.log('✅ 会员变更日志已记录')
}
