// apps/web/app/api/subscription/test-recall-email/route.ts
import { NextResponse } from 'next/server'
import { sendEmail } from 'mail'
import { config } from '@config'

export async function POST() {
  try {
    console.log('=== Test Recall Email Debug Info ===')
    console.log('Mailing provider:', config.mailing?.provider || 'NOT SET')
    console.log('Starting test email send...')

    const testEmail = 'faith1314666@gmail.com'
    const checkoutUrl = 'https://www.sass-ai-template.ai/pricing'

    console.log('Test email address:', testEmail)
    console.log('Checkout URL:', checkoutUrl)

    // Send test email
    const emailSent = await sendEmail({
      to: testEmail,
      templateId: 'subscriptionRecall',
      context: {
        name: 'Test User',
        planName: 'Premium Plan',
        checkoutUrl: checkoutUrl,
      },
      locale: 'en',
    })

    console.log('Email sent result:', emailSent)

    if (emailSent) {
      console.log(`✓ Successfully sent test recall email to ${testEmail}`)
      return NextResponse.json({
        success: true,
        message: `Test email sent to ${testEmail}`,
        provider: config.mailing?.provider || 'unknown',
      })
    } else {
      console.error(`✗ Failed to send test recall email to ${testEmail}`)
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to send test email (sendEmail returned false)',
          provider: config.mailing?.provider || 'unknown',
        },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error('Test email error:', error)
    console.error('Error stack:', error instanceof Error ? error.stack : 'N/A')
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : 'Failed to send test email',
        errorType:
          error instanceof Error ? error.constructor.name : typeof error,
      },
      { status: 500 }
    )
  }
}
