// page.tsx
import { getTranslations } from 'next-intl/server'
import { LoginClient } from './LoginPage'
import { UserProfileClient } from '../components/UserProfile'
import { getUserFromCookies } from '../../../../utils/cookies'
import { buildCanonicalUrl } from '@/lib/canonical'

export async function generateMetadata({
  params,
}: {
  params: { locale: string }
}) {
  const t = await getTranslations()
  return {
    title: t('loginPageTitle'),
    description: t('loginPageDesc'),
    keywords: t('loginPageKeywords'),
    alternates: {
      canonical: buildCanonicalUrl(params.locale, '/auth/login'),
    },
  }
}

export default async function LoginPage() {
  const user = await getUserFromCookies()

  if (!user) {
    return <LoginClient />
  }

  return <UserProfileClient user={user} />
}
