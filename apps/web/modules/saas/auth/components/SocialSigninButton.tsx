'use client'

import { Button } from '@ui/components/button'
import { useTranslations } from 'next-intl'
import type { JSXElementConstructor } from 'react'
import type React from 'react'
import Image from 'next/image'

type IconProps = {
  className?: string
}

export const oAuthProviders: Record<
  string,
  {
    name: string
    icon: JSXElementConstructor<React.SVGProps<SVGSVGElement>>
  }
> = {
  google: {
    name: 'Google',
    icon: ({ ...props }: IconProps) => (
      <Image
        src="/images/icons/google.svg"
        alt="Google"
        width={20}
        height={20}
        className={props.className}
      />
    ),
  },
}

export function SocialSigninButton({
  provider,
  className,
  onClick,
}: {
  provider: keyof typeof oAuthProviders
  className?: string
  onClick?: () => void
}) {
  const t = useTranslations()
  const providerData = oAuthProviders[provider]

  return (
    <Button
      asChild
      type="button"
      className={`group w-full h-12 rounded-xl font-semibold text-base transition-all duration-300 hover:scale-[1.02] hover:shadow-lg ${className}`}
      style={{
        background: '#fff990',
        color: '#0E151F',
      }}
    >
      <a
        href={`/api/oauth/${provider}`}
        onClick={onClick}
        className="flex items-center justify-center gap-3 w-full"
      >
        {providerData.icon && (
          <providerData.icon className="w-5 h-5" />
        )}
        <span>{t('continueWithGoogle')}</span>
      </a>
    </Button>
  )
}
