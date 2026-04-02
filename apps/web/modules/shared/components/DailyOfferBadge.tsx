'use client'
import { useState, useEffect, useCallback } from 'react'
import { Clock } from 'lucide-react'
import { useTranslations } from 'next-intl'

interface DailyOfferBadgeProps {
  credits?: number
  offerText?: string
  className?: string
  onExpire?: () => void
}

const STORAGE_KEYS = {
  LAST_SHOWN: 'dailyOffer_lastShown_v2',
  EXPIRED_TODAY: 'dailyOffer_expiredToday_v2',
  START_TIME: 'dailyOffer_startTime_v2',
}

const OFFER_DURATION_MINUTES = 15

export default function DailyOfferBadge({
  credits = 800,
  offerText = 'Earn an extra',
  className = '',
  onExpire,
}: DailyOfferBadgeProps) {
  const t = useTranslations()
  const [isVisible, setIsVisible] = useState(false)
  const [timeLeft, setTimeLeft] = useState('')
  const [mounted, setMounted] = useState(false)

  // 计算15分钟限时优惠的倒计时
  const calculateTimeLeft = useCallback(() => {
    const startTimeStr = localStorage.getItem(STORAGE_KEYS.START_TIME)
    if (!startTimeStr) return null

    const startTime = new Date(startTimeStr)
    const endTime = new Date(
      startTime.getTime() + OFFER_DURATION_MINUTES * 60 * 1000
    )
    const now = new Date()
    const diff = endTime.getTime() - now.getTime()

    if (diff <= 0) {
      return null
    }

    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    const seconds = Math.floor((diff % (1000 * 60)) / 1000)

    return `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }, [])

  // 检查是否应该显示优惠
  const shouldShowOffer = () => {
    if (typeof window === 'undefined') return false

    const today = new Date().toDateString()
    const lastShown = localStorage.getItem(STORAGE_KEYS.LAST_SHOWN)
    const expiredToday = localStorage.getItem(STORAGE_KEYS.EXPIRED_TODAY)

    // 如果今天已经过期，不显示
    if (expiredToday === today) {
      return false
    }

    // 如果是新的一天，清除过期标记并允许显示
    if (lastShown !== today) {
      localStorage.setItem(STORAGE_KEYS.LAST_SHOWN, today)
      localStorage.removeItem(STORAGE_KEYS.EXPIRED_TODAY) // 清除昨天的过期标记
      // 设置新的开始时间
      const now = new Date()
      localStorage.setItem(STORAGE_KEYS.START_TIME, now.toISOString())
      return true
    }

    // 如果是同一天，检查是否还有剩余时间
    const timeLeft = calculateTimeLeft()
    if (timeLeft && lastShown === today) {
      return true
    }

    return false
  }

  // 组件挂载后检查显示状态
  useEffect(() => {
    setMounted(true)
    if (shouldShowOffer()) {
      setIsVisible(true)
      // 立即设置初始倒计时
      const initialTime = calculateTimeLeft()
      if (initialTime) {
        setTimeLeft(initialTime)
      }
    }
  }, [])

  // 倒计时逻辑
  useEffect(() => {
    if (!mounted || !isVisible) return

    const updateCountdown = () => {
      const time = calculateTimeLeft()
      if (time) {
        setTimeLeft(time)
      } else {
        // 倒计时结束
        const today = new Date().toDateString()
        localStorage.setItem(STORAGE_KEYS.EXPIRED_TODAY, today)
        setIsVisible(false)
        onExpire?.()
      }
    }

    // 立即更新一次
    updateCountdown()

    // 每秒更新
    const interval = setInterval(updateCountdown, 1000)

    return () => clearInterval(interval)
  }, [mounted, isVisible, onExpire, calculateTimeLeft])

  // SSR 保护
  if (!mounted || !isVisible) {
    return null
  }

  return (
    <div className={`daily-offer-badge ${className}`}>
      <div className="flex py-1 items-center bg-gradient-to-br from-[#ffe08b] via-[#fff7d0] to-[#ffe08b] rounded-md px-1 shadow-lg min-w-fit">
        {/* 时钟图标和倒计时区域 */}
        <div className="flex flex-col items-center mr-2 flex-shrink-0 bg-black rounded px-1 py-0.5">
          <div className="flex items-center justify-center w-[12px] h-[12px] bg-black/10 rounded-full">
            <Clock className="w-3 h-3 text-[#ffe08b]" />
          </div>
          <div className="text-[#ffe08b] text-[12px] leading-none mt-0 w-9 text-center font-mono">
            {timeLeft ? timeLeft.split(':').slice(1, 3).join(':') : '00:00'}{' '}
            {/* 显示分钟:秒钟 */}
          </div>
        </div>

        {/* 内容区域 */}
        <div className="flex flex-col justify-center min-w-0">
          <div className="text-[#8b4513] text-[12px] font-medium italic whitespace-nowrap">
            {t('earnAnExtra1014')}
          </div>
          <div className="text-[#654321] text-[12px]  whitespace-nowrap">
            {credits} {t('credits1014')}
          </div>
        </div>
      </div>
    </div>
  )
}
