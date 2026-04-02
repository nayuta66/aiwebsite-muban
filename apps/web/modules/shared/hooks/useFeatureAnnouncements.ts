'use client'

import { useState, useEffect, useCallback } from 'react'
import { NewFeatureAnnouncementProps } from '../components/NewFeatureAnnouncement'

// Announcement configuration type
export interface AnnouncementConfig extends Omit<NewFeatureAnnouncementProps, 'onView' | 'onDismiss' | 'onAction' | 'onLike'> {
  // Global behavior settings
  showDelay?: number        // Delay before showing (ms)
  showOnRoute?: string[]    // Only show on specific routes
  hideOnRoute?: string[]    // Don't show on specific routes
  userSegment?: 'all' | 'new' | 'existing' | 'premium'  // Target user segment
  minSessionCount?: number  // Minimum sessions before showing
  
  // Advanced timing
  cooldownPeriod?: number   // Hours between repeated shows (if showOnce is false)
  startDate?: Date         // When to start showing
  endDate?: Date           // When to stop showing
  
  // Analytics
  trackViews?: boolean     // Track view events
  trackInteractions?: boolean // Track button clicks
}

// Storage manager for announcements
class AnnouncementStorage {
  private static prefix = 'feature_announcement_'

  static getKey(id: string, suffix: string): string {
    return `${this.prefix}${id}_${suffix}`
  }

  static setDismissed(id: string): void {
    if (typeof window === 'undefined') return
    localStorage.setItem(this.getKey(id, 'dismissed'), 'true')
  }

  static isDismissed(id: string): boolean {
    if (typeof window === 'undefined') return false
    return localStorage.getItem(this.getKey(id, 'dismissed')) === 'true'
  }

  static setLastShown(id: string): void {
    if (typeof window === 'undefined') return
    localStorage.setItem(this.getKey(id, 'lastShown'), Date.now().toString())
  }

  static getLastShown(id: string): number | null {
    if (typeof window === 'undefined') return null
    const stored = localStorage.getItem(this.getKey(id, 'lastShown'))
    return stored ? parseInt(stored, 10) : null
  }

  static incrementViews(id: string): number {
    if (typeof window === 'undefined') return 0
    const key = this.getKey(id, 'views')
    const current = parseInt(localStorage.getItem(key) || '0', 10)
    const newCount = current + 1
    localStorage.setItem(key, newCount.toString())
    return newCount
  }

  static trackAction(id: string, actionId: string): void {
    if (typeof window === 'undefined') return
    const key = this.getKey(id, `action_${actionId}`)
    const current = parseInt(localStorage.getItem(key) || '0', 10)
    localStorage.setItem(key, (current + 1).toString())
  }
}

// Analytics helper
class AnnouncementAnalytics {
  static trackView(announcementId: string, config: AnnouncementConfig): void {
    if (!config.trackViews) return
    
    // You can integrate with your analytics service here
    console.log('[Announcement Analytics] View:', announcementId)
    
    // Example: Send to analytics service
    // analytics.track('feature_announcement_viewed', {
    //   announcement_id: announcementId,
    //   version: config.version,
    //   theme: config.theme,
    //   priority: config.priority
    // })
  }

  static trackDismiss(announcementId: string, config: AnnouncementConfig): void {
    console.log('[Announcement Analytics] Dismiss:', announcementId)
    
    // analytics.track('feature_announcement_dismissed', {
    //   announcement_id: announcementId,
    //   version: config.version
    // })
  }

  static trackAction(announcementId: string, actionId: string, config: AnnouncementConfig): void {
    if (!config.trackInteractions) return
    
    console.log('[Announcement Analytics] Action:', announcementId, actionId)
    
    // analytics.track('feature_announcement_action', {
    //   announcement_id: announcementId,
    //   action_id: actionId,
    //   version: config.version
    // })
  }

  static trackLike(announcementId: string, config: AnnouncementConfig): void {
    console.log('[Announcement Analytics] Like:', announcementId)
    
    // analytics.track('feature_announcement_liked', {
    //   announcement_id: announcementId,
    //   version: config.version
    // })
  }
}

