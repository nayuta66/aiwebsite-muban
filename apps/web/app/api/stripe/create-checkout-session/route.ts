import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { cookies } from 'next/headers'
import { supabase } from '@/lib/supabaseClient'
import { DailyAnalyticsService } from '@/lib/services/dailyAnalyticsService'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: '2025-11-17.clover' as Stripe.LatestApiVersion,
})

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const priceId = formData.get('priceId') as string
    const successUrl = formData.get('successUrl') as string
    const cancelUrl = formData.get('cancelUrl') as string

    if (!priceId) {
      return NextResponse.json(
        { error: 'Price ID is required' },
        { status: 400 }
      )
    }

    const cookieStore = await cookies()
    const oauthEmail = cookieStore.get('oauth_email')

    if (!oauthEmail?.value) {
      console.error('Unauthorized: Missing oauth_email cookie')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: user, error: userError } = await supabase
      .from('song_user')
      .select('id, email, country')
      .eq('email', oauthEmail.value)
      .single()

    if (userError || !user) {
      console.error('User not found:', oauthEmail.value)
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const price = await stripe.prices.retrieve(priceId, {
      expand: ['product'],
    })
    const amount = price.unit_amount || 0
    const currency = price.currency || 'usd'

    const orderNumber = `STRIPE-${Date.now()}-${Math.floor(
      Math.random() * 1000
    )}`

    const { data: order, error: orderError } = await supabase
      .from('song_order')
      .insert({
        email: oauthEmail.value,
        country: user.country,
        user_id: user.id,
        order_number: orderNumber,
        product_id: priceId,
        amount: amount / 100,
        currency: currency.toUpperCase(),
        status: 'pending',
        payment_method: 'stripe',
      })
      .select()
      .single()

    if (orderError || !order) {
      console.error('Failed to create order:', orderError)
      return NextResponse.json(
        { error: 'Failed to create order' },
        { status: 500 }
      )
    }

    // 记录订单创建事件到分析系统
    try {
      await DailyAnalyticsService.increment('created_orders_count', 1)
    } catch (analyticsError) {
      console.error('Failed to update analytics:', analyticsError)
      // 不中断主流程，继续执行
    }

    // 查找用户是否已有有效的 Stripe Customer
    let customerId: string | undefined

    const { data: existingOrders } = await supabase
      .from('song_order')
      .select('subscription_id')
      .eq('user_id', user.id)
      .eq('payment_method', 'stripe')
      .not('subscription_id', 'is', null)
      .order('created_at', { ascending: false })

    if (existingOrders && existingOrders.length > 0) {
      console.log(
        `🔍 找到 ${existingOrders.length} 个订阅记录，查找有效的 Customer...`
      )

      // 遍历所有订阅，找到第一个仍然存在的 Customer
      for (const order of existingOrders) {
        try {
          const existingSub = await stripe.subscriptions.retrieve(
            order.subscription_id
          )
          const custId =
            typeof existingSub.customer === 'string'
              ? existingSub.customer
              : existingSub.customer.id

          // 验证 Customer 是否存在且未被删除
          try {
            const customer = await stripe.customers.retrieve(custId)
            if (!customer.deleted) {
              customerId = custId
              console.log('✅ 复用已有 Customer ID:', customerId)
              break
            } else {
              console.log(`⚠️  Customer ${custId} 已被删除，继续查找...`)
            }
          } catch (customerError) {
            console.log(`⚠️  Customer ${custId} 不存在或已删除，继续查找...`)
          }
        } catch (error) {
          console.log(`⚠️  订阅 ${order.subscription_id} 不存在，继续查找...`)
        }
      }

      if (!customerId) {
        console.log('⚠️  未找到有效的 Customer，将创建新的')
      }
    } else {
      console.log('🆕 首次订阅，将创建新 Customer')
    }

    const sessionConfig: Stripe.Checkout.SessionCreateParams = {
      mode: 'subscription',
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: successUrl || `${request.nextUrl.origin}/auth/login`,
      cancel_url: cancelUrl || `${request.nextUrl.origin}/pricing`,
      allow_promotion_codes: true,
      billing_address_collection: 'auto',
      subscription_data: {
        metadata: {
          order_id: orderNumber,
          user_id: user.id,
          user_email: user.email,
        },
      },
      metadata: {
        order_id: orderNumber,
        user_id: user.id,
        user_email: user.email,
      },
    }

    // 如果有已存在的 Customer，复用它；否则使用 email 创建新的
    if (customerId) {
      sessionConfig.customer = customerId
    } else {
      sessionConfig.customer_email = user.email
    }

    const session = await stripe.checkout.sessions.create(sessionConfig)

    console.log('Stripe checkout session created:', {
      sessionId: session.id,
      orderId: order.id,
      orderNumber,
      userId: user.id,
      customerId: customerId || 'new',
    })

    return NextResponse.redirect(session.url as string, { status: 303 })
  } catch (error) {
    console.error('Error creating checkout session:', error)

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Internal Server Error',
      },
      { status: 500 }
    )
  }
}
