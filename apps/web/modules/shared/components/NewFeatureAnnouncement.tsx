'use client'

import React, { useState, useEffect } from 'react'
import { X, Sparkles, Heart, ExternalLink, Play, Pause } from 'lucide-react'
import { useTranslations, useLocale } from 'next-intl'

// Types
export interface AnnouncementAction {
  id: string
  label: string | Record<string, string>
  type: 'primary' | 'secondary' | 'link'
  href?: string
  onClick?: () => void
}

export interface NewFeatureAnnouncementProps {
  // Core content
  id: string
  version: string
  title: string | Record<string, string>
  description: string | Record<string, string>
  
  // Visual content
  mediaUrl?: string
  mediaType?: 'image' | 'video' | 'gif'
  icon?: React.ReactNode
  
  // Styling
  theme?: 'purple' | 'blue' | 'green' | 'gold'
  size?: 'small' | 'medium' | 'large'
  
  // Behavior
  autoShow?: boolean
  showOnce?: boolean
  priority?: 'low' | 'normal' | 'high'
  expiresAt?: Date
  
  // Interactions
  actions?: AnnouncementAction[]
  onView?: () => void
  onDismiss?: () => void
  onAction?: (actionId: string) => void
  onLike?: () => void
}

// Theme configurations
const themeConfig = {
  purple: {
    gradient: 'from-purple-500 to-pink-500',
    bg: 'bg-purple-900/20',
    border: 'border-purple-500/30',
    text: 'text-purple-400',
    button: 'bg-gradient-to-r from-purple-500 to-pink-500',
    shadow: 'shadow-purple-500/10'
  },
  blue: {
    gradient: 'from-blue-500 to-cyan-500',
    bg: 'bg-blue-900/20',
    border: 'border-blue-500/30',
    text: 'text-blue-400',
    button: 'bg-gradient-to-r from-blue-500 to-cyan-500',
    shadow: 'shadow-blue-500/10'
  },
  green: {
    gradient: 'from-green-500 to-emerald-500',
    bg: 'bg-green-900/20',
    border: 'border-green-500/30',
    text: 'text-green-400',
    button: 'bg-gradient-to-r from-green-500 to-emerald-500',
    shadow: 'shadow-green-500/10'
  },
  gold: {
    gradient: 'from-yellow-500 to-orange-500',
    bg: 'bg-yellow-900/20',
    border: 'border-yellow-500/30',
    text: 'text-yellow-400',
    button: 'bg-gradient-to-r from-yellow-500 to-orange-500',
    shadow: 'shadow-yellow-500/10'
  }
}

// Size configurations
const sizeConfig = {
  small: {
    container: 'max-w-sm',
    icon: 'h-12 w-12',
    iconInner: 'h-6 w-6',
    title: 'text-lg',
    description: 'text-sm'
  },
  medium: {
    container: 'max-w-md',
    icon: 'h-16 w-16',
    iconInner: 'h-8 w-8',
    title: 'text-xl',
    description: 'text-base'
  },
  large: {
    container: 'max-w-lg',
    icon: 'h-20 w-20',
    iconInner: 'h-10 w-10',
    title: 'text-2xl',
    description: 'text-lg'
  }
}

