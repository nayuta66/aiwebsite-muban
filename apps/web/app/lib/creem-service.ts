import { createCreem } from 'creem_io'
import * as crypto from 'crypto'
//
export class CreemService {
  private static instance: ReturnType<typeof createCreem>

  static getInstance() {
    if (!this.instance) {
      this.instance = createCreem({
        apiKey: process.env.CREEM_API_KEY!,
        webhookSecret: process.env.CREEM_WEBHOOK_SECRET,
      })
    }
    return this.instance
  }

  static async createCheckout(params: {
    userId: string
    email: string
    membershipLevelId: number
    isYearly: boolean
    isMobile: boolean
  }) {
    const creem = this.getInstance()

    const productId = this.mapMembershipToProductId(
      params.membershipLevelId,
      params.isYearly
    )

    const orderNumber = `CREEM-${Date.now()}-${Math.floor(
      Math.random() * 1000
    )}-${params.isMobile ? 'M' : 'P'}`

    return {
      checkout: await creem.checkouts.create({
        productId,
        units: 1,
        customer: { email: params.email },
        successUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/login`,
        metadata: {
          userId: params.userId,
          membershipLevelId: String(params.membershipLevelId),
          orderNumber,
          source: params.isMobile ? 'mobile' : 'web',
        },
        requestId: orderNumber,
      }),
      orderNumber,
    }
  }

  static mapMembershipToProductId(levelId: number, isYearly: boolean): string {
    const productMap: Record<string, Record<string, string>> = {
      '1': {
        monthly: process.env.CREEM_PRODUCT_BASIC_MONTHLY!,
        yearly: process.env.CREEM_PRODUCT_BASIC_YEARLY!,
      },
      '2': {
        monthly: process.env.CREEM_PRODUCT_ADVANCED_MONTHLY!,
        yearly: process.env.CREEM_PRODUCT_ADVANCED_YEARLY!,
      },
      '3': {
        monthly: process.env.CREEM_PRODUCT_UNLIMITED_MONTHLY!,
        yearly: process.env.CREEM_PRODUCT_UNLIMITED_YEARLY!,
      },
      '8': {
        monthly: process.env.CREEM_PRODUCT_BASIC_CREDITS_ONETIME!,
        yearly: process.env.CREEM_PRODUCT_BASIC_CREDITS_ONETIME!,
      },
      '9': {
        monthly: process.env.CREEM_PRODUCT_ADVANCED_CREDITS_ONETIME!,
        yearly: process.env.CREEM_PRODUCT_ADVANCED_CREDITS_ONETIME!,
      },
    }

    const period = isYearly ? 'yearly' : 'monthly'
    return productMap[String(levelId)]?.[period] || productMap['1'].monthly
  }

  static async handleWebhookEvents(
    payload: string,
    signature: string,
    handlers: {
      onCheckoutCompleted?: (data: any) => Promise<void>
      onGrantAccess?: (data: any) => Promise<void>
      onRevokeAccess?: (data: any) => Promise<void>
      onSubscriptionPaid?: (data: any) => Promise<void>
    }
  ) {
    const creem = this.getInstance()
    return await creem.webhooks.handleEvents(payload, signature, handlers)
  }

  static verifyWebhookSignature(payload: string, signature: string): boolean {
    const webhookSecret = process.env.CREEM_WEBHOOK_SECRET!
    const computedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(payload)
      .digest('hex')
    return computedSignature === signature
  }
}
