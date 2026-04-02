'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'

type ConsentDecision = 'accept' | 'reject' | 'customize'

export interface GDPRConsentBarProps {
  storageKey?: string
  title?: string
  description?: ReactNode
  policyUrl?: string
  acceptLabel?: string
  rejectLabel?: string
  className?: string
  onClose?: (decision: ConsentDecision) => void
}

const DEFAULT_KEY = 'gdpr_consent_acknowledged'

export default function GDPRConsentBar({
  storageKey = DEFAULT_KEY,
  title,
  policyUrl = 'https://www.cookieyes.com/cookie-policy/',
  acceptLabel,
  rejectLabel,
  description,
  className = '',
  onClose,
}: GDPRConsentBarProps) {
  const [isVisible, setIsVisible] = useState(false)
  const t = useTranslations('colorEnhanceGdprConsentBar')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const stored = window.localStorage.getItem(storageKey)
    if (!stored) {
      setIsVisible(true)
    }
  }, [storageKey])

  const handleDecision = (decision: ConsentDecision) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(storageKey, decision)
    }
    setIsVisible(false)
    onClose?.(decision)
  }

  if (!isVisible) {
    return null
  }

  const resolvedTitle = title ?? t('title')
  const resolvedDescription =
    description ??
    t.rich('description', {
      a: (chunks) => (
        <a
          href={policyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-purple-300 underline-offset-4 hover:text-purple-200"
        >
          {chunks}
        </a>
      ),
    })
  const resolvedAcceptLabel = acceptLabel ?? t('acceptLabel')
  const resolvedRejectLabel = rejectLabel ?? t('rejectLabel')
  const closeLabel = t('closeLabel')

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-[100] transition-all ${className}`}
    >
      <div
        style={{ background: 'black' }}
        className="relative w-full px-4 py-6 sm:px-6 sm:py-8 [&]:!bg-gradient-to-r [&]:!from-[#0f0716] [&]:!to-[#1f0f32]"
      >
        <button
          type="button"
          onClick={() => handleDecision('reject')}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-gray-300 transition hover:text-white hover:bg-purple-900/40 sm:right-6 sm:top-6"
          aria-label={closeLabel}
        >
          <svg
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center sm:gap-6">
            <div className="flex-1">
              <p className="text-lg font-semibold text-white">
                {resolvedTitle}
              </p>
              <p className="mt-2 text-sm text-gray-200">
                {resolvedDescription}
              </p>
            </div>
            <div className="flex w-full flex-row flex-nowrap items-center justify-end gap-3 text-sm sm:w-auto">
              <button
                type="button"
                onClick={() => handleDecision('reject')}
                className="flex-1 rounded-2xl border border-purple-600/70 bg-black/40 px-4 py-2 font-medium text-white transition hover:border-purple-400 hover:bg-purple-900/40 sm:flex-initial"
              >
                {resolvedRejectLabel}
              </button>
              <button
                type="button"
                onClick={() => handleDecision('accept')}
                className="flex-1 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-500 px-4 py-2 font-semibold text-white shadow-lg shadow-pink-500/40 transition hover:opacity-90 sm:flex-initial"
              >
                {resolvedAcceptLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
