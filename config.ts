export const config = {
  i18n: {
    locales: {
      en: {
        currency: 'USD',
        label: 'English',
      },
      es: {
        currency: 'USD',
        label: 'Español',
      },
      de: {
        currency: 'USD',
        label: 'Deutsch',
      },
      fr: {
        currency: 'USD',
        label: 'Français',
      },
      ja: {
        currency: 'JPY',
        label: '日本語',
      },
      ko: {
        currency: 'KRW',
        label: '한국어',
      },
      pt: {
        currency: 'BRL',
        label: 'Português',
      },
      ru: {
        currency: 'RUB',
        label: 'Русский',
      },
      th: {
        currency: 'THB',
        label: 'ไทย',
      },
      vi: {
        currency: 'VND',
        label: 'Tiếng Việt',
      },
      'zh-CN': {
        currency: 'CNY',
        label: '简体中文',
      },
      'zh-HK': {
        currency: 'HKD',
        label: '繁體中文-香港',
      },
      'zh-TW': {
        currency: 'TWD',
        label: '繁體',
      },
    },
    defaultLocale: 'en',
    defaultCurrency: 'USD',
    localeCookieName: 'NEXT_LOCALE',
  },
  teams: {
    avatarColors: ['#4e6df5', '#e5a158', '#9dbee5', '#ced3d9'],
  },
  auth: {
    redirectAfterLogout: '/',
    sessionCookieName: 'auth_session',
    sessionCookieMaxAge: 60 * 60 * 24 * 30,
  },
  mailing: {
    provider: 'nodemailer',
    from: 'support@sass-ai-template.ai',
  },
  ui: {
    // enabledThemes: ['light', 'dark'],
    enabledThemes: ['light', 'dark'],
    defaultTheme: 'dark',
  },
} as const satisfies Config

export type Config = {
  i18n: {
    locales: {
      [locale: string]: {
        currency: string
        label: string
      }
    }
    defaultLocale: string
    defaultCurrency: string
    localeCookieName: string
  }
  teams: { avatarColors: string[] }
  auth: {
    redirectAfterLogout: string
    sessionCookieName: string
    sessionCookieMaxAge: number
  }
  mailing: {
    provider:
      | 'custom'
      | 'console'
      | 'plunk'
      | 'resend'
      | 'postmark'
      | 'nodemailer'
    from?: string
  }
  ui: {
    enabledThemes: Array<'light' | 'dark'>
    defaultTheme: Config['ui']['enabledThemes'][number]
  }
}

export type Locale = keyof (typeof config)['i18n']['locales']