export default function NewFeatureAnnouncement({
  id,
  version,
  title,
  description,
  mediaUrl,
  mediaType = 'image',
  icon,
  theme = 'purple',
  size = 'medium',
  autoShow = false,
  showOnce = true,
  priority = 'normal',
  expiresAt,
  actions = [],
  onView,
  onDismiss,
  onAction,
  onLike
}: NewFeatureAnnouncementProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [isLiked, setIsLiked] = useState(false)
  const [isVideoPlaying, setIsVideoPlaying] = useState(false)
  const [hasBeenViewed, setHasBeenViewed] = useState(false)
  const locale = useLocale()

  // Get localized text
  const getLocalizedText = (text: string | Record<string, string>): string => {
    if (typeof text === 'string') return text
    return text[locale] || text['en'] || Object.values(text)[0] || ''
  }

  // Storage keys
  const getStorageKey = (suffix: string) => `feature_announcement_${id}_${suffix}`

  // Check if should show
  const shouldShow = (): boolean => {
    if (typeof window === 'undefined') return false
    
    // Check expiration
    if (expiresAt && new Date() > expiresAt) return false
    
    // Check if already dismissed
    if (showOnce) {
      const dismissed = localStorage.getItem(getStorageKey('dismissed'))
      if (dismissed) return false
    }
    
    return true
  }

  // Initialize visibility
  useEffect(() => {
    if (autoShow && shouldShow()) {
      setIsVisible(true)
      if (!hasBeenViewed) {
        setHasBeenViewed(true)
        onView?.()
      }
    }
  }, [autoShow])

  // Manual show function
  const show = () => {
    if (shouldShow()) {
      setIsVisible(true)
      if (!hasBeenViewed) {
        setHasBeenViewed(true)
        onView?.()
      }
    }
  }

  // Handle dismiss
  const handleDismiss = () => {
    setIsVisible(false)
    if (showOnce) {
      localStorage.setItem(getStorageKey('dismissed'), 'true')
    }
    onDismiss?.()
  }

  // Handle like
  const handleLike = () => {
    setIsLiked(!isLiked)
    onLike?.()
  }

  // Handle action
  const handleAction = (action: AnnouncementAction) => {
    if (action.onClick) {
      action.onClick()
    }
    if (action.href) {
      window.open(action.href, '_blank')
    }
    onAction?.(action.id)
  }

  // Handle video play/pause
  const handleVideoToggle = () => {
    const video = document.querySelector(`#video-${id}`) as HTMLVideoElement
    if (video) {
      if (video.paused) {
        video.play()
        setIsVideoPlaying(true)
      } else {
        video.pause()
        setIsVideoPlaying(false)
      }
    }
  }

  if (!isVisible) return null

  const currentTheme = themeConfig[theme]
  const currentSize = sizeConfig[size]

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center">
      <div
        className={`
          ${currentTheme.bg} ${currentTheme.border} ${currentTheme.shadow}
          ${currentSize.container}
          border rounded-2xl p-6 w-11/12 mx-4 relative
          transform transition-all duration-300 scale-100
          shadow-xl animate-in fade-in-0 zoom-in-95
        `}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={handleDismiss}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors z-10"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Priority indicator */}
        {priority === 'high' && (
          <div className="absolute top-4 left-4 z-10">
            <div className={`
              ${currentTheme.gradient}
              bg-gradient-to-r text-white px-2 py-1 rounded-full text-xs font-medium
              animate-pulse
            `}>
              New!
            </div>
          </div>
        )}

        {/* Content */}
        <div className="space-y-4">
          {/* Header with icon */}
          <div className="flex flex-col items-center text-center space-y-4">
            {/* Icon */}
            <div className={`
              ${currentTheme.gradient}
              ${currentSize.icon}
              bg-gradient-to-r rounded-full flex items-center justify-center
              animate-pulse
            `}>
              {icon || <Sparkles className={`${currentSize.iconInner} text-white`} />}
            </div>

            {/* Title */}
            <h3 className={`${currentSize.title} font-bold text-white`}>
              {getLocalizedText(title)}
            </h3>

            {/* Description */}
            <p className={`${currentSize.description} text-gray-300 leading-relaxed`}>
              {getLocalizedText(description)}
            </p>
          </div>

          {/* Media content */}
          {mediaUrl && (
            <div className="relative rounded-xl overflow-hidden">
              {mediaType === 'image' && (
                <img
                  src={mediaUrl}
                  alt="Feature preview"
                  className="w-full h-48 object-cover"
                />
              )}
              {mediaType === 'video' && (
                <div className="relative">
                  <video
                    id={`video-${id}`}
                    src={mediaUrl}
                    className="w-full h-48 object-cover"
                    onPlay={() => setIsVideoPlaying(true)}
                    onPause={() => setIsVideoPlaying(false)}
                    onEnded={() => setIsVideoPlaying(false)}
                  />
                  <button
                    onClick={handleVideoToggle}
                    className="absolute inset-0 flex items-center justify-center bg-black/30 hover:bg-black/20 transition-colors"
                  >
                    {isVideoPlaying ? (
                      <Pause className="h-12 w-12 text-white" />
                    ) : (
                      <Play className="h-12 w-12 text-white" />
                    )}
                  </button>
                </div>
              )}
              {mediaType === 'gif' && (
                <img
                  src={mediaUrl}
                  alt="Feature demo"
                  className="w-full h-48 object-cover"
                />
              )}
            </div>
          )}

          {/* Actions */}
          <div className="space-y-3">
            {actions.length > 0 && (
              <div className="flex flex-col space-y-2">
                {actions.map((action) => (
                  <button
                    key={action.id}
                    onClick={() => handleAction(action)}
                    className={`
                      px-6 py-3 rounded-xl font-medium transition-all flex items-center justify-center space-x-2
                      ${action.type === 'primary' 
                        ? `${currentTheme.button} text-white hover:opacity-90 shadow-lg`
                        : action.type === 'secondary'
                        ? `border ${currentTheme.border} ${currentTheme.text} hover:bg-gray-800/50`
                        : `${currentTheme.text} hover:underline`
                      }
                    `}
                  >
                    <span>{getLocalizedText(action.label)}</span>
                    {action.href && <ExternalLink className="h-4 w-4" />}
                  </button>
                ))}
              </div>
            )}

            {/* Like and dismiss actions */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-700/50">
              {onLike && (
                <button
                  onClick={handleLike}
                  className={`
                    flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors
                    ${isLiked 
                      ? `${currentTheme.text} bg-gray-800/50` 
                      : 'text-gray-400 hover:text-gray-300'
                    }
                  `}
                >
                  <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                  <span className="text-sm">
                    {isLiked ? 'Liked!' : 'Like this feature'}
                  </span>
                </button>
              )}

              <button
                onClick={handleDismiss}
                className="text-sm text-gray-400 hover:text-gray-300 transition-colors"
              >
                {showOnce ? "Don't show again" : 'Close'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Export the show function for imperative usage
export const createAnnouncementController = (props: NewFeatureAnnouncementProps) => {
  let component: any = null
  
  const show = () => {
    if (typeof window === 'undefined') return
    
    // Create container if it doesn't exist
    let container = document.getElementById('feature-announcement-root')
    if (!container) {
      container = document.createElement('div')
      container.id = 'feature-announcement-root'
      document.body.appendChild(container)
    }
    
    // Create and render component
    const React = require('react')
    const ReactDOM = require('react-dom/client')
    
    const root = ReactDOM.createRoot(container)
    component = React.createElement(NewFeatureAnnouncement, {
      ...props,
      autoShow: true
    })
    root.render(component)
  }
  
  return { show }
}