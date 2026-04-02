'use client'

import { useAtom } from 'jotai'
import { promotionModalOpenAtom } from '@/store/promotion-modal'
import { useState, useEffect } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { useTranslations } from 'next-intl'
import { Link } from '@i18n/routing'

export function PromotionModal() {
  const t = useTranslations('colorEnhancePromotionModal')
  const [isOpen, setIsOpen] = useAtom(promotionModalOpenAtom)
  const [timeLeft, setTimeLeft] = useState(20 * 60) // 20分钟，单位：秒
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // 倒计时逻辑
  useEffect(() => {
    if (!isOpen || !mounted) return

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          setIsOpen(false) // 时间到自动关闭
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isOpen, mounted, setIsOpen])

  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60

  const handleClose = () => {
    setIsOpen(false)
  }

  const handleCopyCode = () => {
    navigator.clipboard.writeText('DREAMPRO65')
    // 可以添加 toast 提示
  }

  if (!mounted) return null

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Portal
        container={typeof window !== 'undefined' ? document.body : null}
      >
        {/* 弹窗内容 */}
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[90vw] max-w-[420px] focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
          <div className="relative bg-[#333333] rounded-2xl sm:rounded-3xl p-6 sm:p-10 text-center shadow-2xl border border-gray-800/50">
            {/* 关闭按钮 */}
            <Dialog.Close
              onClick={handleClose}
              className="absolute top-5 right-5 text-gray-500 hover:text-white transition-colors"
              aria-label={t('close')}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </Dialog.Close>

            {/* 标题 */}
            <h2 className="text-[#BFFF0B] font-bold text-lg sm:text-xl tracking-wider mb-4">
              {t('title')}
            </h2>

            {/* 折扣 */}
            <div className="text-[#BFFF0B] text-[42px] sm:text-[50px] font-black leading-none mb-2 tracking-tight">
              {t('discount67Off')}
            </div>

            {/* 副标题 */}
            <p className="text-gray-400 text-xs sm:text-sm font-medium tracking-wide mb-6 sm:mb-8">
              {t('allAnnualPlans')}
            </p>

            {/* 立即查看按钮 */}
            <Dialog.Close asChild>
              <Link
                href="/pricing"
                className="w-full bg-[#BFFF0B] text-black font-bold py-3 sm:py-4 rounded-xl mb-6 sm:mb-8 hover:bg-[#D4FF4D] transition-colors shadow-lg shadow-[#BFFF0B]/20 inline-flex items-center justify-center"
              >
                {t('ctaImmediateView')}
              </Link>
            </Dialog.Close>

            {/* 倒计时 */}
            <div className="flex justify-center gap-8 sm:gap-12">
              <div className="flex flex-col items-center">
                <div className="text-[#BFFF0B] text-4xl sm:text-5xl font-bold leading-none mb-2">
                  {minutes}
                </div>
                <div className="text-[#BFFF0B] text-xs font-semibold tracking-wider">
                  {t('minutes')}
                </div>
              </div>
              <div className="flex flex-col items-center">
                <div className="text-[#BFFF0B] text-4xl sm:text-5xl font-bold leading-none mb-2">
                  {seconds.toString().padStart(2, '0')}
                </div>
                <div className="text-[#BFFF0B] text-xs font-semibold tracking-wider">
                  {t('seconds')}
                </div>
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
