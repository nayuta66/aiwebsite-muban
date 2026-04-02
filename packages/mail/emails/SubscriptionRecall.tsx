import { Link, Text } from '@react-email/components'
import { createTranslator } from 'use-intl/core'
import type { BaseMailProps } from '../types'
import PrimaryButton from './components/PrimaryButton'
import Wrapper from './components/Wrapper'

export function SubscriptionRecall({
  name,
  checkoutUrl,
  locale,
  translations,
}: {
  name?: string
  checkoutUrl: string
} & BaseMailProps) {
  const t = createTranslator({
    locale,
    messages: translations,
    namespace: 'mail',
  })

  return (
    <Wrapper>
      <Text className="text-xl font-semibold">Hi there! 🎄</Text>

      <Text>
        We noticed you started a subscription with sass-ai-template but haven't
        completed your payment yet. Great news - you're just in time for our
        <strong> Christmas Special</strong>!
      </Text>

      <Text
        className="text-lg font-bold"
        style={{
          color: '#dc2626',
          background: '#fef2f2',
          padding: '16px',
          borderRadius: '8px',
          borderLeft: '4px solid #dc2626',
          margin: '20px 0',
        }}
      >
        🎅 Christmas Special Offer: Complete Your Payment Within 30 Minutes and
        Get DOUBLE the Subscription Time!
      </Text>

      <Text style={{ fontSize: '16px', lineHeight: '1.6' }}>
        🎄 <strong>Why this amazing deal?</strong>
        <br />
        To celebrate the Christmas season and welcome you to our
        sass-ai-template family, we're offering an exclusive{' '}
        <strong>BUY ONE, GET ONE FREE</strong> promotion!
      </Text>

      <Text
        style={{
          fontSize: '16px',
          fontWeight: 'bold',
          marginTop: '16px',
          marginBottom: '8px',
          color: '#16a34a',
        }}
      >
        🎁 What You'll Get:
      </Text>

      <ul
        style={{
          paddingLeft: '20px',
          marginTop: '10px',
          marginBottom: '20px',
          lineHeight: '1.8',
        }}
      >
        <li>
          <strong>1 Month Plan</strong> → Get 1 month FREE ={' '}
          <strong>2 months total</strong> 🎉
        </li>
        <li>
          <strong>1 Year Plan</strong> → Get 1 year FREE ={' '}
          <strong>2 years total</strong> 🎉
        </li>
        <li>
          <strong>All Plan Levels</strong> included: Basic, Premium, and
          Unlimited! 🌟
        </li>
      </ul>

      <Text
        style={{
          fontSize: '15px',
          padding: '12px',
          background: '#f0fdf4',
          borderRadius: '6px',
          marginBottom: '20px',
        }}
      >
        ⏰ <strong>Limited Time:</strong> This Christmas offer is only valid for
        30 minutes after you start your subscription. Don't miss out on doubling
        your music creation time!
      </Text>

      <div
        style={{ textAlign: 'center', marginTop: '20px', marginBottom: '20px' }}
      >
        <a
          href={checkoutUrl}
          style={{
            display: 'inline-block',
            backgroundColor: '#feb334',
            color: '#000000',
            fontWeight: 'bold',
            fontSize: '16px',
            padding: '14px 28px',
            borderRadius: '6px',
            textDecoration: 'none',
          }}
        >
          🎄 Claim My Christmas Gift Now &rarr;
        </a>
      </div>

      <Text
        className="text-sm"
        style={{ marginTop: '24px', lineHeight: '1.6' }}
      >
        <strong>📋 How to claim your Christmas bonus:</strong>
        <br />
        <br />
        1. Click the button above to complete your payment
        <br />
        2. Contact us at{' '}
        <Link
          href="mailto:support@sass-ai-template.ai"
          style={{ color: '#2563eb' }}
        >
          support@sass-ai-template.ai
        </Link>{' '}
        with your order details
        <br />
        3. We'll activate your DOUBLE subscription time immediately!
        <br />
        <br />
        🎅 <em>Merry Christmas and happy music making!</em>
      </Text>

      <Text
        className="text-muted-foreground text-sm"
        style={{
          marginTop: '30px',
          borderTop: '1px solid #e5e7eb',
          paddingTop: '15px',
        }}
      >
        If you have any questions or need assistance, please don't hesitate to
        reach out to us at{' '}
        <Link
          href="mailto:support@sass-ai-template.ai"
          style={{ color: '#2563eb' }}
        >
          support@sass-ai-template.ai
        </Link>
      </Text>

      <Text
        className="text-muted-foreground text-xs"
        style={{ marginTop: '20px' }}
      >
        Best regards,
        <br />
        The sass-ai-template Team
      </Text>
    </Wrapper>
  )
}

export default SubscriptionRecall
