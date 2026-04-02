// components/UserProfile/UserStats.tsx
'use client'
import { Award, Clock, RefreshCw, Settings } from 'lucide-react'
import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useTranslations } from 'next-intl'
interface UserStatsProps {
  points: number
  balance: number
  membershipEndDate?: string
  onRenew?: () => void
  isLoadingUserInfo?: boolean
}

export function UserStats({
  points,
  balance,
  membershipEndDate,
  onRenew,
  isLoadingUserInfo = false,
}: UserStatsProps) {
  const [hasSubscription, setHasSubscription] = useState(false)
  const [paymentMethods, setPaymentMethods] = useState<string[]>([])
  const [checkingSubscription, setCheckingSubscription] = useState(true)
  const [isRenewing, setIsRenewing] = useState(false)
  const [showPaymentMethodModal, setShowPaymentMethodModal] = useState(false)
  const [mounted, setMounted] = useState(false)
  const t = useTranslations('userStats')
  const t2 = useTranslations()

  const isExpired = membershipEndDate
    ? new Date(membershipEndDate) < new Date()
    : true

  const checkSubscription = async () => {
    try {
      const response = await fetch('/api/user/subscription-info')
      const data = await response.json()

      if (data.success && data.data.has_active_subscription) {
        setHasSubscription(true)
        setPaymentMethods(data.data.payment_methods || [])
      }
    } catch (error) {
      console.error('Failed to check subscription:', error)
    } finally {
      setCheckingSubscription(false)
    }
  }

  const handleManageSubscription = async () => {
    if (paymentMethods.length === 0) return

    if (paymentMethods.length === 1) {
      await handleManageByPaymentMethod(paymentMethods[0])
    } else {
      setShowPaymentMethodModal(true)
    }
  }

  const handleManageByPaymentMethod = async (paymentMethod: string) => {
    console.log('paymentMethod', paymentMethod)

    try {
      setIsRenewing(true)
      setShowPaymentMethodModal(false)
      if (paymentMethod === 'Stripe') {
        const response = await fetch('/api/stripe/create-portal-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ returnUrl: window.location.href }),
        })

        const data = await response.json()

        if (data.url) {
          window.location.href = data.url
        } else {
          throw new Error('Failed to get portal URL')
        }
      } else if (paymentMethod === 'Payssion') {
        window.location.href = '/subscriptions'
      } else if (paymentMethod === 'Creem') {
        const response = await fetch('/api/creem/portal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        })

        if (!response.ok) {
          throw new Error('Failed to create Creem portal')
        }

        const data = await response.json()
        window.location.href = data.portalUrl
      } else if (paymentMethod === 'paypro') {
      }
    } catch (error) {
      console.error('Failed to open portal:', error)
    } finally {
      setIsRenewing(false)
    }
  }

  useEffect(() => {
    setMounted(true)
    checkSubscription()
  }, [])

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return t('notAvailable')
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const getPaymentMethodLabel = (method: string) => {
    const labels: Record<string, string> = {
      stripe: 'Stripe',
      creem: 'Creem',
      payssion: 'Payssion',
      payssion_subscription: 'Payssion',
      other: 'Payssion',
      paypro: 'PayPro',
    }
    return labels[method] || method
  }

  return (
    <>
      <div className="space-y-4 mt-6">
        {/* First Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-3 rounded-lg bg-gray-800/50 backdrop-blur-sm border border-gray-700">
            <div className="flex items-center space-x-4">
              <Award className="flex-shrink-0 w-8 h-8 text-purple-400" />
              {isLoadingUserInfo ? (
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-700 rounded w-16 animate-pulse"></div>
                  <div className="h-6 bg-gray-700 rounded w-32 animate-pulse"></div>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-gray-400">{t('points')}</p>
                  <p className="text-xl font-bold">
                    {`${t('points')}: ${points}`}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Second Row */}
        <div className="w-full">
          <div className="p-3 rounded-lg bg-gray-800/50 backdrop-blur-sm border border-gray-700">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center space-x-4 flex-1">
                <Clock className="flex-shrink-0 w-8 h-8 text-purple-400" />
                {isLoadingUserInfo ? (
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-700 rounded w-24 animate-pulse"></div>
                    <div className="h-6 bg-gray-700 rounded w-48 animate-pulse"></div>
                  </div>
                ) : (
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-400">
                      {t('subscriptionExpires')}
                    </p>
                    <p className="text-xl font-bold">
                      {formatDate(membershipEndDate)}
                    </p>
                    {isExpired && onRenew && (
                      <button
                        onClick={onRenew}
                        className="mt-2 flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-md transition-colors"
                      >
                        <RefreshCw className="w-4 h-4" />
                        <span>{t('renewNow')}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
              {/* 管理订阅按钮 */}
              {!isLoadingUserInfo &&
                !isExpired &&
                (checkingSubscription ? (
                  <div className="h-10 w-full sm:w-auto bg-gray-700 rounded-lg animate-pulse"></div>
                ) : hasSubscription ? (
                  <button
                    onClick={handleManageSubscription}
                    disabled={isRenewing}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-3 py-2 text-sm text-gray-400 hover:text-gray-300 border border-gray-600 hover:border-gray-500 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Settings className="w-4 h-4 flex-shrink-0" />
                    <span className="whitespace-nowrap">
                      {isRenewing
                        ? t2('loading')
                        : t2('userStats.manageSubscription')}
                    </span>
                  </button>
                ) : null)}
            </div>
          </div>
        </div>
      </div>

      {/* 支付方式选择弹窗 */}
      {mounted &&
        showPaymentMethodModal &&
        createPortal(
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[9999]">
            <div className="bg-gray-800 p-6 rounded-lg max-w-sm w-full mx-4 border border-gray-700">
              <h3 className="text-xl font-semibold mb-4">
                {t2('common.selectPaymentMethod')}
              </h3>
              <p className="text-gray-400 mb-6 text-sm">
                {t2('common.multipleSubscriptionsDetected')}
              </p>
              <div className="space-y-3">
                {paymentMethods.map((method) => (
                  <button
                    key={method}
                    onClick={() => handleManageByPaymentMethod(method)}
                    disabled={isRenewing}
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 text-white rounded-lg hover:bg-gray-700 hover:border-gray-500 transition-all duration-200 font-medium text-left disabled:opacity-50"
                  >
                    {getPaymentMethodLabel(method)}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setShowPaymentMethodModal(false)}
                disabled={isRenewing}
                className="mt-4 w-full px-4 py-2 text-gray-400 hover:text-gray-300 transition-colors disabled:opacity-50"
              >
                {t2('common.confirmation.cancel')}
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
