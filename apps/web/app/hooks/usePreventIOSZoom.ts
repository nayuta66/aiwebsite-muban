import { useEffect } from 'react'
//
/**
 * 防止iOS设备上输入框聚焦时页面自动缩放的Hook
 *
 * 核心机制是在输入框聚焦时动态修改viewport的meta标签
 *
 * 关键参数：
 * @params user-scalable=no - 禁用用户缩放
 * @params minimum-scale=1.0, maximum-scale=1.0 - 限制缩放比例为1.0
 *
 * 使用data-zoom-prevented属性标记已处理的元素，避免重复绑定事件
 */
const usePreventIOSZoom = () => {
  useEffect(() => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)

    if (!isIOS) return

    const preventZoom = () => {
      const observer = new MutationObserver(() => {
        const inputs = document.querySelectorAll('input, textarea, select')

        inputs.forEach((input) => {
          // 避免重复绑定事件
          if (input.hasAttribute('data-zoom-prevented')) return
          input.setAttribute('data-zoom-prevented', 'true')

          const handleFocus = () => {
            // 强制设置viewport禁用缩放
            const viewport = document.querySelector(
              'meta[name=viewport]'
            ) as HTMLMetaElement
            if (viewport) {
              viewport.content =
                'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
            }
          }

          const handleBlur = () => {
            // 输入框失焦后确保viewport设置不变
            const viewport = document.querySelector(
              'meta[name=viewport]'
            ) as HTMLMetaElement
            if (viewport) {
              viewport.content =
                'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
            }
          }

          input.addEventListener('focus', handleFocus)
          input.addEventListener('blur', handleBlur)
        })
      })

      // 开始观察DOM变化
      observer.observe(document.body, {
        childList: true,
        subtree: true,
      })

      // 立即处理已存在的输入框
      const existingInputs = document.querySelectorAll(
        'input, textarea, select'
      )
      existingInputs.forEach((input) => {
        if (input.hasAttribute('data-zoom-prevented')) return
        input.setAttribute('data-zoom-prevented', 'true')

        const handleFocus = () => {
          const viewport = document.querySelector(
            'meta[name=viewport]'
          ) as HTMLMetaElement
          if (viewport) {
            viewport.content =
              'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
          }
        }

        const handleBlur = () => {
          const viewport = document.querySelector(
            'meta[name=viewport]'
          ) as HTMLMetaElement
          if (viewport) {
            viewport.content =
              'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
          }
        }

        input.addEventListener('focus', handleFocus)
        input.addEventListener('blur', handleBlur)
      })

      return () => {
        observer.disconnect()
      }
    }

    // 延迟执行确保DOM已渲染
    const timeoutId = setTimeout(preventZoom, 100)

    return () => {
      clearTimeout(timeoutId)
    }
  }, [])
}

export default usePreventIOSZoom
