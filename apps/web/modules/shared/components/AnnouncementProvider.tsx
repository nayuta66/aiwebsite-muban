'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { AnnouncementConfig, useFeatureAnnouncements } from '../hooks/useFeatureAnnouncements'
import NewFeatureAnnouncement from './NewFeatureAnnouncement'

// Context type
interface AnnouncementContextType {
  registerAnnouncement: (config: AnnouncementConfig) => void
  registerMultipleAnnouncements: (configs: AnnouncementConfig[]) => void
  showAnnouncement: (id: string) => void
  dismissAnnouncement: (id: string) => void
  isAnnouncementActive: (id: string) => boolean
}

// Create context
const AnnouncementContext = createContext<AnnouncementContextType | null>(null)

// Provider props
interface AnnouncementProviderProps {
  children: ReactNode
  // Global configuration
  defaultDelay?: number
  maxConcurrentAnnouncements?: number
  queueingEnabled?: boolean
  debugMode?: boolean
}

// Provider component
export function AnnouncementProvider({
  children,
  defaultDelay = 1000,
  maxConcurrentAnnouncements = 1,
  queueingEnabled = true,
  debugMode = false
}: AnnouncementProviderProps) {
  const {
    activeAnnouncements,
    registerAnnouncements,
    createAnnouncementProps,
    dismissAnnouncement: dismissFromHook
  } = useFeatureAnnouncements()

  const [registeredAnnouncements, setRegisteredAnnouncements] = useState<AnnouncementConfig[]>([])
  const [visibleAnnouncements, setVisibleAnnouncements] = useState<AnnouncementConfig[]>([])
  const [announcementQueue, setAnnouncementQueue] = useState<AnnouncementConfig[]>([])
  const pathname = usePathname()

  // Debug logging
  const log = (...args: any[]) => {
    if (debugMode) {
      console.log('[AnnouncementProvider]', ...args)
    }
  }

  // Register single announcement
  const registerAnnouncement = (config: AnnouncementConfig) => {
    log('Registering announcement:', config.id)
    
    // Add default delay if not specified
    const configWithDefaults = {
      ...config,
      showDelay: config.showDelay ?? defaultDelay
    }
    
    setRegisteredAnnouncements(prev => {
      const filtered = prev.filter(a => a.id !== config.id)
      return [...filtered, configWithDefaults]
    })
  }

  // Register multiple announcements
  const registerMultipleAnnouncements = (configs: AnnouncementConfig[]) => {
    log('Registering multiple announcements:', configs.map(c => c.id))
    
    const configsWithDefaults = configs.map(config => ({
      ...config,
      showDelay: config.showDelay ?? defaultDelay
    }))
    
    setRegisteredAnnouncements(prev => {
      const existing = prev.filter(a => !configs.some(c => c.id === a.id))
      return [...existing, ...configsWithDefaults]
    })
  }

  // Show specific announcement
  const showAnnouncement = (id: string) => {
    const config = registeredAnnouncements.find(a => a.id === id)
    if (!config) {
      log('Announcement not found:', id)
      return
    }
    
    log('Manually showing announcement:', id)
    setVisibleAnnouncements(prev => {
      if (prev.some(a => a.id === id)) return prev
      return [...prev, config]
    })
  }

  // Dismiss announcement
  const dismissAnnouncement = (id: string) => {
    log('Dismissing announcement:', id)
    dismissFromHook(id)
    setVisibleAnnouncements(prev => prev.filter(a => a.id !== id))
    
    // Show next in queue if queueing is enabled
    if (queueingEnabled && announcementQueue.length > 0) {
      const nextAnnouncement = announcementQueue[0]
      setAnnouncementQueue(prev => prev.slice(1))
      setTimeout(() => {
        setVisibleAnnouncements(prev => [...prev, nextAnnouncement])
      }, 500) // Brief delay between announcements
    }
  }

  // Check if announcement is active
  const isAnnouncementActive = (id: string): boolean => {
    return visibleAnnouncements.some(a => a.id === id)
  }

  // Process registered announcements when route changes
  useEffect(() => {
    log('Route changed, processing announcements for:', pathname)
    
    // Re-evaluate all announcements with the hook
    registerAnnouncements(registeredAnnouncements)
  }, [pathname, registeredAnnouncements, registerAnnouncements])

  // Manage visible announcements based on active announcements and limits
  useEffect(() => {
    if (activeAnnouncements.length === 0) return
    
    const currentlyVisible = visibleAnnouncements.length
    const availableSlots = maxConcurrentAnnouncements - currentlyVisible
    
    log('Managing visibility:', {
      active: activeAnnouncements.length,
      visible: currentlyVisible,
      availableSlots,
      queueLength: announcementQueue.length
    })
    
    if (availableSlots > 0) {
      // Show announcements that fit in available slots
      const toShow = activeAnnouncements
        .filter(a => !visibleAnnouncements.some(v => v.id === a.id))
        .slice(0, availableSlots)
      
      if (toShow.length > 0) {
        log('Showing announcements:', toShow.map(a => a.id))
        setVisibleAnnouncements(prev => [...prev, ...toShow])
      }
    } else if (queueingEnabled) {
      // Add remaining to queue
      const toQueue = activeAnnouncements.filter(a => 
        !visibleAnnouncements.some(v => v.id === a.id) &&
        !announcementQueue.some(q => q.id === a.id)
      )
      
      if (toQueue.length > 0) {
        log('Queueing announcements:', toQueue.map(a => a.id))
        setAnnouncementQueue(prev => [...prev, ...toQueue])
      }
    }
  }, [activeAnnouncements, visibleAnnouncements, maxConcurrentAnnouncements, queueingEnabled])

  // Context value
  const contextValue: AnnouncementContextType = {
    registerAnnouncement,
    registerMultipleAnnouncements,
    showAnnouncement,
    dismissAnnouncement,
    isAnnouncementActive
  }

  return (
    <AnnouncementContext.Provider value={contextValue}>
      {children}
      
      {/* Render visible announcements */}
      {visibleAnnouncements.map(config => {
        const props = createAnnouncementProps({
          ...config,
          onDismiss: () => dismissAnnouncement(config.id)
        })
        
        return (
          <NewFeatureAnnouncement
            key={config.id}
            {...props}
            autoShow={true}
          />
        )
      })}
      
      {/* Debug panel */}
      {debugMode && (
        <div className="fixed bottom-4 right-4 bg-black/80 text-white p-4 rounded-lg text-sm z-[60]">
          <div><strong>Debug Panel</strong></div>
          <div>Registered: {registeredAnnouncements.length}</div>
          <div>Active: {activeAnnouncements.length}</div>
          <div>Visible: {visibleAnnouncements.length}</div>
          <div>Queued: {announcementQueue.length}</div>
          <div>Route: {pathname}</div>
        </div>
      )}
    </AnnouncementContext.Provider>
  )
}

// Hook to use the context
export function useAnnouncements() {
  const context = useContext(AnnouncementContext)
  if (!context) {
    throw new Error('useAnnouncements must be used within an AnnouncementProvider')
  }
  return context
}