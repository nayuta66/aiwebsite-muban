import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabase } from '@/lib/supabaseClient';
import { CreemService } from '@/lib/creem-service';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const oauthEmail = cookieStore.get('oauth_email');

    if (!oauthEmail?.value) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: user } = await supabase
      .from('song_user')
      .select('id, email')
      .eq('email', oauthEmail.value)
      .single();

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const { data: order } = await supabase
      .from('song_order')
      .select('subscription_id')
      .eq('user_id', user.id)
      .eq('payment_method', 'creem')
      .not('subscription_id', 'is', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!order?.subscription_id) {
      return NextResponse.json({ error: 'No active subscription found' }, { status: 404 });
    }

    const creem = CreemService.getInstance();
    const subscription = await creem.subscriptions.get({
      subscriptionId: order.subscription_id,
    });

    const customerId = typeof subscription.customer === 'string'
      ? subscription.customer
      : subscription.customer.id;

    const portal = await creem.customers.createPortal({ customerId });

    return NextResponse.json({ portalUrl: portal.customerPortalLink });
  } catch (error: any) {
    console.error('创建 Creem 门户失败:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
