'use client'

import { useState, useEffect } from 'react'
import { X, Sparkles, Play, Zap, Music, Mic, Star, Rocket } from 'lucide-react'
import { useTranslations } from 'next-intl'
interface FeatureAnnouncementProps {
  id: string
  title: string
  description: string
  buttonText?: string
  buttonLink?: string
  imageUrl?: string
  show?: boolean // 外部控制是否显示
  autoShow?: boolean // 是否自动显示（默认true）
  theme?: 'purple' | 'blue' | 'green' | 'orange' | 'pink' // 主题色
  icon?: 'sparkles' | 'music' | 'mic' | 'zap' | 'rocket' | 'star' // 图标
  onClose?: () => void
}

export default function FeatureAnnouncement({
  id,
  title,
  description,
  buttonText = 'Try Now',
  buttonLink,
  imageUrl,
  show,
  autoShow = true,
  theme = 'purple',
  icon = 'sparkles',
  onClose,
}: FeatureAnnouncementProps) {
  const t = useTranslations()
  const [isVisible, setIsVisible] = useState(false)

  // Check if already dismissed and should auto show
  useEffect(() => {
    if (show !== undefined) {
      // 外部完全控制
      setIsVisible(show)
    } else if (autoShow) {
      // 自动显示逻辑
      const dismissed = localStorage.getItem(`announcement_${id}_dismissed`)
      if (!dismissed) {
        setIsVisible(true)
      }
    }
  }, [id, show, autoShow])

  const handleDismiss = () => {
    setIsVisible(false)
    localStorage.setItem(`announcement_${id}_dismissed`, 'true')
    onClose?.()
  }

  // 检查是否已被永久关闭
  const isPermanentlyDismissed = () => {
    return localStorage.getItem(`announcement_${id}_dismissed`) === 'true'
  }

  const handleButtonClick = () => {
    if (buttonLink) {
      window.open(buttonLink, '_blank')
    }
    handleDismiss()
  }

  // 如果已被永久关闭，不显示
  if (isPermanentlyDismissed() || !isVisible) return null

  // 主题配置
  const themes = {
    purple: {
      gradient: 'from-purple-500 to-pink-500',
      border: 'border-purple-500/30',
      button: 'from-purple-500 to-pink-500',
      glow: 'shadow-purple-500/20',
    },
    blue: {
      gradient: 'from-blue-500 to-cyan-500',
      border: 'border-blue-500/30',
      button: 'from-blue-500 to-cyan-500',
      glow: 'shadow-blue-500/20',
    },
    green: {
      gradient: 'from-green-500 to-emerald-500',
      border: 'border-green-500/30',
      button: 'from-green-500 to-emerald-500',
      glow: 'shadow-green-500/20',
    },
    orange: {
      gradient: 'from-orange-500 to-yellow-500',
      border: 'border-orange-500/30',
      button: 'from-orange-500 to-yellow-500',
      glow: 'shadow-orange-500/20',
    },
    pink: {
      gradient: 'from-pink-500 to-rose-500',
      border: 'border-pink-500/30',
      button: 'from-pink-500 to-rose-500',
      glow: 'shadow-pink-500/20',
    },
  }

  // 图标配置
  const icons = {
    sparkles: Sparkles,
    music: Music,
    mic: Mic,
    zap: Zap,
    rocket: Rocket,
    star: Star,
  }

  const currentTheme = themes[theme]
  const IconComponent = icons[icon]

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center animate-in fade-in-0 duration-300">
      <div
        className={`
        bg-[#1A1B1E] border ${currentTheme.border} rounded-2xl p-6 max-w-md w-11/12 mx-4 relative
        shadow-2xl ${currentTheme.glow} animate-in zoom-in-95 duration-500
        backdrop-blur-sm bg-gradient-to-br from-gray-900/90 to-black/90
      `}
      >
        {/* NEW 标签 */}
        <div
          className={`
          absolute -top-2 -left-2 bg-gradient-to-r ${currentTheme.gradient} 
          text-white px-3 py-1 rounded-full text-xs font-bold
          animate-bounce shadow-lg
        `}
        >
          {t('newLabel1014')}
        </div>

        {/* Close button */}
        <button
          onClick={handleDismiss}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors z-10"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Content */}
        <div className="text-center space-y-4">
          {/* Icon with animation */}
          <div
            className={`
            h-20 w-20 bg-gradient-to-r ${currentTheme.gradient} rounded-full mx-auto 
            flex items-center justify-center shadow-lg ${currentTheme.glow}
            animate-pulse
          `}
          >
            <IconComponent className="h-10 w-10 text-white animate-in zoom-in-75 duration-700" />
          </div>

          {/* Image with overlay effect */}
          {imageUrl && (
            <div className="relative rounded-xl overflow-hidden group">
              <img
                src={imageUrl}
                alt="Feature preview"
                className="w-full h-40 object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div
                className={`
                absolute inset-0 bg-gradient-to-t from-black/50 to-transparent
                opacity-0 group-hover:opacity-100 transition-opacity duration-300
              `}
              />
              <div className="absolute top-2 right-2">
                <Play className="h-6 w-6 text-white opacity-70" />
              </div>
            </div>
          )}

          {/* Title with gradient text */}
          <h3
            className={`
            text-2xl font-bold bg-gradient-to-r ${currentTheme.gradient} 
            bg-clip-text text-transparent animate-in slide-in-from-bottom-4 duration-700
          `}
          >
            {title}
          </h3>

          {/* Description with typewriter effect */}
          <p className="text-gray-300 leading-relaxed animate-in slide-in-from-bottom-6 duration-1000">
            {description}
          </p>

          {/* Actions with enhanced styling */}
          <div className="space-y-3 pt-4 animate-in slide-in-from-bottom-8 duration-1200">
            <button
              onClick={handleButtonClick}
              className={`
                w-full bg-gradient-to-r ${currentTheme.button} text-white px-6 py-3 rounded-xl 
                font-semibold hover:scale-105 active:scale-95 transition-all duration-200
                shadow-lg hover:shadow-xl ${currentTheme.glow}
                relative overflow-hidden group
              `}
            >
              <span className="relative z-10 flex items-center justify-center space-x-2">
                <span>{buttonText}</span>
                <Rocket className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
              <div className="absolute inset-0 bg-white/20 transform -skew-x-12 translate-x-full group-hover:translate-x-0 transition-transform duration-700" />
            </button>

            <button
              onClick={handleDismiss}
              className="text-sm text-gray-400 hover:text-gray-300 transition-colors duration-200 hover:underline"
            >
              {t('dontShowAgain1014')}
            </button>
          </div>
        </div>

        {/* 装饰性粒子效果 */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden rounded-2xl pointer-events-none">
          <div
            className={`
            absolute top-4 left-4 w-2 h-2 bg-gradient-to-r ${currentTheme.gradient} 
            rounded-full animate-ping
          `}
          />
          <div
            className={`
            absolute bottom-8 right-8 w-1 h-1 bg-gradient-to-r ${currentTheme.gradient} 
            rounded-full animate-pulse
          `}
          />
          <div
            className={`
            absolute top-1/2 left-2 w-1.5 h-1.5 bg-gradient-to-r ${currentTheme.gradient} 
            rounded-full animate-bounce
          `}
            style={{ animationDelay: '0.5s' }}
          />
        </div>
      </div>
    </div>
  )
}
