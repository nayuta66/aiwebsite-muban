'use client'

import React from 'react'
import { Link } from '@i18n/routing'

interface GradientBorderProps {
  children: React.ReactNode
  /** 自定义外层容器样式 */
  className?: string
  /** 自定义内层内容区域样式 */
  innerClassName?: string
  /** 渐变色数组，默认使用品牌渐变 */
  gradient?: string
  /** 边框宽度，默认 2px */
  borderWidth?: number
  /** 圆角大小，默认 12px */
  borderRadius?: number
  /** 发光强度 0-1，默认 0.5 */
  glowIntensity?: number
  /** 点击事件 */
  onClick?: (e: React.MouseEvent) => void
  /** 渲染为哪种 HTML 元素 */
  as?: 'button' | 'a' | 'div'
  /** 链接地址（as="a" 时生效） */
  href?: string
  /** 链接 target */
  target?: string
  /** 是否禁用 */
  disabled?: boolean
  /** i18n 路由链接，传入后使用 @i18n/routing 的 Link 组件 */
  link?: string
}

const DEFAULT_GRADIENT =
  'linear-gradient(90deg, #eff2b2 0%, #fff990 50%, #d5ffe8 100%)'

export default function GradientBorder({
  children,
  className = '',
  innerClassName = '',
  gradient = DEFAULT_GRADIENT,
  borderWidth = 2,
  borderRadius = 12,
  glowIntensity = 0.5,
  onClick,
  as: Component = 'button',
  href,
  target,
  disabled = false,
  link,
}: GradientBorderProps) {
  const innerRadius = borderRadius - borderWidth

  const wrapperClassName = `gradient-border-wrapper group relative inline-flex cursor-pointer ${disabled ? 'pointer-events-none opacity-50' : ''} ${className}`
  const wrapperStyle = {
    padding: `${borderWidth}px`,
    borderRadius: `${borderRadius}px`,
    background: gradient,
  }

  const glowEl = (
    <span
      className="pointer-events-none absolute inset-0 opacity-[var(--glow)] blur-[var(--glow-blur)] transition-all duration-500 group-hover:opacity-[var(--glow-hover)] group-hover:blur-[var(--glow-blur-hover)]"
      style={{
        borderRadius: `${borderRadius}px`,
        background: gradient,
        '--glow': glowIntensity,
        '--glow-hover': Math.min(glowIntensity + 0.3, 1),
        '--glow-blur': '32px',
        '--glow-blur-hover': '48px',
      } as React.CSSProperties}
      aria-hidden="true"
    />
  )

  const contentEl = (
    <span
      className={`relative z-10 flex items-center justify-center transition-colors duration-300 ${innerClassName}`}
      style={{
        borderRadius: `${innerRadius}px`,
        backgroundColor: '#1a1a1a',
      }}
    >
      {children}
    </span>
  )

  if (link) {
    return (
      <Link
        href={link}
        className={wrapperClassName}
        style={wrapperStyle}
        onClick={disabled ? undefined : onClick}
      >
        {glowEl}
        {contentEl}
      </Link>
    )
  }

  return (
    <Component
      className={wrapperClassName}
      style={wrapperStyle}
      onClick={disabled ? undefined : onClick}
      {...(Component === 'a' ? { href, target, rel: target === '_blank' ? 'noopener noreferrer' : undefined } : {})}
      {...(Component === 'button' ? { type: 'button' as const, disabled } : {})}
    >
      {glowEl}
      {contentEl}
    </Component>
  )
}
