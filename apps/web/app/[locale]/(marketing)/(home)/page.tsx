import { buildCanonicalUrl } from '@/lib/canonical'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata({
  params,
}: {
  params: { locale: string }
}) {
  const t = await getTranslations()
  return {
    title: t('homePageMetadataTitle'),
    description: t('homePageMetadataDescription'),
    alternates: {
      canonical: buildCanonicalUrl(params.locale),
    },
  }
}

export default function Home() {
  return (
    <>
      <div className="min-h-screen bg-[#1d2318]">saas-ai-template</div>
    </>
  )
}
