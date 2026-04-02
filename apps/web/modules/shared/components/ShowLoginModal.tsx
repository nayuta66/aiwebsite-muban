import { useTranslations } from 'next-intl'
import { X } from 'lucide-react'
import { usePathname } from '@i18n/routing'
import { LoginForm } from '@saas/auth/components/LoginForm'

interface Props {
  title: string
  desc: string
  needBottomArea?: boolean
  needBottomPay?: boolean
  onClose: () => void
}
export default function ShowLoginModal({
  title,
  desc,
  needBottomArea = false,
  needBottomPay = true,
  onClose,
}: Props) {
  const t = useTranslations()
  const pathname = usePathname()

  const handleJumpLogin = () => {
    localStorage.setItem('REDIRECT_PATH', pathname)
  }

  const setLoginReturnPathCookie = () => {
    try {
      const returnPath = `${window.location.pathname}${window.location.search}`
      const value = encodeURIComponent(returnPath)
      document.cookie = `loginReturnPath=${value}; Path=/; Max-Age=${
        60 * 5
      }; SameSite=Lax`
    } catch (error) {
      console.error('Failed to set loginReturnPath cookie:', error)
    }
  }

  const prepareLoginRedirect = () => {
    handleJumpLogin()
    setLoginReturnPathCookie()
  }

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="relative mx-3 w-[calc(100vw-1.5rem)] max-h-[90vh] transform overflow-auto rounded-2xl border border-white/10 bg-[#1A2332] p-4 shadow-[0px_24px_48px_-12px_rgba(0,0,0,0.5)] transition-all sm:mx-4 sm:w-[min(92vw,760px)] sm:p-6 lg:w-[min(88vw,920px)] lg:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 关闭按钮 */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 text-white/60 transition-colors hover:text-white sm:top-4 sm:right-4"
        >
          <X className="h-5 w-5" />
        </button>

        {/* 内容 */}
        <div className="space-y-4 text-center sm:space-y-6">
          <h3
            className="bg-clip-text font-bold text-transparent text-xl sm:text-2xl"
            style={{
              backgroundImage:
                'linear-gradient(90deg, #A855F7 0%, #6366F1 50%, #10B981 100%)',
            }}
          >
            {title}
          </h3>

          <p className="text-sm text-white/80 sm:text-base">{desc}</p>

          <div className="text-left">
            <LoginForm
              needBackground={false}
              disableAutoRedirect
              onBeforeOAuthRedirect={prepareLoginRedirect}
            />
          </div>

          {needBottomArea && (
            <div className="space-y-3 pt-4 border-t border-white/10">
              <h4 className="text-sm font-medium text-white/80">
                {t('freeTrail.memberBenefits')}
              </h4>
              <ul className="text-sm text-white/60 space-y-2">
                <li className="flex items-center gap-2">
                  <div
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: '#10B981' }}
                  />
                  {t('freeTrail.unlimitedGeneration')}
                </li>
                <li className="flex items-center gap-2">
                  <div
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: '#10B981' }}
                  />
                  {t('freeTrail.highQualityVoice')}
                </li>
                <li className="flex items-center gap-2">
                  <div
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: '#10B981' }}
                  />
                  {t('freeTrail.batchExport')}
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
