import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { supabase } from '@/lib/supabaseClient'
import { CreemService } from '@/lib/creem-service'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { membershipLevelId, isYearly, isMobile } = body

    const cookieStore = await cookies()
    const oauthEmail = cookieStore.get('oauth_email')

    if (!oauthEmail?.value) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: user, error: userError } = await supabase
      .from('song_user')
      .select('id, email, country')
      .eq('email', oauthEmail.value)
      .single()

    if (userError || !user) {
      console.log(userError, '@@@@')

      return NextResponse.json(
        { error: 'Connect Timeout, Please try again later' },
        { status: 404 }
      )
    }

    const { checkout, orderNumber } = await CreemService.createCheckout({
      userId: user.id,
      email: user.email,
      membershipLevelId,
      isYearly,
      isMobile,
    })

    const { data: order, error: orderError } = await supabase
      .from('song_order')
      .insert({
        email: user.email,
        country: user.country,
        user_id: user.id,
        order_number: orderNumber,
        product_id: membershipLevelId,
        amount: 0,
        currency: 'USD',
        status: 'pending',
        payment_method: 'creem',
        subscription_id: checkout.id,
      })
      .select()
      .single()

    if (orderError || !order) {
      console.error('创建订单失败:', orderError)
      return NextResponse.json(
        { error: 'Failed to create order' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      checkoutUrl: checkout.checkoutUrl,
      orderId: orderNumber,
      checkoutId: checkout.id,
    })
  } catch (error: any) {
    console.error('Creem checkout 创建失败:', error)
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    )
  }
}
