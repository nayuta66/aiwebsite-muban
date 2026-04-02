import Stripe from 'stripe'
import { headers } from 'next/headers'
import { logger } from 'logs'
import { supabase } from '../../../lib/supabaseClient'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: '2025-11-17.clover' as Stripe.LatestApiVersion,
})

export async function POST(req: Request) {
  console.log('🔔 Stripe Webhook 收到请求!')
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  if (!webhookSecret) {
    logger.error('STRIPE_WEBHOOK_SECRET is not configured')
    return new Response('Webhook secret not configured', {
      status: 500,
    })
  }

  try {
    const body = await req.text()
    const signature = (await headers()).get('stripe-signature')

    if (!signature) {
      logger.error('Missing stripe-signature header')
      return new Response('Missing signature', {
        status: 400,
      })
    }

    // 验证 webhook 签名
    let event: Stripe.Event
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err) {
      logger.error('Webhook signature verification failed', {
        error: err instanceof Error ? err.message : String(err),
      })
      return new Response(
        `Webhook signature verification failed: ${
          err instanceof Error ? err.message : 'Unknown error'
        }`,
        {
          status: 400,
        }
      )
    }

    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutSessionCompleted(event)
        break

      case 'checkout.session.expired':
        await handleCheckoutSessionExpired(event)
        break

      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await handleSubscriptionEvent(event)
        break

      case 'invoice.payment_succeeded':
        await handleInvoicePaymentSucceeded(event)
        break

      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event)
        break

      case 'payment_intent.succeeded':
        await handlePaymentIntentSucceeded(event)
        break

      case 'payment_intent.payment_failed':
        await handlePaymentIntentFailed(event)
        break

      default:
        logger.warn(`Unhandled event type: ${event.type}`, {
          eventId: event.id,
        })
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    })
  } catch (error: unknown) {
    logger.error('Webhook processing error', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    })

    return new Response(
      `Webhook error: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
      {
        status: 400,
      }
    )
  }
}

async function handleCheckoutSessionCompleted(event: Stripe.Event) {
  const session = event.data.object as Stripe.Checkout.Session

  logger.info('Checkout session completed', {
    sessionId: session.id,
    customerId: session.customer,
    mode: session.mode,
    eventId: event.id,
  })

  if (session.mode === 'subscription') {
    logger.info('订阅支付，由 subscription.created 事件处理', {
      sessionId: session.id,
      subscriptionId: session.subscription,
    })
  }
}

async function handleInvoicePaymentSucceeded(event: Stripe.Event) {
  const invoice = event.data.object as Stripe.Invoice

  console.log('\n💰 ========== Invoice 支付成功 ==========')
  console.log(
    '金额:',
    invoice.amount_paid / 100,
    invoice.currency.toUpperCase()
  )
  console.log('====================================\n')

  logger.info('Invoice payment succeeded', {
    invoiceId: invoice.id,
    customerId: invoice.customer,
    subscriptionId: invoice.subscription,
    parentType: (invoice as any).parent?.type,
    eventId: event.id,
  })

  let subscriptionId: string | undefined
  let orderId: string | undefined

  if (invoice.subscription) {
    subscriptionId =
      typeof invoice.subscription === 'string'
        ? invoice.subscription
        : invoice.subscription.id
  } else if ((invoice as any).parent?.type === 'subscription_details') {
    // 兼容新版 Stripe API 结构
    subscriptionId = (invoice as any).parent.subscription_details?.subscription
    console.log(
      '✅ 从 parent.subscription_details 获取 subscription ID:',
      subscriptionId
    )
  }

  if (!subscriptionId) {
    console.log('⚠️  非订阅支付，跳过处理')
    return
  }

  console.log('✅ Subscription ID:', subscriptionId)

  // 尝试从invoice或subscription获取order_id
  if ((invoice as any).lines?.data?.[0]?.metadata?.order_id) {
    orderId = (invoice as any).lines.data[0].metadata.order_id
    console.log('✅ 从 invoice.lines[0].metadata 获取 order_id:', orderId)
  } else {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId)
    orderId = subscription.metadata?.order_id
    console.log('✅ 从 subscription.metadata 获取 order_id:', orderId)
  }

  let originalOrder

  // 判断是首次支付还是续费
  if (orderId) {
    // 有order_id,说明是首次支付,查找pending订单
    const { data: order, error: orderQueryError } = await supabase
      .from('song_order')
      .select('id, user_id, product_id, status, email, country')
      .eq('order_number', orderId)
      .single()

    if (orderQueryError || !order) {
      console.error('❌ 订单不存在:', orderId)
      logger.error('Order not found', {
        orderId,
        subscriptionId,
        eventId: event.id,
      })
      return
    }

    originalOrder = order
    console.log('✅ 首次支付场景，找到订单:', orderId)
  } else {
    // 没有order_id,说明是续费,通过subscription_id查找原始订单
    const { data: order, error: orderQueryError } = await supabase
      .from('song_order')
      .select('id, user_id, product_id, status, email, country')
      .eq('subscription_id', subscriptionId)
      .order('created_at', { ascending: true })
      .limit(1)
      .single()

    if (orderQueryError || !order) {
      console.error('❌ 找不到订阅关联的订单:', subscriptionId)
      logger.error('Order not found for subscription', {
        subscriptionId,
        eventId: event.id,
      })
      return
    }

    originalOrder = order
    console.log('✅ 续费场景，通过subscription_id找到原始订单:', order.id)
  }

  const { data: user, error: userError } = await supabase
    .from('song_user')
    .select('id, membership_status, membership_level, points')
    .eq('id', originalOrder.user_id)
    .single()

  if (userError || !user) {
    console.error('❌ 用户不存在:', originalOrder.user_id)
    logger.error('User not found', {
      userId: originalOrder.user_id,
      subscriptionId,
      eventId: event.id,
    })
    return
  }

  const paymentAmount = invoice.amount_paid / 100

  let orderToProcess

  // 判断是首次支付还是续费(有order_id说明是首次支付)
  if (orderId && originalOrder.status === 'pending') {
    // 首次支付：更新 pending 订单为 paid
    const { data: updatedOrder } = await supabase
      .from('song_order')
      .update({
        status: 'paid',
        payment_method: 'stripe',
        subscription_id: subscriptionId,
        amount: paymentAmount,
        currency: invoice.currency.toUpperCase(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', originalOrder.id)
      .select()
      .single()

    orderToProcess = updatedOrder
    console.log('✅ 首次支付：订单已更新为 paid，订单号:', orderId, '金额:', paymentAmount)
  } else {
    // 续费：创建新的 paid 订单
    const renewalOrderNumber = `STRIPE-RENEW-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    const { data: renewalOrder, error: renewalError } = await supabase
      .from('song_order')
      .insert({
        email: originalOrder.email,
        country: originalOrder.country,
        user_id: originalOrder.user_id,
        order_number: renewalOrderNumber,
        product_id: originalOrder.product_id,
        amount: paymentAmount,
        currency: invoice.currency.toUpperCase(),
        status: 'paid',
        payment_method: 'stripe',
        subscription_id: subscriptionId,
      })
      .select()
      .single()

    if (renewalError || !renewalOrder) {
      console.error('❌ 创建续费订单失败:', renewalError)
      logger.error('Failed to create renewal order', {
        subscriptionId,
        error: renewalError,
        eventId: event.id,
      })
      return
    }

    orderToProcess = renewalOrder
    console.log('✅ 续费：新订单已创建，订单号:', renewalOrderNumber, '金额:', paymentAmount)
  }

  const { data: membershipLevel, error: membershipError } = await supabase
    .from('song_membership_level')
    .select('*')
    .eq('price', paymentAmount)
    .eq('is_active', true)
    .single()

  if (membershipError || !membershipLevel) {
    console.error('❌ 未找到匹配的会员等级，价格:', paymentAmount)
    logger.error('Membership level not found for amount', {
      amount: paymentAmount,
      currency: invoice.currency,
      orderId,
      error: membershipError,
    })
    return
  }

  console.log(
    '✅ 找到会员等级:',
    membershipLevel.name,
    '(',
    membershipLevel.display_name,
    ')'
  )

  const membershipEndDate = new Date()
  membershipEndDate.setDate(
    membershipEndDate.getDate() + membershipLevel.duration_days
  )

  // 开通套餐时直接设置为套餐的积分数量,不累加
  const newPoints = parseInt(membershipLevel.points || 0)

  await supabase
    .from('song_user')
    .update({
      membership_status: 'active',
      membership_level: membershipLevel.name,
      membership_start_date: new Date().toISOString(),
      membership_end_date: membershipEndDate.toISOString(),
      updated_at: new Date().toISOString(),
      points: newPoints,
    })
    .eq('id', user.id)

  console.log('✅ 用户会员状态已更新')
  console.log('  - 会员等级:', membershipLevel.name)
  console.log('  - 结束日期:', membershipEndDate.toISOString())
  console.log('  - 旧积分:', user.points || 0)
  console.log('  - 套餐积分:', membershipLevel.points || 0)
  console.log('  - 新积分(直接设置):', newPoints)

  await supabase.from('song_membership_log').insert({
    user_id: user.id,
    order_id: orderToProcess.id,
    old_status: user.membership_status || 'free',
    new_status: 'active',
    old_level: user.membership_level || 'free',
    new_level: membershipLevel.name,
    start_date: new Date().toISOString(),
    end_date: membershipEndDate.toISOString(),
    change_reason: orderId ? 'stripe_subscription' : 'stripe_renewal',
    transaction_id: invoice.id,
  })

  console.log('✅ 会员变更日志已记录')
  console.log('🎉 支付处理完成!\n')

  logger.info('Invoice payment processed successfully', {
    invoiceId: invoice.id,
    subscriptionId,
    orderId,
    userId: user.id,
    membershipLevel: membershipLevel.name,
    oldPoints: user.points || 0,
    newPoints,
    eventId: event.id,
  })
}

