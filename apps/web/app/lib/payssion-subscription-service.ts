/**
 * Payssion 自动订阅服务类
 * 负责与 Payssion API 交互，处理订阅相关业务逻辑
 */

export interface PayssionCustomer {
  id: string
  email: string
  reference: string
}

export interface PayssionMandate {
  id: string
  customer_id: string
  payment_method: string
  status: string
  action?: {
    redirect_to_url?: {
      url: string
    }
  }
}

export interface PayssionSubscription {
  id: string
  mandate_id: string
  amount: string
  currency: string
  description: string
  status: string
  current_period_start: string
  current_period_end: string
}

export interface SubscriptionParams {
  mandateId: string
  amount: number
  currency: string
  description: string
  intervalUnit: 'day' | 'week' | 'month' | 'quarter' | 'year'
  intervalCount: number
  times: number
  trialEnd?: string
}

export class PayssionSubscriptionService {
  private readonly apiKey: string
  private readonly secretKey: string
  private readonly baseUrl: string

  // 支持自动订阅的支付方式
  public static readonly SUPPORTED_SUBSCRIPTION_METHODS = [
    'card_ru',
    'sberpay_ru',
    'yoomoney_ru',
  ] as const

  constructor() {
    this.apiKey = process.env.PAYSSION_API_KEY_AUTO || ''
    this.secretKey = process.env.PAYSSION_SECRET_KEY_AUTO || ''
    this.baseUrl = 'https://api.payssion.com/v2'
  }

  private getHeaders(): HeadersInit {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.apiKey}`,
    }
  }

  /**
   * 验证支付方式是否支持订阅
   */
  public static isSubscriptionSupported(paymentMethod: string): boolean {
    return PayssionSubscriptionService.SUPPORTED_SUBSCRIPTION_METHODS.includes(
      paymentMethod as (typeof PayssionSubscriptionService.SUPPORTED_SUBSCRIPTION_METHODS)[number]
    )
  }

  /**
   * 创建 Payssion Customer
   * 复用现有用户数据，将 song_user 信息映射到 Payssion Customer
   */
  async createCustomer(user: {
    id: string
    email: string
    username?: string
  }): Promise<PayssionCustomer> {
    const response = await fetch(`${this.baseUrl}/customers`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        email: user.email, // 从 song_user.email 获取
        reference: user.id, // 使用 song_user.id 作为 reference
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(
        `Failed to create customer: ${response.statusText}. ${JSON.stringify(
          errorData
        )}`
      )
    }

    return response.json()
  }

  /**
   * 创建 Payssion Mandate
   * 用户授权支付方式，获取授权链接
   */
  async createMandate(
    customerId: string,
    paymentMethod: string
  ): Promise<PayssionMandate> {
    // 验证支付方式
    if (!PayssionSubscriptionService.isSubscriptionSupported(paymentMethod)) {
      throw new Error(
        `Payment method ${paymentMethod} does not support subscriptions. Supported methods: ${PayssionSubscriptionService.SUPPORTED_SUBSCRIPTION_METHODS.join(
          ', '
        )}`
      )
    }

    const response = await fetch(
      `${this.baseUrl}/customers/${customerId}/mandates`,
      {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          payment_method: paymentMethod, // 前端传入：card_ru/sberpay_ru/yoomoney_ru
          terminal_type: 'web', // 固定值：web端
          return_url: 'https://www.sass-ai-template.ai/auth/login', // 固定回调地址
        }),
      }
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(
        `Failed to create mandate: ${response.statusText}. ${JSON.stringify(
          errorData
        )}`
      )
    }

    return response.json()
  }

  /**
   * 创建 Payssion Subscription
   * 使用套餐数据创建自动订阅
   */
  async createSubscription(
    params: SubscriptionParams
  ): Promise<PayssionSubscription> {
    const response = await fetch(`${this.baseUrl}/subscriptions`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        mandate_id: params.mandateId, // 来自上一步Mandate创建结果
        amount: params.amount.toString(), // 从 song_membership_level.price 获取
        currency: params.currency, // 从 song_membership_level.currency 获取
        description: params.description, // 拼接会员套餐名称
        interval_unit: params.intervalUnit, // 根据 isYearly 判断：'month' | 'year'
        interval_count: params.intervalCount, // 每隔多少个 interval_unit 扣款一次
        times: -1, // -1 表示无限次自动续费
        time_trial_end: params.trialEnd, // 可选试用期
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(
        `Failed to create subscription: ${
          response.statusText
        }. ${JSON.stringify(errorData)}`
      )
    }

    return response.json()
  }

  /**
   * 取消订阅
   */
  async cancelSubscription(subscriptionId: string): Promise<void> {
    const response = await fetch(
      `${this.baseUrl}/subscriptions/${subscriptionId}/cancel`,
      {
        method: 'POST',
        headers: this.getHeaders(),
      }
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(
        `Failed to cancel subscription: ${
          response.statusText
        }. ${JSON.stringify(errorData)}`
      )
    }
  }

  /**
   * 获取订阅详情
   */
  async getSubscription(subscriptionId: string): Promise<PayssionSubscription> {
    const response = await fetch(
      `${this.baseUrl}/subscriptions/${subscriptionId}`,
      {
        method: 'GET',
        headers: this.getHeaders(),
      }
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(
        `Failed to get subscription: ${response.statusText}. ${JSON.stringify(
          errorData
        )}`
      )
    }

    return response.json()
  }

  /**
   * 验证 Webhook 签名
   * @param signature - Payssion-Signature header 值
   * @param payload - webhook payload (JSON string)
   * @param webhookSecret - 可选的 webhook signing secret,默认使用 API secret key
   */
  public verifyWebhookSignature(
    signature: string,
    payload: string,
    webhookSecret?: string
  ): boolean {
    const crypto = require('crypto')
    const secret = webhookSecret || this.secretKey
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex')

    return signature === expectedSignature
  }
}
