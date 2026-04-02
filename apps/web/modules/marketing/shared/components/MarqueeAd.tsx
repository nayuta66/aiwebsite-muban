'use client'
import { useState, useEffect, useRef } from 'react'
import { X, CheckCircle, Music, Star, Zap, Gift } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@i18n/routing'
import { useAtom, useSetAtom } from 'jotai'
import { marqueeAdClosedAtom, marqueeAdHeightAtom } from '@/store/marqueeAd'

export type MarqueeTheme =
  | 'default'
  | 'space'
  | 'neon'
  | 'aurora'
  | 'christmas'
  | 'newyear'

interface MarqueeAdProps {
  /**
   * space: 星空主题
   * neon: 霓虹灯主题
   * aurora: 北极光主题
   * christmas: 圣诞主题
   * newyear: 新年主题
   */
  theme?: MarqueeTheme
}

const MarqueeAd = ({ theme = 'default' }: MarqueeAdProps) => {
  const t = useTranslations()
  const [isClosed, setIsClosed] = useAtom(marqueeAdClosedAtom)
  const setAdHeight = useSetAtom(marqueeAdHeightAtom)
  const [isExiting, setIsExiting] = useState(false)
  const [daysUntilChristmas, setDaysUntilChristmas] = useState(0)
  const [mounted, setMounted] = useState(false)
  const containerRef = useRef(null)
  const buttonRef = useRef(null)
  const animationRef = useRef<any>(null)

  // 确保在客户端完全挂载后再渲染，避免样式和动画问题
  useEffect(() => {
    setMounted(true)
  }, [])

  // 监听广告高度变化并更新到 atom
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const updateHeight = () => {
      const height = (container as HTMLElement).offsetHeight
      setAdHeight(height)
    }

    // 初始化高度
    updateHeight()

    // 监听窗口大小变化
    const resizeObserver = new ResizeObserver(updateHeight)
    resizeObserver.observe(container as HTMLElement)

    return () => {
      resizeObserver.disconnect()
      setAdHeight(0) // 组件卸载时重置高度
    }
  }, [setAdHeight, isClosed])

  // useEffect(() => {
  //   if (theme === 'christmas') {
  //     const calculateDaysUntilChristmas = () => {
  //       const today = new Date()
  //       const currentYear = today.getFullYear()
  //       const christmas = new Date(currentYear, 11, 25)

  //       if (today > christmas) {
  //         christmas.setFullYear(currentYear + 1)
  //       }

  //       const diffTime = christmas.getTime() - today.getTime()
  //       const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  //       setDaysUntilChristmas(diffDays)
  //     }

  //     calculateDaysUntilChristmas()
  //     const interval = setInterval(calculateDaysUntilChristmas, 1000 * 60 * 60)

  //     return () => clearInterval(interval)
  //   }
  // }, [theme])

  useEffect(() => {
    // 入场动画
    const container = containerRef.current! as HTMLElement
    if (container) {
      container.style.transform = 'translateY(-100%)'
      container.style.opacity = '0'
      setTimeout(() => {
        container.style.transform = 'translateY(0)'
        container.style.opacity = '1'
      }, 100)
    }

    // 设置闪烁动画（圣诞和新年主题除外）
    let sparkleInterval: any
    if (buttonRef.current && theme !== 'christmas' && theme !== 'newyear') {
      sparkleInterval = setInterval(() => {
        const button = buttonRef.current! as HTMLElement
        if (button) {
          button.classList.add('marquee-pulse-effect')
          setTimeout(
            () => button.classList.remove('marquee-pulse-effect'),
            1000
          )
        }
      }, 3000)
    }

    return () => {
      clearInterval(sparkleInterval)
      cancelAnimationFrame(animationRef.current)
    }
  }, [])

  // 基于主题的粒子/背景效果
  useEffect(() => {
    const canvas = document.createElement('canvas')
    const ctx: any = canvas.getContext('2d')
    const elements: any[] = []

    const initCanvas = () => {
      const container = containerRef.current! as HTMLElement
      if (!container) return

      const canvasContainer = container.querySelector(
        '.particle-canvas-container'
      )! as HTMLElement
      if (!canvasContainer) return

      canvas.width = canvasContainer.offsetWidth
      canvas.height = canvasContainer.offsetHeight
      canvasContainer.appendChild(canvas)

      // 根据不同主题创建不同类型的粒子或效果
      switch (theme) {
        case 'space':
          createStars()
          break
        case 'neon':
          createNeonLines()
          break
        case 'aurora':
          createAuroraParticles()
          break
        case 'christmas':
          break
        default:
          createDefaultParticles()
          break
      }
    }

    // 默认主题的粒子
    const createDefaultParticles = () => {
      for (let i = 0; i < 30; i++) {
        elements.push({
          type: 'particle',
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          radius: Math.random() * 1.5 + 0.5,
          vx: (Math.random() - 0.5) * 0.3,
          vy: (Math.random() - 0.5) * 0.3,
          hue: Math.random() * 60 + 280, // 紫色到粉色的色相范围
        })
      }
      animateElements()
    }

    // 空间主题的星星
    const createStars = () => {
      for (let i = 0; i < 50; i++) {
        elements.push({
          type: 'star',
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          radius: Math.random() * 1.5 + 0.3,
          opacity: Math.random() * 0.8 + 0.2,
          speed: Math.random() * 0.05 + 0.01,
          hue: Math.random() * 60 + 180, // 青蓝色调
        })
      }
      animateElements()
    }

    // 霓虹主题的线条
    const createNeonLines = () => {
      for (let i = 0; i < 20; i++) {
        const startX = Math.random() * canvas.width
        const endX = startX + (Math.random() - 0.5) * 200

        elements.push({
          type: 'neon',
          startX: startX,
          startY: Math.random() * canvas.height,
          endX: endX,
          endY: Math.random() * canvas.height,
          width: Math.random() * 2 + 0.5,
          speed: Math.random() * 0.5 + 0.2,
          hue: Math.floor(Math.random() * 360),
          alpha: 0,
          maxAlpha: Math.random() * 0.5 + 0.2,
          phase: Math.random() * Math.PI * 2,
        })
      }
      animateElements()
    }

    // 北极光主题的粒子
    const createAuroraParticles = () => {
      for (let i = 0; i < 200; i++) {
        elements.push({
          type: 'aurora',
          x: Math.random() * canvas.width,
          y: canvas.height + Math.random() * 10,
          size: Math.random() * 2 + 0.5,
          speedY: Math.random() * 0.8 + 0.2,
          speedX: (Math.random() - 0.5) * 0.4,
          hue: Math.floor(Math.random() * 40) + 160, // 主要是蓝绿色调
          opacity: Math.random() * 0.6 + 0.1,
        })
      }
      animateElements()
    }

    // 统一的动画函数，根据元素类型执行不同的动画逻辑
    const animateElements = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      const time = Date.now() * 0.001

      elements.forEach((el) => {
        switch (el.type) {
          case 'particle':
            // 默认粒子动画
            el.x += el.vx
            el.y += el.vy
            if (el.x < 0 || el.x > canvas.width) el.vx *= -1
            if (el.y < 0 || el.y > canvas.height) el.vy *= -1
            ctx.beginPath()
            ctx.arc(el.x, el.y, el.radius, 0, Math.PI * 2)
            ctx.fillStyle = `hsla(${el.hue}, 100%, 70%, 0.6)`
            ctx.fill()
            break

          case 'star':
            // 星星动画
            el.y -= el.speed
            if (el.y < -5) {
              el.y = canvas.height + 5
              el.x = Math.random() * canvas.width
            }
            // 闪烁效果
            el.opacity = 0.2 + Math.abs(Math.sin(time * 0.001 * el.speed)) * 0.8
            ctx.beginPath()
            ctx.arc(el.x, el.y, el.radius, 0, Math.PI * 2)
            ctx.fillStyle = `hsla(${el.hue}, 100%, 70%, ${el.opacity})`
            ctx.shadowColor = `hsla(${el.hue}, 100%, 70%, 0.8)`
            ctx.shadowBlur = 5
            ctx.fill()
            break

          case 'neon':
            // 霓虹线条动画
            el.alpha = Math.sin(time + el.phase) * el.maxAlpha
            if (el.alpha < 0) el.alpha = 0

            el.startX += el.speed
            el.endX += el.speed

            if (el.startX > canvas.width && el.endX > canvas.width) {
              el.startX = -100
              el.endX = el.startX + (Math.random() - 0.5) * 200
              el.startY = Math.random() * canvas.height
              el.endY = Math.random() * canvas.height
            }

            ctx.beginPath()
            ctx.moveTo(el.startX, el.startY)
            ctx.lineTo(el.endX, el.endY)
            ctx.lineWidth = el.width
            ctx.strokeStyle = `hsla(${el.hue}, 100%, 60%, ${el.alpha})`
            ctx.shadowColor = `hsla(${el.hue}, 100%, 70%, ${el.alpha})`
            ctx.shadowBlur = 10
            ctx.stroke()
            break

          case 'aurora':
            // 北极光粒子动画
            el.y -= el.speedY
            el.x += el.speedX
            el.x += Math.sin(el.y * 0.01) * 0.2

            if (el.y < -10) {
              el.y = canvas.height + 5
              el.x = Math.random() * canvas.width
            }

            if (el.x < 0 || el.x > canvas.width) {
              el.speedX *= -1
            }

            ctx.beginPath()
            ctx.arc(el.x, el.y, el.size, 0, Math.PI * 2)
            ctx.fillStyle = `hsla(${el.hue}, 100%, 70%, ${el.opacity})`
            ctx.fill()
            break
        }
      })

      animationRef.current = requestAnimationFrame(animateElements)
    }

    // 确保DOM加载完成后再初始化
    setTimeout(initCanvas, 100)

    return () => {
      cancelAnimationFrame(animationRef.current)
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas)
      }
    }
  }, [isClosed, theme])

  const handleClose = () => {
    setIsExiting(true)
    const container = containerRef.current! as HTMLElement
    if (container) {
      // 先向上移动一点
      container.style.transform = 'translateY(-5px)'
      container.style.opacity = '0.9'

      // 然后完全退出
      setTimeout(() => {
        container.style.transform = 'translateY(-100%)'
        container.style.opacity = '0'

        // 完成动画后再移除并更新全局状态
        setTimeout(() => {
          setIsClosed(true)
        }, 300)
      }, 100)
    } else {
      setIsClosed(true)
    }
  }

  if (isClosed) return null

  const getThemeStyles = () => {
    switch (theme) {
      case 'newyear':
        return {
          background: {
            gradient: 'linear-gradient(45deg, #C13030, #E94B3C, #F26B4F)',
            backgroundImage: 'none',
            blur: '0px',
          },
          container: {
            boxShadow: '0 8px 25px rgba(0, 0, 0, 0.3)',
          },
          glassEffect: 'bg-white/5 backdrop-blur-[2px]',
          buttonGradient: {
            from: 'from-yellow-400',
            to: 'to-yellow-400',
            hover: 'hover:from-yellow-300 hover:to-yellow-300',
          },
          iconGradient: {
            from: 'from-red-500/90',
            to: 'to-yellow-500/90',
          },
          glowColor: 'bg-yellow-400',
          textColor: 'text-white',
          buttonShadow: 'shadow-md',
          buttonTextColor: 'text-red-700',
          useChristmasSnow: true,
        }
      case 'christmas':
        return {
          background: {
            gradient: 'linear-gradient(45deg, #8B2635, #A63446, #C84B5C)',
            backgroundImage: 'none',
            blur: '0px',
          },
          container: {
            boxShadow: '0 8px 25px rgba(0, 0, 0, 0.3)',
          },
          glassEffect: 'bg-white/5 backdrop-blur-[2px]',
          buttonGradient: {
            from: 'from-red-600',
            to: 'to-red-700',
            hover: 'hover:from-red-500 hover:to-red-600',
          },
          iconGradient: {
            from: 'from-red-500/90',
            to: 'to-green-600/90',
          },
          glowColor: 'bg-yellow-400',
          textColor: 'text-white',
          buttonShadow: 'shadow-[0_0_20px_rgba(239,68,68,0.5)]',
          useChristmasSnow: true,
        }
      case 'space':
        return {
          background: {
            gradient: 'linear-gradient(45deg, #0a192f, #112240, #1a365d)',
            backgroundImage:
              'radial-gradient(circle at 20% 30%, rgba(70, 131, 180, 0.4) 0%, transparent 40%), radial-gradient(circle at 80% 70%, rgba(138, 43, 226, 0.4) 0%, transparent 40%)',
            blur: '20px',
          },
          container: {
            background: 'rgba(10, 25, 47, 0.7)',
            boxShadow: '0 8px 25px rgba(0, 0, 0, 0.4)',
            backgroundImage:
              'linear-gradient(to right, rgba(21, 101, 192, 0.7), rgba(92, 39, 195, 0.7))',
          },
          glassEffect: 'bg-white/5 backdrop-blur-[2px]',
          buttonGradient: {
            from: 'from-blue-500/90',
            to: 'to-indigo-600/90',
            hover: 'hover:from-blue-400 hover:to-indigo-500',
          },
          iconGradient: {
            from: 'from-blue-500/90',
            to: 'to-indigo-600/90',
          },
          glowColor: 'bg-cyan-300/70',
          textColor: 'text-white',
        }
      case 'neon':
        return {
          background: {
            gradient: 'linear-gradient(45deg, #000428, #170b3b, #000428)',
            blur: '10px',
          },
          container: {
            background: 'rgba(10, 10, 30, 0.5)',
            boxShadow:
              '0 8px 32px rgba(2, 4, 24, 0.3), 0 0 0 1px rgba(60, 30, 130, 0.3)',
            border: '1px solid rgba(80, 50, 200, 0.1)',
            extraClasses: 'border border-cyan-500/30',
          },
          glassEffect: 'bg-black/10 backdrop-blur-[3px]',
          buttonGradient: {
            from: 'from-cyan-400/90',
            to: 'to-fuchsia-500/90',
            hover: 'hover:from-cyan-300 hover:to-fuchsia-400',
          },
          iconGradient: {
            from: 'from-cyan-400/90',
            to: 'to-blue-500/90',
            alt: {
              from: 'from-fuchsia-400/90',
              to: 'to-purple-500/90',
            },
          },
          glowColor: 'bg-yellow-300/70',
          textColor: 'text-cyan-100',
          altTextColor: 'text-fuchsia-100',
          highlightColor: 'text-yellow-300',
          buttonTextColor: 'text-yellow-300',
          gradientBorders: true,
        }
      case 'aurora':
        return {
          background: {
            gradient: 'linear-gradient(45deg, #0c1824, #112b3c, #05131e)',
            blur: '0px',
          },
          container: {
            background: 'rgba(12, 24, 36, 0.6)',
            boxShadow: '0 8px 32px rgba(2, 14, 24, 0.3)',
            extraClasses: 'border-t border-b border-teal-500/20',
          },
          glassEffect:
            'bg-gradient-to-r from-teal-500/5 via-blue-500/5 to-green-500/5 backdrop-blur-[3px]',
          buttonGradient: {
            from: 'from-emerald-500/90',
            to: 'to-blue-600/90',
            hover: 'hover:from-emerald-400 hover:to-blue-500',
          },
          iconGradient: {
            from: 'from-teal-400/90',
            to: 'to-green-500/90',
            alt: {
              from: 'from-blue-400/90',
              to: 'to-teal-500/90',
            },
            third: {
              from: 'from-emerald-400/90',
              to: 'to-teal-500/90',
            },
          },
          glowColor: 'bg-green-300/70',
          textColor: 'text-teal-50',
          altTextColor: 'text-blue-50',
          thirdTextColor: 'text-emerald-50',
          highlightColor: 'text-green-300',
          buttonTextColor: 'text-cyan-200',
          useAuroraWave: true,
        }
      default:
        return {
          background: {
            gradient: 'linear-gradient(45deg, #ff66c4, #cb6ce6, #8c52ff)',
            blur: '40px',
          },
          container: {
            background: 'rgba(255, 255, 255, 0.15)',
            boxShadow: '0 8px 25px rgba(31, 38, 135, 0.2)',
            backgroundImage:
              'linear-gradient(to right, rgba(236, 72, 153, 0.7), rgba(168, 85, 247, 0.7))',
          },
          glassEffect: 'bg-white/10 backdrop-blur-[2px]',
          buttonGradient: {
            from: 'from-pink-500/90',
            to: 'to-purple-600/90',
            hover: 'hover:from-pink-400 hover:to-purple-500',
          },
          iconGradient: {
            from: 'from-purple-500/90',
            to: 'to-pink-600/90',
          },
          glowColor: 'bg-yellow-300/70',
          textColor: 'text-white',
        }
    }
  }

  const themeStyles = getThemeStyles()

  return (
    <div
      className={`w-full fixed top-0 left-0 z-50 transition-all duration-300 ease-out ${
        isExiting ? 'pointer-events-none' : ''
      } ${!mounted ? 'opacity-0 pointer-events-none' : ''}`}
      style={{
        transition: 'transform 0.3s ease-out, opacity 0.3s ease-out',
      }}
      ref={containerRef}
    >
      {/* 用于粒子/星星/霓虹线/北极光动画的容器 */}
      <div className="particle-canvas-container absolute inset-0 overflow-hidden"></div>

      {/* 主题背景 */}
      {theme === 'christmas' || theme === 'newyear' ? (
        <div className="absolute inset-0 -z-10 bg-card/80"></div>
      ) : (
        <div
          className="absolute inset-0 -z-10 opacity-60"
          style={{
            background: themeStyles.background.gradient,
            backgroundImage: themeStyles.background.backgroundImage,
            filter: `blur(${themeStyles.background.blur})`,
            transform: 'translateY(8px) scale(0.95)',
            transition: 'all 0.3s ease-out',
          }}
        ></div>
      )}

      {/* 圣诞雪花背景(仅限christmas主题) */}
      {themeStyles.useChristmasSnow && (
        <div className="christmas-snow-container absolute inset-0 overflow-hidden">
          <div className="christmas-snow-big"></div>
          <div className="christmas-snow-small"></div>
        </div>
      )}

      {/* 北极光波浪背景(仅限aurora主题) */}
      {themeStyles.useAuroraWave && (
        <div
          className="absolute inset-0 -z-5 aurora-bg"
          style={{
            opacity: 0.4,
            mixBlendMode: 'screen',
          }}
        ></div>
      )}

      {/* 霓虹边框(仅限neon主题) */}
      {themeStyles.gradientBorders && (
        <>
          <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent"></div>
          <div className="absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-fuchsia-500/50 to-transparent"></div>
        </>
      )}

      <div
        className={`relative overflow-hidden backdrop-blur-sm transition-all duration-300 ${
          themeStyles.container.extraClasses || ''
        }`}
        style={{
          background: themeStyles.container.background,
          boxShadow: themeStyles.container.boxShadow,
          backgroundImage: themeStyles.container.backgroundImage,
          border: themeStyles.container.border,
          transition: 'all 0.3s ease-out',
        }}
      >
        {/* 磨砂玻璃效果 */}
        <div className={`absolute inset-0 ${themeStyles.glassEffect}`}></div>

        {/* 关闭按钮 */}
        <div className="absolute top-1/2 right-3 -translate-y-1/2 z-10">
          <button
            onClick={handleClose}
            className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 hover:text-white transition-all duration-200 hover:scale-110 group"
            aria-label="Close promotion"
          >
            <X
              size={12}
              className="group-hover:rotate-90 transition-transform duration-200"
            />
          </button>
        </div>

        <div className="py-2 px-3 sm:px-4 pr-10 relative z-0 bg-red-700">
          <div className="flex items-center justify-center flex-wrap sm:flex-nowrap gap-1.5 sm:gap-2 md:gap-4">
            {theme === 'christmas' || theme === 'newyear' ? (
              <>
                <div className="flex items-center gap-1 sm:gap-1.5">
                  {theme === 'christmas' ? (
                    <svg
                      viewBox="0 0 1024 1024"
                      width="16"
                      height="16"
                      className="flex-shrink-0 sm:w-[18px] sm:h-[18px]"
                    >
                      <path
                        d="M435.94752 768m20.48 0l102.4 0q20.48 0 20.48 20.48l0 81.92q0 20.48-20.48 20.48l-102.4 0q-20.48 0-20.48-20.48l0-81.92q0-20.48 20.48-20.48Z"
                        fill="#914C12"
                      />
                      <path
                        d="M527.36 208.60928a30.72 30.72 0 0 1 3.80928 3.81952l149.22752 178.10432a30.72 30.72 0 0 1-23.552 50.45248h-19.97824l104.97024 125.27616a30.72 30.72 0 0 1-23.552 50.45248H672.5632l110.2336 131.55328a30.72 30.72 0 0 1-23.552 50.45248H256a30.72 30.72 0 0 1-23.552-50.45248l110.2336-131.56352H296.96a30.72 30.72 0 0 1-23.552-50.44224l104.96-125.2864H358.4a30.72 30.72 0 0 1-23.552-50.44224l149.22752-178.10432a30.72 30.72 0 0 1 43.27424-3.81952z"
                        fill="#0FBA68"
                      />
                      <path
                        d="M553.70752 640m-25.6 0a25.6 25.6 0 1 0 51.2 0 25.6 25.6 0 1 0-51.2 0Z"
                        fill="#ABE4FE"
                      />
                      <path
                        d="M461.54752 506.88m-25.6 0a25.6 25.6 0 1 0 51.2 0 25.6 25.6 0 1 0-51.2 0Z"
                        fill="#ABE4FE"
                      />
                      <path
                        d="M435.2512 274.1248a20.48 20.48 0 0 1 27.136 10.11712c37.6832 82.41152 85.67808 120.99584 146.39104 119.36768l3.29728-0.14336 0.2048-0.03072a204.4928 204.4928 0 0 1 24.9856-3.67616l4.02432-0.33792c25.40544-1.98656 30.88384 34.94912 6.00064 40.41728-7.96672 1.75104-15.79008 3.03104-23.47008 3.82976l-5.98016 0.52224-0.512 0.13312a60.54912 60.54912 0 0 0-4.8128 1.4336l-1.34144 0.49152-0.02048 0.11264c-25.856 100.32128-89.43616 157.00992-187.56608 169.53344l-4.95616 0.57344 1.5872 1.57696c92.2624 90.7264 205.42464 133.8368 340.736 129.72032l6.4512-0.22528a20.48 20.48 0 0 1 1.6896 40.91904c-158.84288 6.5536-291.54304-47.2064-396.52352-160.73728l-3.01056-3.28704-0.4608-0.28672c-2.85696-1.64864-9.13408-3.8912-18.35008-6.0416l-2.36544-0.52224-1.66912-0.3584-1.15712-0.07168a549.84704 549.84704 0 0 1-51.32288-6.62528l-5.35552-0.96256c-25.57952-4.7104-20.48-42.752 5.43744-40.5504 20.5824 1.75104 38.0416 3.86048 52.61312 6.49216l6.48192 1.23904 1.47456 0.11264c117.248 7.94624 187.06432-36.39296 214.76352-133.9392l0.512-1.8432-3.15392-0.7168c-57.2928-13.568-104.31488-59.10528-139.86816-134.77888l-1.9968-4.31104a20.48 20.48 0 0 1 10.10688-27.136z"
                        fill="#09A456"
                      />
                      <path
                        d="M507.62752 194.56m-71.68 0a71.68 71.68 0 1 0 143.36 0 71.68 71.68 0 1 0-143.36 0Z"
                        fill="#FC9A24"
                      />
                    </svg>
                  ) : (
                    <Star
                      className="flex-shrink-0 w-4 h-4 sm:w-[18px] sm:h-[18px] text-yellow-300"
                      strokeWidth={2}
                      fill="currentColor"
                    />
                  )}
                  <span
                    className={`font-medium ${themeStyles.textColor} text-xs sm:text-sm whitespace-nowrap`}
                  >
                    {theme === 'christmas'
                      ? t('xmasSpecial20251211')
                      : t('newYearSpecial20260106')}
                  </span>
                </div>
                <div className="hidden sm:block w-px h-4 bg-white/30"></div>
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <Gift
                    className="flex-shrink-0 w-4 h-4 sm:w-[18px] sm:h-[18px] text-yellow-300"
                    strokeWidth={2}
                  />
                  <span
                    className={`font-medium ${themeStyles.textColor} text-xs sm:text-sm`}
                  >
                    {theme === 'christmas'
                      ? t('limitedOffer20251211')
                      : t('limitedOffer20260106')}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="hidden sm:flex items-center group">
                  <span
                    className={`inline-flex flex-shrink-0 items-center justify-center h-6 w-6 rounded-full bg-gradient-to-br ${themeStyles.iconGradient.from} ${themeStyles.iconGradient.to} text-white mr-1.5 shadow-md group-hover:shadow-lg group-hover:scale-105 transition-all duration-200`}
                  >
                    <CheckCircle
                      size={12}
                      className="group-hover:animate-ping-once"
                    />
                  </span>
                  <span
                    className={`font-medium ${themeStyles.textColor} text-xs`}
                  >
                    {t('creatorsChoice')}
                  </span>
                </div>

                <div className="hidden sm:flex items-center group">
                  <span
                    className={`inline-flex flex-shrink-0 items-center justify-center h-6 w-6 rounded-full bg-gradient-to-br ${
                      themeStyles.iconGradient.alt?.from ||
                      themeStyles.iconGradient.from
                    } ${
                      themeStyles.iconGradient.alt?.to ||
                      themeStyles.iconGradient.to
                    } text-white mr-1.5 shadow-md group-hover:shadow-lg group-hover:scale-105 transition-all duration-200`}
                  >
                    <Music size={12} className="group-hover:animate-bounce" />
                  </span>
                  <span
                    className={`font-medium ${
                      themeStyles.altTextColor || themeStyles.textColor
                    } text-xs`}
                  >
                    {t('extended8MinuteSongs')}
                  </span>
                </div>

                <div className="flex items-center group">
                  <span
                    className={`inline-flex flex-shrink-0 items-center justify-center h-6 w-6 rounded-full bg-gradient-to-br ${
                      themeStyles.iconGradient.third?.from ||
                      themeStyles.iconGradient.from
                    } ${
                      themeStyles.iconGradient.third?.to ||
                      themeStyles.iconGradient.to
                    } text-white mr-1.5 shadow-md group-hover:shadow-lg group-hover:scale-105 transition-all duration-200`}
                  >
                    <Star size={12} className="group-hover:animate-spin-slow" />
                  </span>
                  <span
                    className={`font-medium ${
                      themeStyles.thirdTextColor || themeStyles.textColor
                    } text-xs whitespace-nowrap`}
                  >
                    {t('limitedTimeOffer')}{' '}
                    <span
                      className={`font-bold ${
                        themeStyles.highlightColor || ''
                      } animate-pulse`}
                    >
                      40%
                    </span>
                  </span>
                </div>
              </>
            )}
            <Link
              href="/pricing"
              className={
                theme === 'christmas' || theme === 'newyear' ? 'ml-2 sm:ml-4' : ''
              }
            >
              <button
                ref={buttonRef}
                className={`flex items-center justify-center ${
                  theme === 'christmas' || theme === 'newyear'
                    ? 'pl-2.5 pr-2.5 py-0.5 sm:pl-3 sm:pr-3 sm:py-1'
                    : 'px-3 py-1'
                } text-xs font-medium transition-all duration-200 ${
                  theme === 'newyear'
                    ? `bg-gradient-to-r ${themeStyles.buttonGradient.from} ${themeStyles.buttonGradient.to} ${themeStyles.buttonGradient.hover} ${themeStyles.buttonShadow} rounded-lg hover:scale-105 ${themeStyles.buttonTextColor || 'text-red-700'}`
                    : theme === 'christmas'
                      ? 'christmas-button text-white'
                      : `bg-gradient-to-r ${themeStyles.buttonGradient.from} ${themeStyles.buttonGradient.to} ${themeStyles.buttonGradient.hover} ${themeStyles.buttonShadow || 'shadow-md hover:shadow-lg'} rounded-full hover:scale-105 text-white`
                } relative ${
                  theme === 'christmas' ? 'overflow-visible' : 'overflow-hidden'
                } group whitespace-nowrap`}
                style={
                  theme === 'christmas' && !mounted
                    ? {
                        background: '#a00332',
                        borderRadius: '6px',
                        border: '1px solid rgba(174, 0, 52, 0.8)',
                      }
                    : undefined
                }
              >
                {/* 圣诞帽装饰 */}
                {theme === 'christmas' && (
                  <img
                    src="https://aimakesong.x2one.us/aimakesong-imgs/christmas-hat.webp"
                    alt=""
                    className="absolute -top-[9px] -left-[10px] h-[30px] pointer-events-none"
                    style={{
                      filter: 'drop-shadow(0 2px 1px rgba(0, 0, 0, 0.25))',
                    }}
                  />
                )}

                {/* 闪光效果 */}
                {theme !== 'christmas' && theme !== 'newyear' && (
                  <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></span>
                )}

                <Zap
                  size={12}
                  className={`mr-1.5 ${themeStyles.buttonTextColor || ''} ${
                    theme === 'christmas' || theme === 'newyear'
                      ? ''
                      : 'animate-pulse'
                  }`}
                />
                <span className="relative z-10">
                  {theme === 'christmas' || theme === 'newyear'
                    ? theme === 'christmas'
                      ? t('getDeal20251211')
                      : t('getDeal20260106')
                    : t('getDeal20251211')}
                </span>

                {/* 闪烁光晕 */}
                {theme !== 'christmas' && theme !== 'newyear' && (
                  <span
                    className={`absolute -right-1 -top-1 w-3 h-3 rounded-full ${themeStyles.glowColor} blur-sm animate-ping`}
                  ></span>
                )}
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* 自定义样式 */}
      <style jsx global>{`
        @keyframes marquee-ping-once {
          0%,
          100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.5);
            opacity: 0.8;
          }
        }

        @keyframes marquee-spin-slow {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        .animate-ping-once {
          animation: marquee-ping-once 0.5s ease-in-out;
        }

        .animate-spin-slow {
          animation: marquee-spin-slow 3s linear infinite;
        }

        .marquee-pulse-effect {
          animation: marquee-button-pulse 1s cubic-bezier(0.4, 0, 0.6, 1);
        }

        @keyframes marquee-button-pulse {
          0%,
          100% {
            box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.7);
            transform: scale(1);
          }
          50% {
            box-shadow: 0 0 0 6px rgba(255, 255, 255, 0);
            transform: scale(1.05);
          }
        }

        .aurora-bg {
          background: linear-gradient(
            120deg,
            rgba(32, 178, 170, 0.2) 10%,
            rgba(34, 205, 163, 0.2) 30%,
            rgba(45, 149, 237, 0.2) 50%,
            rgba(56, 124, 231, 0.2) 70%,
            rgba(16, 163, 127, 0.2) 90%
          );
          background-size: 300% 300%;
          animation: aurora-wave 15s ease infinite;
        }

        @keyframes aurora-wave {
          0% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
          100% {
            background-position: 0% 50%;
          }
        }

        .christmas-snow-container {
          pointer-events: none;
        }

        .christmas-snow-big,
        .christmas-snow-small {
          position: absolute;
          inset: 0;
        }

        .christmas-snow-big {
          z-index: 3;
          background-size: 40rem 40rem;
          background-image: url(https://aimakesong.x2one.us/aimakesong-imgs/falling-snow1.png);
          animation: christmas-snow-fall 18s linear infinite;
        }

        .christmas-snow-small {
          z-index: 2;
          background-size: 20rem 20rem;
          background-image: url(https://aimakesong.x2one.us/aimakesong-imgs/falling-snow2.png);
          animation: christmas-snow-fall 28s linear infinite;
        }

        @keyframes christmas-snow-fall {
          0% {
            background-position-x: 0;
            background-position-y: 0;
          }
          50% {
            background-position-y: 40rem;
          }
          100% {
            background-position-x: 40rem;
            background-position-y: 80rem;
          }
        }

        .shadow-neon-cyan {
          box-shadow: 0 0 10px rgba(34, 211, 238, 0.7);
        }

        .shadow-neon-fuchsia {
          box-shadow: 0 0 10px rgba(217, 70, 239, 0.7);
        }

        .shadow-neon-mixed {
          box-shadow: 0 0 15px rgba(125, 140, 255, 0.8);
        }

        .christmas-button {
          position: relative;
          border-radius: 6px;
          min-width: 8em;
          background: linear-gradient(to bottom, #f12828, #a00332, #9f0f31);
          border: 1px solid rgba(174, 0, 52, 0.8);
          box-shadow: inset 0 1px rgba(255, 255, 255, 0.25),
            inset 0 -1px rgba(0, 0, 0, 0.1), 0 2px 4px rgba(0, 0, 0, 0.25);
          transition: all 0.2s ease;
        }

        .christmas-button:hover {
          background: linear-gradient(to bottom, #ff3030, #b01040, #b01538);
          transform: scale(1.02);
        }

        .christmas-button:active {
          transform: scale(0.92);
          filter: brightness(0.8);
        }
      `}</style>
    </div>
  )
}

export default MarqueeAd
