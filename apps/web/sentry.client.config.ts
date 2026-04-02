import * as Sentry from '@sentry/nextjs'
//
/**
 * Sentry 客户端配置
 *
 * 环境变量配置说明：
 * - DSN：通过 NEXT_PUBLIC_SENTRY_DSN 环境变量控制
 * - 错误采样率：通过 NEXT_PUBLIC_SENTRY_SAMPLE_RATE 环境变量控制 (0.0-1.0)
 * - 性能采样率：通过 NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE 环境变量控制 (0.0-1.0)
 *
 * 示例：
 * - NEXT_PUBLIC_SENTRY_DSN=https://your-dsn@sentry.io/project-id
 * - NEXT_PUBLIC_SENTRY_SAMPLE_RATE=0.5 (50% 错误采样)
 * - NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE=0.1 (10% 性能采样)
 */
process.env.NEXT_PUBLIC_SENTRY_DSN &&
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

    // 错误采样率控制
    sampleRate: (() => {
      // 生产环境：可通过环境变量控制，默认100%（错误采样通常保持较高）
      const sampleRate = process.env.NEXT_PUBLIC_SENTRY_SAMPLE_RATE
      if (sampleRate) {
        const rate = parseFloat(sampleRate)
        return isNaN(rate) ? 1.0 : Math.max(0, Math.min(1, rate))
      }

      return 1.0 // 错误采样默认100%
    })(),

    // 轨迹跟踪
    tracesSampleRate: (() => {
      // 生产环境：可通过环境变量控制，默认10%
      const sampleRate = process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE
      if (sampleRate) {
        const rate = parseFloat(sampleRate)
        return isNaN(rate) ? 0.1 : Math.max(0, Math.min(1, rate)) // 确保在0-1范围内
      }

      // 默认生产环境采样率
      return 0.1
    })(),

    // 性能监控配置 - 可控制的采样率
    profilesSampleRate: (() => {
      const sampleRate = process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE
      if (sampleRate) {
        const rate = parseFloat(sampleRate)
        return isNaN(rate) ? 0.1 : Math.max(0, Math.min(1, rate))
      }

      return 0.1
    })(),

    // 环境配置
    environment: process.env.NEXT_PUBLIC_ENVIRONMENT || 'development',

    // 调试模式（仅在开发环境启用）
    debug: false,

    // 错误过滤 - 过滤掉一些常见的无用错误
    beforeSend(event: any, hint: any) {
      // 过滤掉扩展程序相关的错误
      if (event.exception) {
        const error = hint.originalException
        if (error && error.toString().includes('Extension')) {
          return null
        }
      }

      // 过滤掉网络相关的错误（如果需要的话）
      if (event.exception) {
        const error = hint.originalException
        if (
          error &&
          (error.toString().includes('NetworkError') ||
            error.toString().includes('Failed to fetch'))
        ) {
          return null
        }
      }

      return event
    },

    // 集成配置 - 仅客户端相关的集成
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.browserProfilingIntegration(),
    ],

    // 用户上下文 - 可以添加用户信息
    initialScope: {
      tags: {
        component: 'web-client',
        locale:
          typeof window !== 'undefined' ? window.navigator.language : 'unknown',
      },
    },
  })
