import { Toaster } from '@ui/components/toaster'
import { cn } from '@ui/lib'
import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getMessages } from 'next-intl/server'
import { Poppins } from 'next/font/google'
import NextTopLoader from 'nextjs-toploader'

// @ts-ignore
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'

import { ApiClientProvider } from '@shared/components/ApiClientProvider'
import { GoogleOneTapProvider } from '@shared/components/GoogleOneTapProvider'
import { GradientBackgroundWrapper } from '@shared/components/GradientBackgroundWrapper'
import { ThemeProvider } from 'next-themes'
import './globals.css'
import 'cropperjs/dist/cropper.css'

import { config } from '@config'
import EnglishAutoSchema from '@seo/components/EnglishAutoSchema'
import { JsonLd } from '@seo/components/JsonLd'
import {
  organizationJsonLd,
  softwareApplicationJsonLd,
  websiteJsonLd,
} from '@seo/lib/schema'
import GDPRConsentProvider from '../../components/GDPRConsentProvider'
const sansFont = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
})

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const locale = await getLocale()
  const messages = await getMessages()

  // const userInfo = (await fetchUserInfo()) || []

  // console.log('faith=============userInfo', userInfo)

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        {/* 站点级 Schema（全语言共用）：Organization + WebSite */}
        <JsonLd
          id="schema-org-site"
          data={{
            '@context': 'https://schema.org',
            '@graph': [
              organizationJsonLd(),
              websiteJsonLd(),
              softwareApplicationJsonLd(),
            ],
          }}
        />
        {/* Favicon 配置 - 使用专门生成的文件 */}
        <link
          rel="icon"
          href="/favicon_io/favicon-32x32.png?v=1.0.0"
          type="image/png"
          sizes="32x32"
        />
        <link
          rel="icon"
          href="/favicon_io/favicon-16x16.png?v=1.0.0"
          type="image/png"
          sizes="16x16"
        />
        <link
          rel="shortcut icon"
          href="/favicon_io/favicon.ico?v=1.0.0"
          type="image/x-icon"
        />
        <link
          rel="apple-touch-icon"
          href="/favicon_io/apple-touch-icon.png?v=1.0.0"
          sizes="180x180"
        />
      </head>
      <body
        suppressHydrationWarning
        className={cn(
          'min-h-screen bg-background font-sans text-foreground antialiased',
          sansFont.variable
        )}
      >
        <NextTopLoader color="var(--colors-primary)" />
        <NextIntlClientProvider locale={locale} messages={messages}>
          {/* 页面级 Schema（按路由自动生成，多语言输出）：WebPage/Breadcrumb/BlogPosting/SoftwareApplication */}
          <EnglishAutoSchema />
          <ThemeProvider
            attribute="class"
            disableTransitionOnChange
            enableSystem
            defaultTheme={config.ui.defaultTheme}
            themes={config.ui.enabledThemes}
          >
            <ApiClientProvider>
              <GoogleOneTapProvider>
                <GradientBackgroundWrapper>
                  {children}
                </GradientBackgroundWrapper>
              </GoogleOneTapProvider>
            </ApiClientProvider>
          </ThemeProvider>
          <Toaster />
          <GDPRConsentProvider />
        </NextIntlClientProvider>
        {/* 开发者工具禁用组件 */}
        {/* <ClientDevToolDisabler /> */}

        {/* vercel speed */}
        <SpeedInsights />

        {/* vercel */}
        <Analytics />
      </body>
    </html>
  )
}
