import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { cookies } from 'next/headers'
import { supabase } from '../../../lib/supabaseClient'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: '2025-11-17.clover' as Stripe.LatestApiVersion,
})

export async function GET() {
  try {
    const cookieStore = await cookies()
    const oauthEmail = cookieStore.get('oauth_email')

    if (!oauthEmail?.value) {
      return NextResponse.json({ hasSubscription: false })
    }

    const { data: user } = await supabase
      .from('song_user')
      .select('id, email')
      .eq('email', oauthEmail.value)
      .single()

    if (!user) {
      return NextResponse.json({ hasSubscription: false })
    }

    console.log(`\n🔍 检查用户 ${user.email} 的订阅状态...`)

    // 检查 Stripe 订阅（验证订阅是否在 Stripe 中有效）
    const { data: stripeOrders } = await supabase
      .from('song_order')
      .select('subscription_id')
      .eq('user_id', user.id)
      .eq('payment_method', 'stripe')
      .not('subscription_id', 'is', null)

    let hasActiveStripeSubscription = false

    if (stripeOrders && stripeOrders.length > 0) {
      console.log(`  - 数据库中有 ${stripeOrders.length} 个 Stripe 订阅记录`)

      for (const order of stripeOrders) {
        try {
          const sub = await stripe.subscriptions.retrieve(order.subscription_id)
          if (sub.status === 'active' || sub.status === 'trialing') {
            console.log(
              `  ✅ 找到有效的 Stripe 订阅: ${sub.id} (${sub.status})`
            )
            hasActiveStripeSubscription = true
            break
          } else {
            console.log(`  ⏸️  订阅 ${sub.id} 状态: ${sub.status}`)
          }
        } catch (error) {
          console.log(
            `  ❌ 订阅 ${order.subscription_id} 在 Stripe 中不存在（可能已删除）`
          )
        }
      }
    }

    // 检查 Payssion 订阅
    const { data: payssionSubs } = await supabase
      .from('song_payssion_subscription')
      .select('id, status')
      .eq('user_id', user.id)
      .in('status', ['active', 'pending'])

    const hasActivePayssionSubscription = !!(
      payssionSubs && payssionSubs.length > 0
    )

    if (hasActivePayssionSubscription) {
      console.log(`  ✅ 找到 ${payssionSubs.length} 个有效的 Payssion 订阅`)
    }

    const hasSubscription =
      hasActiveStripeSubscription || hasActivePayssionSubscription

    console.log(`  📊 最终结果: hasSubscription = ${hasSubscription}\n`)

    return NextResponse.json({ hasSubscription })
  } catch (error) {
    console.error('Error checking subscription:', error)
    return NextResponse.json({ hasSubscription: false })
  }
}
