'use client'

import { config } from '@config'
import { usePathname, useRouter } from '@i18n/routing'
import { Button } from '@ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@ui/components/dropdown-menu'
import { cn } from '@ui/lib'
import { ChevronDown, Globe } from 'lucide-react'
import { useLocale } from 'next-intl'
import { useSearchParams } from 'next/navigation'

const { locales } = config.i18n

export function LocaleSwitch({ buttonClassName }: { buttonClassName?: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const currentLocale = useLocale()

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'min-w-[40px] flex-shrink-0 gap-1 whitespace-nowrap px-2 text-xs md:min-w-36 md:gap-2 md:px-3 md:text-sm',
            buttonClassName
          )}
        >
          <Globe className="h-4 w-4 flex-shrink-0 md:h-5 md:w-5" />
          <span>{locales[currentLocale as keyof typeof locales].label}</span>
          <ChevronDown className="h-3 w-3 flex-shrink-0 md:h-4 md:w-4" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent>
        <DropdownMenuRadioGroup
          value={currentLocale}
          onValueChange={(value) => {
            router.push(
              {
                pathname,
                query: Object.fromEntries(searchParams.entries()),
              },
              { locale: value }
            )
            router.refresh()
          }}
        >
          {Object.entries(locales)
            .filter(([locale]) => locale !== 'zh-CN' && locale !== 'zh-HK')
            .map(([locale, { label }]) => {
              return (
                <DropdownMenuRadioItem
                  key={locale}
                  value={locale}
                  className="cursor-pointer"
                >
                  {label}
                </DropdownMenuRadioItem>
              )
            })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