// Main hook for managing feature announcements
export function useFeatureAnnouncements() {
  const [activeAnnouncements, setActiveAnnouncements] = useState<AnnouncementConfig[]>([])
  const [isLoading, setIsLoading] = useState(false)

  // Get current route (you might want to use Next.js router here)
  const getCurrentRoute = (): string => {
    if (typeof window === 'undefined') return ''
    return window.location.pathname
  }

  // Check if user matches segment
  const matchesUserSegment = (segment: string): boolean => {
    // Implement your user segmentation logic here
    // This is a placeholder implementation
    switch (segment) {
      case 'all':
        return true
      case 'new':
        // Check if user is new (e.g., registered within last 7 days)
        return false // Placeholder
      case 'existing':
        // Check if user is existing
        return true // Placeholder
      case 'premium':
        // Check if user has premium subscription
        return false // Placeholder
      default:
        return true
    }
  }

  // Check if announcement should be shown
  const shouldShowAnnouncement = useCallback((config: AnnouncementConfig): boolean => {
    const currentRoute = getCurrentRoute()
    
    // Check expiration
    if (config.expiresAt && new Date() > config.expiresAt) {
      return false
    }
    
    // Check start/end dates
    if (config.startDate && new Date() < config.startDate) {
      return false
    }
    if (config.endDate && new Date() > config.endDate) {
      return false
    }
    
    // Check route restrictions
    if (config.showOnRoute && !config.showOnRoute.includes(currentRoute)) {
      return false
    }
    if (config.hideOnRoute && config.hideOnRoute.includes(currentRoute)) {
      return false
    }
    
    // Check user segment
    if (config.userSegment && !matchesUserSegment(config.userSegment)) {
      return false
    }
    
    // Check if already dismissed
    if (config.showOnce && AnnouncementStorage.isDismissed(config.id)) {
      return false
    }
    
    // Check cooldown period
    if (config.cooldownPeriod && !config.showOnce) {
      const lastShown = AnnouncementStorage.getLastShown(config.id)
      if (lastShown) {
        const hoursPassed = (Date.now() - lastShown) / (1000 * 60 * 60)
        if (hoursPassed < config.cooldownPeriod) {
          return false
        }
      }
    }
    
    return true
  }, [])

  // Register announcements
  const registerAnnouncements = useCallback((announcements: AnnouncementConfig[]) => {
    const validAnnouncements = announcements.filter(shouldShowAnnouncement)
    
    // Sort by priority (high -> normal -> low)
    const sortedAnnouncements = validAnnouncements.sort((a, b) => {
      const priorityOrder = { high: 3, normal: 2, low: 1 }
      return priorityOrder[b.priority || 'normal'] - priorityOrder[a.priority || 'normal']
    })
    
    setActiveAnnouncements(sortedAnnouncements)
  }, [shouldShowAnnouncement])

  // Show announcement with delay
  const showAnnouncement = useCallback(async (config: AnnouncementConfig): Promise<boolean> => {
    if (!shouldShowAnnouncement(config)) {
      return false
    }

    // Apply show delay
    if (config.showDelay) {
      await new Promise(resolve => setTimeout(resolve, config.showDelay))
    }

    // Mark as shown
    AnnouncementStorage.setLastShown(config.id)
    AnnouncementStorage.incrementViews(config.id)

    // Track view
    AnnouncementAnalytics.trackView(config.id, config)

    return true
  }, [shouldShowAnnouncement])

  // Handle view event
  const handleView = useCallback((config: AnnouncementConfig) => {
    AnnouncementAnalytics.trackView(config.id, config)
  }, [])

  // Handle dismiss event  
  const handleDismiss = useCallback((config: AnnouncementConfig) => {
    AnnouncementStorage.setDismissed(config.id)
    AnnouncementAnalytics.trackDismiss(config.id, config)
    
    // Remove from active announcements
    setActiveAnnouncements(prev => prev.filter(a => a.id !== config.id))
  }, [])

  // Handle action event
  const handleAction = useCallback((config: AnnouncementConfig, actionId: string) => {
    AnnouncementStorage.trackAction(config.id, actionId)
    AnnouncementAnalytics.trackAction(config.id, actionId, config)
  }, [])

  // Handle like event
  const handleLike = useCallback((config: AnnouncementConfig) => {
    AnnouncementAnalytics.trackLike(config.id, config)
  }, [])

  // Convert config to component props
  const createAnnouncementProps = useCallback((config: AnnouncementConfig): NewFeatureAnnouncementProps => ({
    ...config,
    onView: () => handleView(config),
    onDismiss: () => handleDismiss(config),
    onAction: (actionId: string) => handleAction(config, actionId),
    onLike: () => handleLike(config)
  }), [handleView, handleDismiss, handleAction, handleLike])

  return {
    // State
    activeAnnouncements,
    isLoading,
    
    // Actions
    registerAnnouncements,
    showAnnouncement,
    createAnnouncementProps,
    
    // Utilities
    shouldShowAnnouncement,
    dismissAnnouncement: (id: string) => {
      const config = activeAnnouncements.find(a => a.id === id)
      if (config) handleDismiss(config)
    }
  }
}