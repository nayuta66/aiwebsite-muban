'use client'

import { useLocale } from 'next-intl'
import GDPRConsentBar from './GDPRConsentBar'

const DISPLAY_LOCALES = ['fr', 'de', 'es']

export default function GDPRConsentProvider() {
  const locale = useLocale()

  if (!locale || !DISPLAY_LOCALES.includes(locale)) {
    return null
  }

  return <GDPRConsentBar />
}