async function handleInvoicePaymentFailed(event: Stripe.Event) {
  const invoice = event.data.object as Stripe.Invoice

  logger.error('Invoice payment failed', {
    invoiceId: invoice.id,
    customerId: invoice.customer,
    subscriptionId: invoice.subscription,
    amountDue: invoice.amount_due,
    currency: invoice.currency,
    attemptCount: invoice.attempt_count,
    eventId: event.id,
  })
}

async function handlePaymentIntentSucceeded(event: Stripe.Event) {
  const paymentIntent = event.data.object as Stripe.PaymentIntent

  logger.info('Payment intent succeeded', {
    paymentIntentId: paymentIntent.id,
    customerId: paymentIntent.customer,
    amount: paymentIntent.amount,
    currency: paymentIntent.currency,
    description: paymentIntent.description,
    invoiceId: paymentIntent.invoice,
    eventId: event.id,
  })

  // 订阅支付由 invoice.payment_succeeded 处理
  if (
    paymentIntent.invoice ||
    paymentIntent.description?.includes('Subscription') ||
    paymentIntent.setup_future_usage === 'off_session'
  ) {
    console.log('✅ 订阅支付，跳过')
    return
  }

  console.log('\n💰 ========== 一次性支付成功 ==========')
  console.log(
    '金额:',
    paymentIntent.amount / 100,
    paymentIntent.currency.toUpperCase()
  )
  console.log('订单号:', paymentIntent.metadata?.order_id)
  console.log('====================================\n')

  const orderId = paymentIntent.metadata?.order_id
  if (!orderId) {
    console.error('❌ 缺少 order_id')
    logger.error('Missing order_id in payment intent metadata', {
      paymentIntentId: paymentIntent.id,
      eventId: event.id,
    })
    return
  }

  console.log('✅ 开始处理订单:', orderId)

  const { data: existingOrder, error: orderQueryError } = await supabase
    .from('song_order')
    .select('id, user_id, product_id, status')
    .eq('order_number', orderId)
    .single()

  if (orderQueryError || !existingOrder) {
    logger.error('Order not found', {
      orderId,
      paymentIntentId: paymentIntent.id,
      eventId: event.id,
    })
    return
  }

  if (existingOrder.status === 'paid') {
    logger.info('Order already processed', {
      orderId,
      paymentIntentId: paymentIntent.id,
    })
    return
  }

  const { data: user, error: userError } = await supabase
    .from('song_user')
    .select('id, membership_status, membership_level')
    .eq('id', existingOrder.user_id)
    .single()

  if (userError || !user) {
    logger.error('User not found', {
      userId: existingOrder.user_id,
      orderId,
      eventId: event.id,
    })
    return
  }

  const paymentAmount = paymentIntent.amount / 100

  await supabase
    .from('song_order')
    .update({
      status: 'paid',
      payment_method: 'stripe',
      subscription_id: paymentIntent.id,
      amount: paymentAmount,
      currency: paymentIntent.currency.toUpperCase(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', existingOrder.id)

  console.log('✅ 订单已更新为 paid，金额:', paymentAmount)

  const { data: membershipLevel, error: membershipError } = await supabase
    .from('song_membership_level')
    .select('*')
    .eq('price', paymentAmount)
    .eq('is_active', true)
    .single()

  if (membershipError || !membershipLevel) {
    console.error('❌ 未找到匹配的会员等级，价格:', paymentAmount)
    logger.error('Membership level not found for amount', {
      amount: paymentAmount,
      currency: paymentIntent.currency,
      orderId,
      error: membershipError,
    })
    return
  }

  console.log(
    '✅ 找到会员等级:',
    membershipLevel.name,
    '(',
    membershipLevel.display_name,
    ')'
  )

  const membershipEndDate = new Date()
  membershipEndDate.setDate(
    membershipEndDate.getDate() + membershipLevel.duration_days
  )

  const { data: userPoints } = await supabase
    .from('song_user')
    .select('points')
    .eq('id', user.id)
    .single()

  // 开通套餐时直接设置为套餐的积分数量,不累加
  const newPoints = parseInt(membershipLevel.points || 0)

  await supabase
    .from('song_user')
    .update({
      membership_status: 'active',
      membership_level: membershipLevel.name,
      membership_start_date: new Date().toISOString(),
      membership_end_date: membershipEndDate.toISOString(),
      updated_at: new Date().toISOString(),
      points: newPoints,
    })
    .eq('id', user.id)

  console.log('✅ 用户会员状态已更新')
  console.log('  - 会员等级:', membershipLevel.name)
  console.log('  - 结束日期:', membershipEndDate.toISOString())
  console.log('  - 旧积分:', userPoints?.points || 0)
  console.log('  - 套餐积分:', membershipLevel.points || 0)
  console.log('  - 新积分(直接设置):', newPoints)

  await supabase.from('song_membership_log').insert({
    user_id: user.id,
    order_id: existingOrder.id,
    old_status: user.membership_status || 'free',
    new_status: 'active',
    old_level: user.membership_level || 'free',
    new_level: membershipLevel.name,
    start_date: new Date().toISOString(),
    end_date: membershipEndDate.toISOString(),
    change_reason: 'stripe_subscription',
    transaction_id: paymentIntent.id,
  })

  console.log('✅ 会员变更日志已记录')
  console.log('🎉 支付处理完成!\n')

  logger.info('Payment intent processed successfully', {
    paymentIntentId: paymentIntent.id,
    orderId,
    userId: user.id,
    membershipLevel: membershipLevel.name,
    newPoints,
    eventId: event.id,
  })
}

async function handlePaymentIntentFailed(event: Stripe.Event) {
  const paymentIntent = event.data.object as Stripe.PaymentIntent

  logger.error('Payment intent failed', {
    paymentIntentId: paymentIntent.id,
    customerId: paymentIntent.customer,
    amount: paymentIntent.amount,
    currency: paymentIntent.currency,
    lastPaymentError: paymentIntent.last_payment_error?.message,
    metadata: paymentIntent.metadata,
    eventId: event.id,
  })
}

async function handleSubscriptionEvent(event: Stripe.Event) {
  const subscription = event.data.object as Stripe.Subscription

  logger.info('Subscription event received', {
    subscriptionId: subscription.id,
    status: subscription.status,
    customerId: subscription.customer,
    orderId: subscription.metadata?.order_id,
    eventType: event.type,
    eventId: event.id,
  })

  if (subscription.metadata?.order_id) {
    const { data: order } = await supabase
      .from('song_order')
      .select('id, status, user_id')
      .eq('order_number', subscription.metadata.order_id)
      .single()

    if (order) {
      const updateData: any = {
        subscription_id: subscription.id,
        updated_at: new Date().toISOString(),
      }

      if (event.type === 'customer.subscription.deleted') {
        updateData.status = 'cancelled'
        console.log('✅ 订阅已取消，更新订单状态为 cancelled')
      }

      await supabase.from('song_order').update(updateData).eq('id', order.id)

      logger.info('订阅 ID 已关联到订单', {
        orderId: subscription.metadata.order_id,
        subscriptionId: subscription.id,
        status: updateData.status,
      })

      if (
        event.type === 'customer.subscription.deleted' &&
        subscription.status === 'canceled'
      ) {
        logger.info('订阅已取消', {
          subscriptionId: subscription.id,
          orderId: subscription.metadata.order_id,
          userId: order.user_id,
        })
      }
    }
  }

  logger.info('订阅事件处理完成', {
    subscriptionId: subscription.id,
    eventType: event.type,
  })
}

async function handleCheckoutSessionExpired(event: Stripe.Event) {
  const session = event.data.object as Stripe.Checkout.Session

  logger.info('Checkout session expired', {
    sessionId: session.id,
    customerId: session.customer,
    metadata: session.metadata,
    eventId: event.id,
  })
}
