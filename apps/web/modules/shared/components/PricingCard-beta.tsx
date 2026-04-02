'use client'
import { CheckCircle, XCircle, LucideIcon } from 'lucide-react'
import Cookies from 'js-cookie'
import { useRouter } from '@shared/hooks/router'
import { useState } from 'react'
import DailyOfferBadge from './DailyOfferBadge'
import PaymentMethodModal from './PaymentMethodModal'

export interface PlanFeatures {
  level: number
  title: string
  IconComponent: LucideIcon
  price: string
  originalPrice?: string
  credits: string
  saveText?: string
  description?: string
  features: string[]
  popularBadge?: string
  disabledFeatures?: string[]
  isPopular?: boolean
  buttonText?: string
  buttonVariant?: 'dark' | 'light'
  disabled?: boolean
  className?: string
  isYearly?: boolean
  discountPercent?: number
}

interface PricingCardProps extends PlanFeatures {}

const PricingCard: React.FC<PricingCardProps> = ({
  isYearly,
  level,
  title,
  IconComponent,
  price,
  originalPrice,
  discountPercent,
  description,
  features,
  disabledFeatures = [],
  isPopular = false,
  buttonText = 'Subscribe Now',
  buttonVariant = 'dark',
  disabled = false,
  className,
}) => {
  const [showPaymentMethodModal, setShowPaymentMethodModal] = useState(false)
  const [showCryptoModal, setShowCryptoModal] = useState(false)

  const router = useRouter()

  const handleClick = async () => {
    const oauth_email = Cookies.get('oauth_email')

    if (!oauth_email) {
      router.push('/auth/login')
      return
    }

    if (price === 'Free' || level === 0) {
      router.push('/')
      return
    }

    setShowPaymentMethodModal(true)
  }

  return (
    <>
      <PaymentMethodModal
        isOpen={showPaymentMethodModal}
        onClose={() => setShowPaymentMethodModal(false)}
        level={level}
        isYearly={!!isYearly}
      />

      <div
        className={`bg-[#17202B] ${className} border ${
          isPopular
            ? 'scale-105 shadow-2xl shadow-purple-500/20 bg-gradient-to-b from-[#A855F7]/20 via-[#6366F1]/10 to-[#10B981]/20 border-[#A855F7]/40'
            : 'border-[#17202B]'
        } rounded-3xl p-6 flex flex-col h-full relative hover:bg-[#1A2332] transition-all duration-300 ${
          disabled
            ? 'opacity-50 cursor-not-allowed pointer-events-none z-10'
            : ''
        } ${isPopular ? 'z-20' : 'z-10'}`}
      >
        {/* {saveText && (
          <span className="absolute top-4 left-4 text-green-400 text-sm font-medium">
            {saveText}
          </span>
        )} */}
        {isPopular && (
          <DailyOfferBadge
            credits={isYearly ? 800 : 300}
            className="absolute top-0 right-2"
          />
        )}

        <div className={`text-center mb-6 ${isPopular ? 'relative' : ''}`}>
          {isPopular && (
            <div className="absolute -inset-6 -top-8 bg-gradient-to-b from-[#A855F7]/30 via-[#6366F1]/20 to-[#10B981]/20 blur-xl opacity-40 -z-10" />
          )}
          <div className="flex items-center justify-center gap-2 mb-2 mt-10">
            <IconComponent
              className={`w-6 h-6 ${
                isPopular ? 'text-[#A855F7]' : 'text-[#A855F7]'
              }`}
            />
            <h3
              className={`text-xl font-semibold ${
                isPopular ? 'text-[#A855F7]' : 'text-[#A855F7]'
              }`}
            >
              {title}
            </h3>
          </div>
          {/* <p className="text-gray-300 mb-4 font-medium">{credits}</p> */}

          {/* Price display with original price and discount */}
          <div className="flex flex-col items-center justify-center mb-2">
            {originalPrice && (
              <div className="flex items-center justify-center gap-2 mb-1">
                <span className="text-gray-500 line-through text-sm">
                  {originalPrice}
                </span>
                {discountPercent && (
                  <span className="text-xs px-2 py-0.5 bg-green-500/20 text-green-400 rounded-full">
                    -{discountPercent}%
                  </span>
                )}
              </div>
            )}
            <h4
              className={`text-2xl font-bold ${
                isPopular ? 'text-[#A855F7]' : 'text-white'
              }`}
            >
              {price}
            </h4>
            {description && (
              <p
                className={`text-xs md:text-sm mt-2 font-semibold text-center rounded-full px-3 py-1 transition-all ${
                  isPopular
                    ? 'bg-gradient-to-r from-[#A855F7]/30 via-[#6366F1]/30 to-[#10B981]/30 text-white shadow-lg shadow-[#A855F7]/30'
                    : 'bg-white/10 text-[#A855F7] border border-[#A855F7]/40'
                }`}
              >
                {description}
              </p>
            )}
          </div>

          {!disabled && (
            <button
              onClick={handleClick}
              className={`relative overflow-visible w-full py-3 px-4 rounded-lg font-medium transition-all duration-300
  ${
    isPopular
      ? 'bg-[#fff990] text-[#0E151F] hover:opacity-90 shadow-lg shadow-[#fff990]/30'
      : buttonVariant === 'dark'
      ? 'bg-[#17202B] text-white hover:bg-[#1A2332] border border-[rgba(255,255,255,0.1)]'
      : 'bg-[#A855F7] text-white hover:bg-[#9333EA]'
  }`}
            >
              {buttonText}
            </button>
          )}
        </div>

        <div className="space-y-4">
          {features.map((feature, index) => (
            <div key={index} className="flex items-center gap-3">
              <CheckCircle
                className={`w-5 h-5 ${
                  isPopular ? 'text-[#10B981]' : 'text-[#A855F7]'
                } flex-shrink-0`}
              />
              <span className={`${isPopular ? 'text-white' : 'text-[rgba(255,255,255,0.8)]'}`}>
                {feature}
              </span>
            </div>
          ))}

          {disabledFeatures?.map((feature, index) => (
            <div key={index} className="flex items-center gap-3">
              <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
              <span className="text-[rgba(255,255,255,0.3)]">{feature}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

export default PricingCard
