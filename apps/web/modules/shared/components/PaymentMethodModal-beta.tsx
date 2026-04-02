'use client'
import { X, Loader2, CheckCircle, AlertCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import Image from 'next/image'
import { useRouter } from '@shared/hooks/router'
import { detectMobileDevice } from '@/utils/lib'
import { PayssionSubscriptionService } from '@/lib/payssion-subscription-service'
import { useToast } from '@ui/hooks/use-toast'

export interface PaymentMethodModalProps {
  isOpen: boolean
  onClose: () => void
  level: number
  isYearly: boolean
}

const STRIPE_PRICE_MAPPING = {
  1: {
    monthly: 'price_1SyoQo1Gm3z5NGMBaN8IJqCa', // Basic月付订阅
    yearly: 'price_1SyoT11Gm3z5NGMBQMksYlBa', // Basic年付订阅 $87.6
  },
  2: {
    monthly: 'price_1SyoRV1Gm3z5NGMBAALyh6Je', // Advanced月付订阅
    yearly: 'price_1SyoUv1Gm3z5NGMBEfrc6YDL', // Advanced年付订阅 $143.1
  },
  3: {
    monthly: 'price_1SyoSR1Gm3z5NGMBQ3nebFZq', // Flagship月付订阅
    yearly: 'price_1SyoWD1Gm3z5NGMBKz0lmCZe', // Flagship年付订阅 $379.2
  },
  8: {
    monthly: 'price_1SyoZd1Gm3z5NGMBRukjA6nM', // Basic一次性购买 $50
    yearly: 'price_1SyoZd1Gm3z5NGMBRukjA6nM',
  },
  9: {
    monthly: 'price_1Syoag1Gm3z5NGMBVNLOmzn1', // Advanced一次性购买 $100
    yearly: 'price_1Syoag1Gm3z5NGMBVNLOmzn1',
  },
} as const

const PaymentMethodModal: React.FC<PaymentMethodModalProps> = ({
  isOpen,
  onClose,
  isYearly,
  level,
}) => {
  const t = useTranslations()
  const { toast } = useToast()
  const router = useRouter()
  const locale = useLocale()
  const isRussianLocale = locale === 'ru'

  const [isSubscription, setIsSubscription] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [paymentId, setPaymentId] = useState<string | null>(null)
  const [showTimeoutModal, setShowTimeoutModal] = useState(false)

  useEffect(() => {
    let intervalId: NodeJS.Timeout
    let timeoutId: NodeJS.Timeout
    const startTime = Date.now()
    const TIMEOUT_DURATION = 5 * 60 * 1000

    const checkSubscriptionStatus = async () => {
      if (!paymentId) return

      try {
        const response = await fetch(
          `/api/membership/check-status?orderId=${paymentId}`
        )
        const data = (await response.json()) as any

        if (data.status === 'succeeded' && data.data) {
          clearInterval(intervalId)
          clearTimeout(timeoutId)
          setIsLoading(false)
          setPaymentId(null)
          setShowSuccessModal(true)
          onClose()
        } else if (data.status === 'failed') {
          clearInterval(intervalId)
          clearTimeout(timeoutId)
          setIsLoading(false)
          setPaymentId(null)
          toast({
            variant: 'error',
            title: t('paymentFailed'),
            description: data.message || 'Payment failed',
          })
        } else if (Date.now() - startTime >= TIMEOUT_DURATION) {
          clearInterval(intervalId)
          clearTimeout(timeoutId)
          setIsLoading(false)
          setShowTimeoutModal(true)
        }
      } catch (error) {
        console.error('Error checking subscription status:', error)
      }
    }

    if (paymentId && isLoading) {
      intervalId = setInterval(checkSubscriptionStatus, 5000)
      checkSubscriptionStatus()

      timeoutId = setTimeout(() => {
        clearInterval(intervalId)
        setIsLoading(false)
        setShowTimeoutModal(true)
      }, TIMEOUT_DURATION)
    }

    return () => {
      clearInterval(intervalId)
      clearTimeout(timeoutId)
    }
  }, [paymentId, isLoading])

  useEffect(() => {
    if (isOpen && typeof window !== 'undefined') {
      document.body.style.overflow = 'hidden'
    } else if (typeof window !== 'undefined') {
      document.body.style.overflow = 'unset'
    }

    return () => {
      if (typeof window !== 'undefined') {
        document.body.style.overflow = 'unset'
      }
    }
  }, [isOpen])

  const openPayment = (url: string) => {
    const isIOSSafari =
      /iP(ad|hone|od)/.test(navigator.userAgent) &&
      /WebKit/.test(navigator.userAgent) &&
      !/(CriOS|FxiOS|OPiOS|mercury)/.test(navigator.userAgent)

    if (isIOSSafari) {
      const confirmed = window.confirm(t('redirectSubscription'))
      if (confirmed) {
        window.location.href = url
      }
      return
    } else {
      window.open(url, '_blank')
    }
  }

  const handleStripePayment = async () => {
    try {
      setIsLoading(true)
      onClose()

      const planMapping =
        STRIPE_PRICE_MAPPING[level as keyof typeof STRIPE_PRICE_MAPPING]
      if (!planMapping) {
        throw new Error(`no support for level: ${level}`)
      }

      const priceId = isYearly ? planMapping.yearly : planMapping.monthly

      const form = document.createElement('form')
      form.method = 'POST'
      form.action = '/api/stripe/create-checkout-session'

      const priceInput = document.createElement('input')
      priceInput.type = 'hidden'
      priceInput.name = 'priceId'
      priceInput.value = priceId
      form.appendChild(priceInput)

      const successUrlInput = document.createElement('input')
      successUrlInput.type = 'hidden'
      successUrlInput.name = 'successUrl'
      successUrlInput.value = `${window.location.origin}/auth/login`
      form.appendChild(successUrlInput)

      const cancelUrlInput = document.createElement('input')
      cancelUrlInput.type = 'hidden'
      cancelUrlInput.name = 'cancelUrl'
      cancelUrlInput.value = window.location.href
      form.appendChild(cancelUrlInput)

      document.body.appendChild(form)
      form.submit()
      document.body.removeChild(form)
    } catch (error) {
      console.error('Stripe payment failed:', error)
      toast({
        variant: 'error',
        title: t('paymentFailed'),
        description:
          error instanceof Error
            ? error.message
            : 'Payment failed, please try again',
      })
      setIsLoading(false)
    }
  }

  const handleExistingPaymentFlow = async (
    method: 'paypro' | 'other' | 'checus',
    params: { level: number; isYearly: boolean; paymentChannel: string }
  ) => {
    try {
      setIsLoading(true)

      const response = await fetch('/api/membership/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          membershipLevelId: params.level,
          isYearly: params.isYearly,
          paymentMethod: method,
          paymentChannel: params.paymentChannel,
          isMobile: detectMobileDevice().isMobile,
        }),
      })

      if (!response.ok) {
        throw new Error('Subscription failed')
      }

      const data = await response.json()
      setPaymentId(data.orderId)
      onClose()
      if (method === 'paypro') {
        openPayment(data.checkoutUrl)
      } else if (method === 'other') {
        const form = document.createElement('form')
        form.method = 'POST'
        form.name = 'payssion_payment'
        form.action = 'https://www.payssion.com/payment/create.html'

        Object.entries(data).forEach(([key, value]) => {
          if (key !== 'orderId' && key !== 'checkoutUrl') {
            const input = document.createElement('input')
            input.type = 'hidden'
            input.name = key
            input.value = String(value)
            form.appendChild(input)
          }
        })

        const input = document.createElement('input')
        input.type = 'hidden'
        input.name = 'return_url'
        input.value = `${location.origin}/auth/login`
        form.appendChild(input)

        document.body.appendChild(form)
        form.submit()
        document.body.removeChild(form)
      } else if (method === 'checus') {
        const checusResponse = await fetch(
          'https://p-gate-uat.checus.com/aggregate-pay/api/gateway/orderAndPay',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              sign: data.sign,
            },
            body: JSON.stringify(data.checusData),
          }
        )

        const checusResult = await checusResponse.json()

        if (checusResult.code === 'APPLY_SUCCESS') {
          openPayment(checusResult.data.redirectUrl)
        } else {
          throw new Error(checusResult.msg || 'Checus payment failed')
        }
      }
    } catch (error) {
      console.error('Payment error:', error)
      setIsLoading(false)
      toast({
        variant: 'error',
        title: t('paymentFailed'),
        description: error instanceof Error ? error.message : 'Payment failed',
      })
    }
  }

  const handleCreemPaymentFlow = async (params: {
    level: number
    isYearly: boolean
  }) => {
    try {
      setIsLoading(true)
      onClose()

      const response = await fetch('/api/creem/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          membershipLevelId: params.level,
          isYearly: params.isYearly,
          isMobile: detectMobileDevice().isMobile,
        }),
      })

      if (!response.ok) {
        throw new Error('Creem checkout creation failed')
      }

      const data = await response.json()
      window.location.href = data.checkoutUrl
    } catch (error: any) {
      console.error('Creem 支付错误:', error)
      toast({
        variant: 'error',
        title: t('paymentFailed'),
        description: error.message,
      })
      setIsLoading(false)
    }
  }

  const handlePayssionSubscriptionFlow = async (params: {
    level: number
    isYearly: boolean
    paymentChannel: string
  }) => {
    try {
      setIsLoading(true)
      onClose()

      const response = await fetch(
        '/api/payssion-subscription/create-mandate',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            membershipLevelId: params.level,
            paymentMethod: params.paymentChannel,
            isYearly: params.isYearly,
            isMobile: detectMobileDevice().isMobile,
          }),
        }
      )

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(
          errorData.error || 'Failed to create subscription mandate'
        )
      }

      const data = await response.json()

      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl
      } else {
        throw new Error('No authorization URL received')
      }
    } catch (error: any) {
      console.error('Subscription error:', error)
      toast({
        variant: 'error',
        title: t('createSubscriptionFailed20251211'),
        description: error.message || t('pleaseTryAgainLater220251211'),
      })
      setIsLoading(false)
    }
  }

  const handlePaymentClick = async (
    method: 'stripe' | 'paypro' | 'other' | 'checus' | 'creem',
    channel: string
  ) => {
    if (method === 'stripe') {
      await handleStripePayment()
      return
    }

    if (method === 'creem') {
      await handleCreemPaymentFlow({ level, isYearly })
      return
    }

    if (method === 'paypro' || method === 'checus') {
      await handleExistingPaymentFlow(method, {
        level,
        isYearly,
        paymentChannel: channel,
      })
      return
    }

    if (method === 'other') {
      const enableAutoSubscription =
        process.env.NEXT_PUBLIC_PAYSSION_ENABLE_AUTO === 'true'
      if (
        enableAutoSubscription &&
        isSubscription &&
        PayssionSubscriptionService.isSubscriptionSupported(channel)
      ) {
        await handlePayssionSubscriptionFlow({
          level,
          isYearly,
          paymentChannel: channel,
        })
      } else {
        await handleExistingPaymentFlow('other', {
          level,
          isYearly,
          paymentChannel: channel,
        })
      }
    }
  }

  const enableAutoSubscription =
    process.env.NEXT_PUBLIC_PAYSSION_ENABLE_AUTO === 'true'

  if (!isOpen && !showSuccessModal && !showTimeoutModal && !isLoading)
    return null

  const otherPaymentSection = (
    <div className="border border-purple-500/30 space-y-1 rounded-xl py-3 px-6 mb-3 transition-all duration-300 hover:bg-gradient-to-br hover:from-purple-900/20 hover:to-transparent hover:border-purple-500/50">
      <div className="flex items-center justify-between">
        <div className="text-xl font-medium text-white">{t('other')}</div>
        {enableAutoSubscription && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <button
              type="button"
              onClick={() => setIsSubscription(!isSubscription)}
              className="relative w-3.5 h-3.5 rounded border border-gray-600 flex items-center justify-center cursor-pointer transition-colors flex-shrink-0"
              style={{
                backgroundColor: isSubscription ? '#4b5563' : 'transparent',
              }}
            >
              {isSubscription && (
                <svg
                  className="w-2.5 h-2.5 text-gray-300"
                  viewBox="0 0 12 12"
                  fill="none"
                >
                  <path
                    d="M10 3L4.5 8.5L2 6"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
            <label
              onClick={() => setIsSubscription(!isSubscription)}
              className="cursor-pointer select-none"
            >
              {t('autoRenew20251211')}
            </label>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 md:gap-4 py-2 flex-wrap min-[360px]:flex-nowrap">
        <div
          onClick={() => handlePaymentClick('other', 'tbank_ru')}
          className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 cursor-pointer p-4 rounded-lg"
        >
          <Image
            src="https://aimakesong.x2one.us/assets/images/tbank.svg"
            fill
            className="object-contain"
            sizes="100%"
            priority
            alt="Tbank"
          />
        </div>
        <div
          onClick={() => handlePaymentClick('other', 'yoomoney_ru')}
          className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 cursor-pointer p-4 rounded-lg"
        >
          <Image
            src="https://aimakesong.x2one.us/assets/images/yoomoney.svg"
            fill
            className="object-contain"
            sizes="100%"
            priority
            alt="Yoomoney"
          />
        </div>
        <div
          onClick={() => handlePaymentClick('other', 'sberpay_ru')}
          className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 cursor-pointer p-4 rounded-lg"
        >
          <Image
            src="https://aimakesong.x2one.us/assets/images/sberbank.svg"
            fill
            className="object-contain"
            sizes="100%"
            priority
            alt="Sberbank"
          />
        </div>
      </div>
    </div>
  )

  return (
    <>
      {isLoading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]">
          <div className="bg-[#1a1d24] border border-gray-800 rounded-xl p-6 flex flex-col items-center relative">
            <button
              onClick={() => setIsLoading(false)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-300 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
            <p className="mt-4 text-gray-300">{t('processingSubscription')}</p>
            <p className="mt-3 text-xs text-gray-500 text-center max-w-[280px]">
              {detectMobileDevice().isMobile
                ? t('loadingPaymentTipMobile')
                : t('loadingPaymentTip')}
            </p>
          </div>
        </div>
      )}

      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-[#1a1d24] border border-gray-800 rounded-xl p-8 max-w-md w-full mx-4">
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                {t('subscriptionSuccessful')}
              </h3>
              <p className="text-gray-400 text-center mb-6">
                {t('thankYouForSubscribing')} {t('accessToPremiumFeatures')}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 w-full">
                <button
                  onClick={() => {
                    setShowSuccessModal(false)
                    router.push('/auth/login')
                  }}
                  className="flex-1 py-3 px-4 rounded-lg font-medium bg-gray-800 text-white hover:bg-gray-700 transition-colors flex items-center justify-center gap-2"
                >
                  {t('common.menu.profile')}
                </button>
                <button
                  onClick={() => {
                    setShowSuccessModal(false)
                    router.push('/ai-music-generator')
                  }}
                  className="flex-1 py-3 px-4 rounded-lg font-medium bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  {t('createMusic')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showTimeoutModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-[#1a1d24] border border-gray-800 rounded-xl p-8 max-w-md w-full mx-4">
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center mb-4">
                <AlertCircle className="w-8 h-8 text-yellow-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                {t('paymentProcessing')}
              </h3>
              <p className="text-gray-400 text-center mb-6">
                {t('paymentProcessingDesc')}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 w-full">
                <button
                  onClick={() => {
                    setShowTimeoutModal(false)
                    setPaymentId(null)
                    router.push('/auth/login')
                  }}
                  className="flex-1 py-3 px-4 rounded-lg font-medium bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  {t('goToProfile')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#18161E] border border-purple-500/30 rounded-xl p-3 md:p-7 max-w-md md:max-w-lg w-full max-h-[90vh] flex flex-col shadow-xl shadow-purple-500/10">
            <div className="flex justify-between items-center mb-3 flex-shrink-0">
              <h3 className="text-xl font-semibold text-purple-500">
                {t('selectPaymentMethod')}
              </h3>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-pink-400 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1">
              {/* Stripe 支付选项 */}
              {process.env.NEXT_PUBLIC_STRIPE_ENABLE === 'true' && (
                <div
                  onClick={() => handlePaymentClick('stripe', 'Stripe')}
                  className="border space-y-1 border-blue-500/30 rounded-xl py-3 px-6 mb-3 cursor-pointer transition-all duration-300 hover:bg-gradient-to-br hover:from-blue-900/20 hover:to-transparent hover:border-blue-500/50"
                >
                  <div className="flex justify-between items-center">
                    <div className="text-xl font-medium text-white">Stripe</div>
                    <div className="bg-blue-900/30 text-blue-400 px-3 py-1 rounded-full text-sm">
                      {t('recommended')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 md:gap-4 py-2 flex-wrap min-[360px]:flex-nowrap">
                    <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 pointer-events-none">
                      <Image
                        src="https://oss.x2one.us/tuchuang/img/2025/11/28/1764325020134_8ze5gv.png"
                        fill
                        className="object-contain"
                        sizes="100%"
                        priority
                        alt="Link"
                      />
                    </div>
                    <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 pointer-events-none">
                      <Image
                        src="https://aimakesong.x2one.us/assets/images/visa.svg"
                        fill
                        className="object-contain"
                        sizes="100%"
                        priority
                        alt="Visa"
                      />
                    </div>
                    <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 pointer-events-none">
                      <Image
                        src="https://aimakesong.x2one.us/assets/images/mastercard.svg"
                        fill
                        className="object-contain"
                        sizes="100%"
                        priority
                        alt="MasterCard"
                      />
                    </div>
                    <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 pointer-events-none">
                      <Image
                        src="https://oss.x2one.us/tuchuang/img/2025/11/28/1764326462703_wpeps2.png"
                        fill
                        className="object-contain"
                        sizes="100%"
                        priority
                        alt="JCB"
                      />
                    </div>
                    <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 pointer-events-none">
                      <Image
                        src="https://oss.x2one.us/tuchuang/img/2025/11/28/1764325209976_lsebzu.png"
                        fill
                        className="object-contain"
                        sizes="100%"
                        priority
                        alt="AmericanExpress"
                      />
                    </div>
                    <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 pointer-events-none">
                      <Image
                        src="https://aimakesong.x2one.us/assets/images/alipay.svg"
                        fill
                        className="object-contain"
                        sizes="100%"
                        priority
                        alt="AliPay"
                      />
                    </div>
                  </div>
                </div>
              )}

              {isRussianLocale && otherPaymentSection}

              {/* Creem 支付选项 */}
              {process.env.NEXT_PUBLIC_CREEM_ENABLE === 'true' && (
                <div
                  onClick={() => handlePaymentClick('creem', 'Creem')}
                  className="border space-y-1 border-purple-500/30 rounded-xl py-3 px-6 mb-3 cursor-pointer transition-all duration-300 hover:bg-gradient-to-br hover:from-purple-900/20 hover:to-transparent hover:border-purple-500/50"
                >
                  <div className="flex justify-between items-center">
                    <div className="text-xl font-medium text-white">Creem</div>
                  </div>
                  <div className="flex items-center gap-2 md:gap-4 py-2 flex-wrap min-[360px]:flex-nowrap">
                    <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0">
                      <Image
                        src="https://oss.x2one.us/tuchuang/other/2025/12/28/1766912503211_za0itt.svg"
                        fill
                        className="object-contain"
                        sizes="100%"
                        priority
                        alt="Creem"
                      />
                    </div>
                    <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0">
                      <Image
                        src="https://aimakesong.x2one.us/assets/images/visa.svg"
                        fill
                        className="object-contain"
                        sizes="100%"
                        priority
                        alt="Visa"
                      />
                    </div>
                    <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0">
                      <Image
                        src="https://oss.x2one.us/tuchuang/other/2025/12/29/1767022285751_b0lmce.svg"
                        fill
                        className="object-contain"
                        sizes="100%"
                        priority
                        alt="MasterCard"
                      />
                    </div>
                    <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0">
                      <Image
                        src="https://oss.x2one.us/tuchuang/other/2025/12/29/1767022349242_gjdzbn.svg"
                        fill
                        className="object-contain"
                        sizes="100%"
                        priority
                        alt="Amex"
                      />
                    </div>
                    <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0">
                      <Image
                        src="https://oss.x2one.us/tuchuang/other/2025/12/29/1767022176842_t38tif.svg"
                        fill
                        className="object-contain"
                        sizes="100%"
                        priority
                        alt="UnionPay"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* PayPro 支付选项 */}
              <div
                onClick={() => handlePaymentClick('paypro', 'PayPal')}
                className="border space-y-1 border-purple-500/30 rounded-xl py-3 px-6 mb-3 cursor-pointer transition-all duration-300 hover:bg-gradient-to-br hover:from-purple-900/20 hover:to-transparent hover:border-purple-500/50"
              >
                <div className="text-xl font-medium text-white">PayPro</div>
                <div className="flex items-center gap-2 md:gap-4 py-2 flex-wrap min-[360px]:flex-nowrap">
                  <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 pointer-events-none">
                    <Image
                      src="https://aimakesong.x2one.us/assets/images/paypal.svg"
                      fill
                      className="object-contain"
                      sizes="100%"
                      priority
                      alt="PayPal"
                    />
                  </div>
                  <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 pointer-events-none">
                    <Image
                      src="https://aimakesong.x2one.us/assets/images/visa.svg"
                      fill
                      className="object-contain"
                      sizes="100%"
                      priority
                      alt="Visa"
                    />
                  </div>
                  <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 pointer-events-none">
                    <Image
                      src="https://oss.x2one.us/tuchuang/other/2025/12/29/1767022285751_b0lmce.svg"
                      fill
                      className="object-contain"
                      sizes="100%"
                      priority
                      alt="MasterCard"
                    />
                  </div>
                  <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 pointer-events-none">
                    <Image
                      src="https://aimakesong.x2one.us/assets/images/alipay.svg"
                      fill
                      className="object-contain"
                      sizes="100%"
                      priority
                      alt="AliPay"
                    />
                  </div>
                  <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 pointer-events-none">
                    <Image
                      src="https://aimakesong.x2one.us/assets/images/webmoney.svg"
                      fill
                      className="object-contain"
                      sizes="100%"
                      priority
                      alt="WebMoney"
                    />
                  </div>
                  <div className="relative w-10 h-7 md:w-12 md:h-8 flex-shrink-0 pointer-events-none">
                    <Image
                      src="https://aimakesong.x2one.us/assets/images/wechat.svg"
                      fill
                      className="object-contain"
                      sizes="100%"
                      priority
                      alt="WeChat"
                    />
                  </div>
                </div>
              </div>

              {!isRussianLocale && otherPaymentSection}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default PaymentMethodModal
