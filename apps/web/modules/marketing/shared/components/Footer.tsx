'use client'

import { config } from '@config'
import { Link, useRouter as useI18nRouter, usePathname } from '@i18n/routing'
import { Logo } from '@shared/components/Logo'
import { cn } from '@ui/lib'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'

export function Footer() {
  const t = useTranslations()
  const i18nRouter = useI18nRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const currentLocale = useLocale()
  const { locales } = config.i18n

  const localeEntries = Object.entries(locales).filter(
    ([locale]) => locale !== 'zh-CN' && locale !== 'zh-HK'
  )

  const handleLocaleChange = (locale: string) => {
    i18nRouter.push(
      {
        pathname,
        query: Object.fromEntries(searchParams.entries()),
      },
      { locale }
    )
    i18nRouter.refresh()
  }

  return (
    <footer className="py-12">
      <div className="container">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div>
            <Logo className="opacity-70 grayscale" />
            <p className="mt-3 text-sm opacity-70">
              © {new Date().getFullYear()} support@sass-ai-template.ai
            </p>
            <p className="mt-3 text-sm opacity-70">
              AIYONG TECHNOLOGY CO., LIMITED（78176566） RM Al, 11/F, WINNER
              BUILDING, 36 MAN YUE STREET, HUNG HOM HONG KONG
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <div className="font-semibold text-base tracking-widest opacity-30">
              {t('featuresTitle')}
            </div>
            {/* <Link href='/portal-development' className='block'>
              门户开发服务
            </Link> */}
            <Link href="/ai-generator" className="block">
              {t('createMusicBtn0914')}
            </Link>

            {/* <Link href="/ai-lyrics-generator" className="block">
              {t('menu.aiLyricsGenerator')}
            </Link>

            <Link href="/ai-text-to-song" className="block">
              {t('menu.textToSong')}
            </Link>

            <Link href="/ai-song-cover" className="block">
              {t('menu.songCover')}
            </Link> */}

            <Link href="/vocal-remover" className="block">
              {t('menu.vocalRemover')}
            </Link>

            <Link href="/audio-to-midi" className="block">
              {t('menu.audioToMidi')}
            </Link>

            <Link href="/blog" className="block">
              {t('blog')}
            </Link>

            <Link href="/pricing" className="block">
              {t('common.menu.pricing')}
            </Link>
          </div>

          <div className="flex flex-col gap-2">
            <div className="font-semibold text-base tracking-widest opacity-30">
              {t('supportTitle')}
            </div>

            <Link href="/legal/privacy-policy" className="block">
              {t('privacyPolicy')}
            </Link>

            <Link href="/legal/terms" className="block">
              {t('termsAndConditions')}
            </Link>

            <Link href="/contact" className="block">
              {t('contact.text')}
            </Link>

            <Link href="/about" className="block">
              {t('aboutUs')}
            </Link>
          </div>
        </div>

        <div className="mt-8 border-t border-white/10 pt-6">
          <div className="mb-3 font-semibold text-base tracking-widest opacity-30">
            Language
          </div>
          <div className="flex flex-wrap gap-2">
            {localeEntries.map(([locale, { label }]) => (
              <button
                key={locale}
                type="button"
                onClick={() => handleLocaleChange(locale)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs transition-colors',
                  currentLocale === locale
                    ? 'border-[#fff990] bg-[#fff990]/15 text-[#fff990]'
                    : 'border-white/20 text-white/80 hover:border-white/40 hover:text-white'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
