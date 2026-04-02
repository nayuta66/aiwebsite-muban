'use client'
//
import { zodResolver } from '@hookform/resolvers/zod'
import TurnstileWidget from '@shared/components/TurnstileWidget'
import { useRouter } from '@shared/hooks/router'
import { Button } from '@ui/components/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@ui/components/form'
import { Input } from '@ui/components/input'
import { useToast } from '@ui/hooks/use-toast'
import { ArrowLeft, Sparkles, Zap } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useUser } from '../hooks/use-user'
import { SocialSigninButton, oAuthProviders } from './SocialSigninButton'

export function LoginForm({
  needBackground = true,
  style,
  disableAutoRedirect = false,
  onBeforeOAuthRedirect,
}: {
  needBackground?: boolean
  style?: React.CSSProperties
  disableAutoRedirect?: boolean
  onBeforeOAuthRedirect?: () => void
}) {
  const t = useTranslations()
  const { toast } = useToast()

  type FormValues = z.infer<typeof formSchema>
  const formSchema = z.object({
    email: z.string().email({ message: t('auth.login.invalidEmail') }),
    verificationCode: z
      .string()
      .min(1, { message: t('auth.login.emptyVerificationCode') }),
  })
  const router = useRouter()
  const { user, loaded } = useUser()
  const [showEmailForm, setShowEmailForm] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState<string>('')
  const searchParams = useSearchParams()

  const [showTurnstile, setShowTurnstile] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isSigning, setIsSigning] = useState(false)
  const [formEmail, setFormEmail] = useState('')

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    mode: 'onChange',
  })

  const invitationCode = searchParams.get('invitationCode')
  const redirectTo = invitationCode
    ? `/team/invitation?code=${invitationCode}`
    : searchParams.get('redirectTo') ?? '/app'
  const email = searchParams.get('email')

  useEffect(() => {
    if (email) {
      form.setValue('email', email)
    }
  }, [email])

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000)
    }
    return () => {
      if (timer) clearTimeout(timer)
    }
  }, [countdown])

  const handleBotVerify = async (token: string) => {
    try {
      const response = await fetch('/api/auth/bot-verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...form.getValues(),
          turnstileToken: token,
        }),
      })

      const data = await response.json()
      if (data.code === 0) {
        console.log('Verification successful:', data)
        handleSendEmail()
      }
    } catch (error) {
      console.error('submission error:', error)
    }
  }

  const handleSendEmail = async () => {
    try {
      setIsSending(true)

      const response = await fetch('/api/auth/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: formEmail,
          subject: `sass-ai-template - ${t('auth.login.securityCode')}`,
        }),
      })

      const data = await response.json()

      if (data.code === 0) {
        toast({
          variant: 'success',
          title: t('auth.login.sendSuccess'),
        })
        if (process.env.NODE_ENV === 'development' && data.verificationCode) {
          console.log('开发环境验证码:', data.verificationCode)
        }

        setCountdown(60)
        setShowTurnstile(false)
      } else {
        toast({
          title: t('auth.login.sendFailed'),
          variant: 'error',
        })
      }
    } catch (error) {
      console.error('发送邮件失败:', error)
      toast({
        title: t('auth.login.sendFailed'),
        variant: 'error',
      })
    } finally {
      setIsSending(false)
    }
  }

  useEffect(() => {
    if (turnstileToken) {
      setTimeout(() => {
        setIsVerifying(false)
        toggleEmailForm()
      }, 2000)
      handleBotVerify(turnstileToken)
    }
  }, [turnstileToken])

  const handleRedirect = () => {
    router.replace(redirectTo)
  }

  useEffect(() => {
    if (!disableAutoRedirect && user && loaded) {
      handleRedirect()
    }
  }, [disableAutoRedirect, user, loaded])

  const onSubmit = async (e: Event) => {
    e.preventDefault()
    const values = form.getValues()
    console.log('表单值:', values)
    if (!values.verificationCode) {
      form.setError('verificationCode', {
        type: 'custom',
        message: t('auth.login.emptyVerificationCode'),
      })
      return
    }
    setIsSigning(true)
    const res = await fetch('/api/auth/verify-code', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: formEmail,
        code: values.verificationCode,
      }),
    })
    const data = await res.json()
    setIsSigning(false)
    if (data.code === 1) {
      toast({
        title: t('auth.login.wrongSecurityCode'),
        variant: 'error',
      })
      return
    }
    if (data.code === 2) {
      toast({
        title: t('auth.login.expiredSecurityCode'),
        variant: 'error',
      })
      return
    }
    if (data.code === 0) {
      handleSignIn(values.email)
    }
  }

  const handleSignIn = async (email: string) => {
    try {
      setIsSigning(true)
      const response = await fetch('/api/auth/sign-in', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formEmail,
        }),
      })
      const res = await response.json()
      if (res.code === 0) {
        toast({
          title: t('auth.login.successfulLogin'),
          variant: 'success',
        })
        location.reload()
      }
    } catch (error) {
      console.error('登录失败:', error)
    } finally {
      setIsSigning(false)
    }
  }

  const toggleEmailForm = () => {
    setShowEmailForm(!showEmailForm)
    form.reset()
    setShowTurnstile(false)
  }

  const handleEmail = () => {
    const email = form.getValues('email')
    if (!email) {
      form.setError('email', {
        type: 'custom',
        message: t('auth.login.emailRequired'),
      })
      return
    }
    setFormEmail(email)
    form.trigger('email').then((isValid) => {
      if (isValid) {
        setIsVerifying(true)
        setShowTurnstile(true)
      }
    })
  }

  return (
    <div
      className="relative w-full"
      style={{
        background: needBackground
          ? 'linear-gradient(145deg, #0A1424 0%, #122743 48%, #0A1424 100%)'
          : 'transparent',
        ...style,
      }}
    >
      {needBackground && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
          <div
            className="-left-24 absolute top-10 h-64 w-64 rounded-full opacity-30 blur-3xl"
            style={{
              background: 'radial-gradient(circle, #22D3EE 0%, #0EA5E9 75%)',
            }}
          />
          <div
            className="-right-20 absolute bottom-0 h-64 w-64 rounded-full opacity-25 blur-3xl"
            style={{
              background: 'radial-gradient(circle, #F59E0B 0%, #F97316 75%)',
            }}
          />
        </div>
      )}

      <div className="relative w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0B1524]/95 shadow-[0_24px_56px_-30px_rgba(2,6,23,0.95)]">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[linear-gradient(160deg,rgba(255,255,255,0.06),rgba(255,255,255,0)_50%)]" />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
        </div>

        <div
          className="relative p-4 sm:p-6"
          style={{
            background:
              'linear-gradient(180deg, rgba(11, 21, 36, 0.92), rgba(8, 16, 29, 0.95))',
            backdropFilter: 'blur(20px)',
          }}
        >
          {showEmailForm ? (
            // 验证码输入界面
            <div className="space-y-4 sm:space-y-5">
              <button
                type="button"
                onClick={toggleEmailForm}
                className="flex items-center gap-2 text-cyan-100/70 transition-colors hover:text-cyan-100"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="text-sm">{t('useAnotherEmail')}</span>
              </button>

              <div>
                <h2 className="mb-1 font-semibold text-lg text-white sm:mb-2 sm:text-xl">
                  {t('enterReceivedVerificationCode')}
                </h2>
                <p className="break-all text-cyan-100/65 text-xs sm:text-sm">
                  {formEmail}
                </p>
              </div>

              <Form {...form}>
                <form className="space-y-3 sm:space-y-4">
                  <FormField
                    control={form.control}
                    name="verificationCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            placeholder={t('auth.login.enterVerificationCode')}
                            disabled={isSending}
                            autoComplete="off"
                            className="h-11 rounded-xl border-white/10 bg-[#050D1A] text-white placeholder:text-cyan-100/35 focus:border-cyan-400 focus-visible:ring-cyan-400/30 sm:h-12"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage className="text-red-400" />
                      </FormItem>
                    )}
                  />

                  <p className="text-cyan-100/45 text-xs sm:text-sm">
                    {t('noCodeMsg0917')}
                  </p>

                  <button
                    type="button"
                    disabled={countdown > 0 || isVerifying || isSending}
                    onClick={handleSendEmail}
                    className="w-full text-center text-cyan-300 text-sm transition-colors hover:text-cyan-200 disabled:text-cyan-100/35"
                  >
                    {countdown > 0
                      ? `${t('resendVerifyCode')} (${countdown}s)`
                      : t('resendVerifyCode')}
                  </button>

                  <Button
                    type="button"
                    className="h-11 w-full rounded-xl font-semibold text-sm transition-all duration-300 hover:brightness-95 sm:h-12 sm:text-base"
                    style={{
                      background: 'linear-gradient(135deg, #FDE68A, #FCD34D)',
                      color: '#0E151F',
                    }}
                    loading={isSigning}
                    onClick={onSubmit}
                  >
                    {t('auth.verifyOtp.submit')}
                  </Button>
                </form>
              </Form>
            </div>
          ) : (
            // 主登录界面
            <div className="space-y-4 sm:space-y-5">
              <div className="text-center">
                <h2 className="mb-1 font-bold text-white text-xl sm:mb-2 sm:text-2xl">
                  {t('auth.login.title')}
                </h2>
                <p className="text-cyan-100/65 text-sm">
                  {t('auth.login.subtitle')}
                </p>
              </div>

              {/* 特性列表 */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="flex items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/10 p-2.5 sm:gap-3 sm:p-3">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9"
                    style={{
                      background: 'linear-gradient(135deg, #06B6D4, #0284C7)',
                    }}
                  >
                    <Sparkles className="h-4 w-4 text-white sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-white">
                      {t('moreFreeCredits')}
                    </p>
                    <p className="text-white/50 text-xs">
                      {t('free8CreditsDailyAfterSignIn')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-amber-300/20 bg-amber-300/10 p-2.5 sm:gap-3 sm:p-3">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-9 sm:w-9"
                    style={{
                      background: 'linear-gradient(135deg, #F59E0B, #F97316)',
                    }}
                  >
                    <Zap className="h-4 w-4 text-white sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-white">
                      {t('downloadMusic')}
                    </p>
                    <p className="text-white/50 text-xs">
                      {t('saveAndDownload')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Google 登录按钮 */}
              <div className="space-y-2 sm:space-y-3">
                {Object.keys(oAuthProviders).map((providerId) => (
                  <SocialSigninButton
                    key={providerId}
                    provider={providerId}
                    className="h-11 rounded-xl text-sm sm:text-base"
                    onClick={onBeforeOAuthRedirect}
                  />
                ))}
              </div>

              {/* 分隔线 */}
              <div className="relative flex items-center">
                <div className="flex-grow border-white/10 border-t" />
                <span className="mx-3 shrink-0 text-cyan-100/45 text-xs sm:mx-4 sm:text-sm">
                  {t('or_sign_up_with_email')}
                </span>
                <div className="flex-grow border-white/10 border-t" />
              </div>

              {/* 邮箱登录 */}
              <div className="space-y-2 sm:space-y-3">
                <div>
                  <Input
                    placeholder={t('email_address')}
                    className={`h-11 w-full rounded-xl border-white/10 bg-[#050D1A] text-white placeholder:text-cyan-100/35 focus:border-cyan-400 focus-visible:ring-cyan-400/30 sm:h-12 ${
                      form.formState.errors.email?.message
                        ? 'border-red-500'
                        : ''
                    }`}
                    {...form.register('email', {
                      required: t('auth.login.emailRequired'),
                      validate: (value) =>
                        z
                          .string()
                          .email({ message: t('auth.login.invalidEmail') })
                          .safeParse(value).success ||
                        t('auth.login.invalidEmail'),
                    })}
                  />
                  {form.formState.errors.email?.message && (
                    <span className="mt-1 block text-red-400 text-xs">
                      {form.formState.errors.email?.message}
                    </span>
                  )}
                  {showTurnstile && (
                    <div className="mt-2 sm:mt-3">
                      <TurnstileWidget
                        onVerify={setTurnstileToken}
                        theme="dark"
                      />
                    </div>
                  )}
                </div>

                <Button
                  type="button"
                  className="h-11 w-full rounded-xl border border-cyan-300/45 bg-transparent font-semibold text-sm text-white transition-all duration-300 hover:bg-cyan-300/10 sm:h-12 sm:text-base"
                  loading={isVerifying}
                  onClick={handleEmail}
                >
                  {t('sign_up')}
                </Button>

                <p className="text-center text-cyan-100/45 text-xs">
                  {t('auth.login.autoRegister')}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
