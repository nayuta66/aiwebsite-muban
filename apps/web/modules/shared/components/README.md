# New Feature Announcement System

A comprehensive, reusable system for displaying feature announcements across your Next.js application with multi-language support, analytics, and smart display logic.

## 📋 Table of Contents

1. [Quick Start](#quick-start)
2. [Components Overview](#components-overview)
3. [Usage Examples](#usage-examples)
4. [Configuration Options](#configuration-options)
5. [Advanced Features](#advanced-features)
6. [Integration Guide](#integration-guide)
7. [Best Practices](#best-practices)

## 🚀 Quick Start

### 1. Setup Provider

Wrap your app with the `AnnouncementProvider`:

```tsx
// app/layout.tsx or your root component
import { AnnouncementProvider } from '@/modules/shared/components/AnnouncementProvider'

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <AnnouncementProvider debugMode={process.env.NODE_ENV === 'development'}>
          {children}
        </AnnouncementProvider>
      </body>
    </html>
  )
}
```

### 2. Basic Usage

```tsx
import { useAnnouncements } from '@/modules/shared/components/AnnouncementProvider'

function MyComponent() {
  const { registerAnnouncement } = useAnnouncements()

  useEffect(() => {
    registerAnnouncement({
      id: 'voice-training-feature',
      version: '1.0.0',
      title: 'New Voice Training Feature!',
      description: 'Train custom voices with just 6 minutes of audio',
      theme: 'purple',
      autoShow: true,
      actions: [{
        id: 'try-now',
        label: 'Try Now',
        type: 'primary',
        href: '/ai-song-cover'
      }]
    })
  }, [])

  return <div>Your component content</div>
}
```

## 📦 Components Overview

### NewFeatureAnnouncement
The main announcement modal component with rich customization options.

### AnnouncementProvider
Global provider for managing announcement state and display logic.

### useFeatureAnnouncements
Core hook for announcement lifecycle management.

### useAnnouncements
Context hook for interacting with the announcement system.

## 🎯 Usage Examples

### Example 1: Simple Text Announcement

```tsx
const { registerAnnouncement } = useAnnouncements()

registerAnnouncement({
  id: 'simple-announcement',
  version: '1.0',
  title: 'Welcome to the new update!',
  description: 'We\'ve improved performance and added new features.',
  theme: 'blue',
  autoShow: true,
  showOnce: true
})
```

### Example 2: Rich Media Announcement

```tsx
registerAnnouncement({
  id: 'video-feature-demo',
  version: '2.0',
  title: {
    en: 'New AI Voice Training',
    zh: '新的AI声音训练功能',
    es: 'Nuevo Entrenamiento de Voz IA'
  },
  description: {
    en: 'Create custom voices in just 6 minutes',
    zh: '仅需6分钟即可创建自定义声音',
    es: 'Crea voces personalizadas en solo 6 minutos'
  },
  mediaUrl: '/videos/voice-training-demo.mp4',
  mediaType: 'video',
  theme: 'purple',
  size: 'large',
  priority: 'high',
  actions: [
    {
      id: 'start-training',
      label: { en: 'Start Training', zh: '开始训练', es: 'Comenzar Entrenamiento' },
      type: 'primary',
      href: '/ai-song-cover'
    },
    {
      id: 'learn-more',
      label: { en: 'Learn More', zh: '了解更多', es: 'Aprende Más' },
      type: 'secondary',
      href: '/docs/voice-training'
    }
  ],
  autoShow: true,
  showDelay: 2000,
  trackViews: true,
  trackInteractions: true
})
```

### Example 3: Route-Specific Announcement

```tsx
registerAnnouncement({
  id: 'music-generator-tips',
  version: '1.1',
  title: 'Pro Tips for Music Generation',
  description: 'Learn how to create better music with these advanced techniques.',
  theme: 'gold',
  showOnRoute: ['/ai-music-generator', '/ai-song-cover'],
  userSegment: 'existing',
  showOnce: false,
  cooldownPeriod: 24, // Show max once per day
  actions: [{
    id: 'view-tips',
    label: 'View Tips',
    type: 'primary'
  }]
})
```

### Example 4: Time-Based Announcement

```tsx
registerAnnouncement({
  id: 'holiday-special',
  version: '1.0',
  title: '🎉 Holiday Special Offer',
  description: 'Get 50% off premium features this week only!',
  theme: 'green',
  startDate: new Date('2024-12-20'),
  endDate: new Date('2024-12-27'),
  priority: 'high',
  userSegment: 'all',
  actions: [{
    id: 'claim-offer',
    label: 'Claim Offer',
    type: 'primary',
    href: '/pricing'
  }]
})
```

### Example 5: Multiple Announcements with Queueing

```tsx
const { registerMultipleAnnouncements } = useAnnouncements()

registerMultipleAnnouncements([
  {
    id: 'feature-1',
    version: '1.0',
    title: 'Feature Update 1',
    description: 'First exciting new feature',
    priority: 'high',
    theme: 'purple'
  },
  {
    id: 'feature-2', 
    version: '1.0',
    title: 'Feature Update 2',
    description: 'Second amazing feature',
    priority: 'normal',
    theme: 'blue'
  },
  {
    id: 'feature-3',
    version: '1.0', 
    title: 'Feature Update 3',
    description: 'Third incredible feature',
    priority: 'low',
    theme: 'green'
  }
])
```

## ⚙️ Configuration Options

### AnnouncementConfig Interface

```typescript
interface AnnouncementConfig {
  // Core content
  id: string                          // Unique identifier
  version: string                     // Version for caching
  title: string | Record<string, string>
  description: string | Record<string, string>
  
  // Visual content
  mediaUrl?: string                   // Image/video/GIF URL
  mediaType?: 'image' | 'video' | 'gif'
  icon?: React.ReactNode
  
  // Styling
  theme?: 'purple' | 'blue' | 'green' | 'gold'
  size?: 'small' | 'medium' | 'large'
  
  // Behavior
  autoShow?: boolean                 // Auto-show on registration
  showOnce?: boolean                // Show only once per user
  priority?: 'low' | 'normal' | 'high'
  expiresAt?: Date                  // Expiration date
  
  // Advanced timing
  showDelay?: number                // Delay before showing (ms)
  cooldownPeriod?: number           // Hours between shows
  startDate?: Date                  // Start showing from
  endDate?: Date                    // Stop showing after
  
  // Targeting
  showOnRoute?: string[]            // Show only on routes
  hideOnRoute?: string[]            // Don't show on routes  
  userSegment?: 'all' | 'new' | 'existing' | 'premium'
  minSessionCount?: number          // Min sessions before showing
  
  // Actions
  actions?: AnnouncementAction[]
  
  // Analytics
  trackViews?: boolean
  trackInteractions?: boolean
}
```

### Theme Options

- **purple**: Purple to pink gradient (default brand colors)
- **blue**: Blue to cyan gradient (information/updates)
- **green**: Green to emerald gradient (success/growth)
- **gold**: Yellow to orange gradient (special offers/premium)

### Size Options

- **small**: Compact modal (max-w-sm)
- **medium**: Standard modal (max-w-md) - default
- **large**: Expanded modal (max-w-lg)

## 🎛️ Advanced Features

### Custom Analytics Integration

```tsx
// In useFeatureAnnouncements.ts, modify AnnouncementAnalytics
class AnnouncementAnalytics {
  static trackView(announcementId: string, config: AnnouncementConfig): void {
    // Your analytics service
    gtag('event', 'feature_announcement_viewed', {
      announcement_id: announcementId,
      version: config.version,
      theme: config.theme
    })
    
    // Or PostHog, Mixpanel, etc.
    posthog.capture('feature_announcement_viewed', {
      announcement_id: announcementId,
      version: config.version
    })
  }
}
```

### User Segmentation

```tsx
// Customize user segment matching in useFeatureAnnouncements.ts
const matchesUserSegment = (segment: string): boolean => {
  const user = getCurrentUser() // Your user context
  
  switch (segment) {
    case 'new':
      return user?.createdAt > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    case 'premium':
      return user?.subscription?.status === 'active'
    case 'existing':
      return user?.createdAt <= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    default:
      return true
  }
}
```

### Custom Storage Backend

```tsx
// Replace localStorage with your preferred storage
class AnnouncementStorage {
  static async setDismissed(id: string): Promise<void> {
    // Use your API or database
    await fetch('/api/user-preferences', {
      method: 'POST',
      body: JSON.stringify({
        key: `announcement_${id}_dismissed`,
        value: true
      })
    })
  }
}
```

## 🔧 Integration Guide

### Step 1: Add to Layout

```tsx
// app/layout.tsx
import { AnnouncementProvider } from '@/modules/shared/components/AnnouncementProvider'

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <AnnouncementProvider
          maxConcurrentAnnouncements={1}
          queueingEnabled={true}
          defaultDelay={1500}
        >
          {children}
        </AnnouncementProvider>
      </body>
    </html>
  )
}
```

### Step 2: Create Announcement Configurations

```tsx
// lib/announcements.ts
import { AnnouncementConfig } from '@/modules/shared/hooks/useFeatureAnnouncements'

export const ANNOUNCEMENTS: AnnouncementConfig[] = [
  {
    id: 'voice-training-v2',
    version: '2.0.0',
    title: {
      en: 'Enhanced Voice Training',
      zh: '增强语音训练',
      es: 'Entrenamiento de Voz Mejorado'
    },
    description: {
      en: 'Now with better quality and faster processing',
      zh: '现在具有更好的质量和更快的处理速度',
      es: 'Ahora con mejor calidad y procesamiento más rápido'
    },
    theme: 'purple',
    priority: 'high',
    showOnRoute: ['/ai-song-cover'],
    trackViews: true,
    trackInteractions: true,
    actions: [
      {
        id: 'try-new-training',
        label: { en: 'Try New Training', zh: '尝试新训练', es: 'Probar Nuevo Entrenamiento' },
        type: 'primary'
      }
    ]
  }
]
```

### Step 3: Register in Components

```tsx
// In your page or component
import { useAnnouncements } from '@/modules/shared/components/AnnouncementProvider'
import { ANNOUNCEMENTS } from '@/lib/announcements'

function AIPageComponent() {
  const { registerMultipleAnnouncements } = useAnnouncements()

  useEffect(() => {
    // Register relevant announcements for this page
    const pageAnnouncements = ANNOUNCEMENTS.filter(a => 
      !a.showOnRoute || a.showOnRoute.includes(pathname)
    )
    registerMultipleAnnouncements(pageAnnouncements)
  }, [])

  return <div>Your page content</div>
}
```

## 💡 Best Practices

### 1. Content Guidelines
- Keep titles under 50 characters
- Descriptions should be 1-2 sentences max
- Use action-oriented button labels
- Include visual media when possible

### 2. Timing Strategy
- Use `showDelay` to avoid interrupting user flows
- Set appropriate `cooldownPeriod` for recurring announcements
- Consider `startDate`/`endDate` for time-sensitive features

### 3. User Experience
- Limit concurrent announcements (max 1-2)
- Use queueing for multiple announcements
- Respect user dismissals with `showOnce`
- Target specific user segments appropriately

### 4. Analytics
- Always enable `trackViews` and `trackInteractions`
- Use unique, descriptive announcement IDs
- Monitor dismissal rates to optimize content

### 5. Internationalization
- Always provide multi-language content for global apps
- Use consistent translation keys
- Test announcements in all supported languages

### 6. Performance
- Use appropriate media sizes for `mediaUrl`
- Consider lazy loading for video content
- Monitor bundle size impact

## 🔍 Troubleshooting

### Announcement Not Showing
1. Check if `shouldShowAnnouncement` conditions are met
2. Verify route restrictions (`showOnRoute`/`hideOnRoute`)
3. Check if already dismissed (`showOnce: true`)
4. Ensure user segment matches (`userSegment`)

### Multiple Announcements Overlapping
1. Reduce `maxConcurrentAnnouncements`
2. Enable `queueingEnabled`
3. Use priority system (`high` > `normal` > `low`)

### Analytics Not Working
1. Verify `trackViews` and `trackInteractions` are enabled
2. Check AnnouncementAnalytics implementation
3. Confirm analytics service integration

This system provides a flexible, powerful way to communicate new features to your users while maintaining excellent UX and providing valuable analytics insights.