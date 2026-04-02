import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { cookies } from 'next/headers'
import { supabase } from '../../../lib/supabaseClient'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: '2025-11-17.clover' as Stripe.LatestApiVersion,
})

export async function POST(req: Request) {
  try {
    const { returnUrl } = await req.json()

    const cookieStore = await cookies()
    const oauthEmail = cookieStore.get('oauth_email')

    if (!oauthEmail?.value) {
      console.error('Unauthorized: Missing oauth_email cookie')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: user, error: userError } = await supabase
      .from('song_user')
      .select('id, email')
      .eq('email', oauthEmail.value)
      .single()

    if (userError || !user) {
      console.error('User not found:', oauthEmail.value)
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // 查找用户的所有 Stripe 订阅
    const { data: orders } = await supabase
      .from('song_order')
      .select('subscription_id, created_at, order_number')
      .eq('user_id', user.id)
      .eq('payment_method', 'stripe')
      .not('subscription_id', 'is', null)
      .order('created_at', { ascending: false })

    if (!orders || orders.length === 0) {
      return NextResponse.json(
        { error: 'No subscription found' },
        { status: 404 }
      )
    }

    console.log(`\n========== 用户 ${user.email} 的订阅分析 ==========`)

    // 找到第一个在 Stripe 中仍然存在的订阅
    let validSubscription: any = null
    let customerId: string | null = null

    for (const order of orders) {
      try {
        const sub = await stripe.subscriptions.retrieve(order.subscription_id)
        const custId =
          typeof sub.customer === 'string' ? sub.customer : sub.customer.id

        console.log(
          `订阅 ${order.order_number}: Customer ID = ${custId}, Status = ${sub.status}`
        )

        // 找到第一个有效的订阅就停止
        if (
          !validSubscription &&
          (sub.status === 'active' || sub.status === 'trialing')
        ) {
          validSubscription = sub
          customerId = custId
          console.log(`✅ 使用此订阅的 Customer ID`)
        }
      } catch (error: any) {
        console.log(`❌ 订阅 ${order.subscription_id} 不存在: ${error.message}`)
      }
    }

    if (!customerId) {
      return NextResponse.json(
        { error: 'No valid subscription found' },
        { status: 404 }
      )
    }

    // 创建 Customer Portal Session
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl || `${new URL(req.url).origin}/auth/login`,
    })

    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Error creating portal session:', error)

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Failed to create portal session',
      },
      { status: 500 }
    )
  }
}
