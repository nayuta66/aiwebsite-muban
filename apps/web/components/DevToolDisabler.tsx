'use client'

import { useEffect } from 'react'
import { DevAccess } from '../utils/devAccess'

const DevToolDisabler = () => {
  useEffect(() => {
    // 如果存在开发者权限或存储后门，不启用禁用功能
    const DEV_ACCESS_STORAGE_KEY = 'dev_access_token'
    const STORAGE_BYPASS_KEY = 'love_song_devtool_bypass'

    const isBypassValue = (value: string | null) => {
      if (!value) {
        return false
      }

      const normalized = value.trim().toLowerCase()
      return (
        normalized === 'enabled' || normalized === 'true' || normalized === '1'
      )
    }

    const hasStorageBypass = () => {
      if (typeof window === 'undefined') {
        return false
      }

      try {
        if (isBypassValue(localStorage.getItem(STORAGE_BYPASS_KEY))) {
          return true
        }
      } catch {}

      try {
        if (isBypassValue(sessionStorage.getItem(STORAGE_BYPASS_KEY))) {
          return true
        }
      } catch {}

      return false
    }

    const devUnlocked = DevAccess.isEnabled()
    const storageUnlocked = hasStorageBypass()

    if (devUnlocked || storageUnlocked) {
      console.log('🔓 开发者模式已启用，控制台保护已关闭')
      if (storageUnlocked && !devUnlocked) {
        console.log('🛠️ 通过存储后门跳过控制台保护')
      }
      return
    }

    console.log('🔒 正在启用控制台保护...')

    // const clearStorageAndCookies = () => {
    //   let preservedDevToken: string | null = null
    //   let preservedLocalBypass: string | null = null
    //   let preservedSessionBypass: string | null = null

    //   try {
    //     preservedDevToken = localStorage.getItem(DEV_ACCESS_STORAGE_KEY)
    //     preservedLocalBypass = localStorage.getItem(STORAGE_BYPASS_KEY)
    //   } catch {}

    //   try {
    //     preservedSessionBypass = sessionStorage.getItem(STORAGE_BYPASS_KEY)
    //   } catch {}

    //   try {
    //     localStorage.clear()
    //   } catch {}

    //   try {
    //     sessionStorage.clear()
    //   } catch {}

    //   if (typeof document !== 'undefined') {
    //     try {
    //       const cookieEntries = document.cookie
    //         ? document.cookie.split(';')
    //         : []
    //       cookieEntries.forEach((entry) => {
    //         const separatorIndex = entry.indexOf('=')
    //         const name = (
    //           separatorIndex > -1 ? entry.slice(0, separatorIndex) : entry
    //         ).trim()
    //         if (!name) {
    //           return
    //         }
    //         document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`
    //         if (typeof window !== 'undefined' && window.location?.hostname) {
    //           document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=${window.location.hostname}`
    //         }
    //       })
    //     } catch {}
    //   }

    //   try {
    //     if (preservedDevToken) {
    //       localStorage.setItem(DEV_ACCESS_STORAGE_KEY, preservedDevToken)
    //     }
    //     if (preservedLocalBypass) {
    //       localStorage.setItem(STORAGE_BYPASS_KEY, preservedLocalBypass)
    //     }
    //   } catch {}

    //   try {
    //     if (preservedSessionBypass) {
    //       sessionStorage.setItem(STORAGE_BYPASS_KEY, preservedSessionBypass)
    //     }
    //   } catch {}
    // }

    // 动态导入disable-devtool库作为额外保护
    import('disable-devtool')
      .then((DisableDevtool) => {
        const DisableDev = DisableDevtool.default || DisableDevtool

        DisableDev({
          // 禁用右键菜单
          disableMenu: true,

          // 禁用文本选择
          disableSelect: true,

          // 禁用复制粘贴
          disableCopy: true,
          disableCut: true,
          disablePaste: true,

          // 检测间隔 50ms，更快响应
          interval: 50,

          // 每次清除控制台日志
          clearLog: true,

          // 检测到开发者工具时的处理（备用，当rewriteHTML存在时可能不会触发）
          ondevtoolopen: function (type, next) {
            console.log('faith=============小心')
            debugger
            // 启动强力debugger循环
            // ;(function loop() {
            //   try {
            //     debugger
            //   } catch (e) {
            //     // 继续循环
            //   }
            //   setTimeout(loop, 1)
            // })()
          },

          // 开发者工具关闭时的回调
          ondevtoolclose: function () {
            console.log('开发者工具已关闭')
          },
        })

        console.log('✅ disable-devtool 已启用，配置：')
        console.log('- 检测间隔: 50ms')
        console.log(
          '- 启用检测器: ConsoleDetector, DebuggerDetector, PerformanceDetector, SizeDetector'
        )
        console.log('- rewriteHTML: 已设置')
      })
      .catch((error) => {
        console.warn('❌ disable-devtool 加载失败，使用基础保护:', error)
      })
  }, [])

  // 不渲染任何UI
  return null
}

export default DevToolDisabler
