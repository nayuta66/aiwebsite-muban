import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabase } from '@/lib/supabaseClient';

// 根据订单号规范化支付提供商
// 规则：
// - STRIPE 开头 → Stripe
// - CREEM 开头 → Creem
// - PAYSSION 开头 → Payssion
// - ORD 开头或其他 → 返回 null（忽略）
function normalizePaymentProvider(orderNumber: string): string | null {
  if (orderNumber.startsWith('STRIPE')) {
    return 'Stripe';
  }
  if (orderNumber.startsWith('CREEM')) {
    return 'Creem';
  }
  if (orderNumber.startsWith('PAYSSION')) {
    return 'Payssion';
  }

  // 忽略 ORD 开头或其他订单号
  return null;
}

export async function GET(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const oauthEmail = cookieStore.get('oauth_email');

    if (!oauthEmail?.value) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: user } = await supabase
      .from('song_user')
      .select('id')
      .eq('email', oauthEmail.value)
      .single();

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const { data: orders } = await supabase
      .from('song_order')
      .select('payment_method, subscription_id, status, order_number')
      .eq('user_id', user.id)
      .eq('status', 'paid')
      .not('subscription_id', 'is', null)
      .order('created_at', { ascending: false });

    // 规范化支付提供商，过滤掉不符合规则的订单（如 ORD 开头）
    const normalizedOrders = (orders || [])
      .map(order => ({
        ...order,
        normalized_provider: normalizePaymentProvider(order.order_number),
      }))
      .filter(order => order.normalized_provider !== null); // 只保留有效的支付提供商

    const uniquePaymentMethods = Array.from(
      new Set(normalizedOrders.map(order => order.normalized_provider))
    ).filter(Boolean);

    const subscriptions = normalizedOrders.reduce((acc, order) => {
      const provider = order.normalized_provider;
      if (provider && !acc[provider]) {
        acc[provider] = {
          payment_method: provider,
          subscription_id: order.subscription_id,
        };
      }
      return acc;
    }, {} as Record<string, { payment_method: string; subscription_id: string }>);

    return NextResponse.json({
      success: true,
      data: {
        payment_methods: uniquePaymentMethods,
        subscriptions: Object.values(subscriptions),
        has_active_subscription: uniquePaymentMethods.length > 0,
      },
    });
  } catch (error: any) {
    console.error('获取订阅信息失败:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
