import { Link } from '@i18n/routing'
import MarqueeAd from '@marketing/shared/components/MarqueeAd'
import { NavBar } from '@marketing/shared/components/NavBar'
import { UserContextProvider } from '@saas/auth/lib/user-context'
import { Footer } from '@saas/shared/components/Footer'
import { ColorModeToggle } from '@shared/components/ColorModeToggle'
import { LocaleSwitch } from '@shared/components/LocaleSwitch'
import { Logo } from '@shared/components/Logo'
import type { PropsWithChildren } from 'react'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default function AuthLayout({ children }: PropsWithChildren) {
  return (
    <UserContextProvider initialUser={null}>
      <div className="flex min-h-screen w-full px-4 pb-8 sm:p-8 !pt-0">
        <div className="flex w-full flex-col items-center justify-between gap-8">
          <div className="container">
            {/* <MarqueeAd theme="newyear" /> */}
            <NavBar />
            {/* <div className='flex items-center justify-between'>
              <Link href='/' className='block'>
                <Logo />
              </Link>

              <div className='flex items-center justify-end gap-2'>
                <LocaleSwitch />
              </div>
            </div> */}
          </div>

          <div className="w-full max-w-xl">{children}</div>

          <Footer />
        </div>
      </div>
    </UserContextProvider>
  )
}
