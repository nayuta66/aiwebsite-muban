import { ReactNode, useEffect } from 'react'
import { X } from 'lucide-react'
import { createPortal } from 'react-dom'

export interface BaseModalProps {
  /** 是否显示模态框 */
  isOpen: boolean
  /** 关闭回调 */
  onClose: () => void
  /** 模态框标题 */
  title?: string
  /** 是否显示关闭按钮 */
  showCloseButton?: boolean
  /** 是否点击遮罩层关闭 */
  closeOnOverlayClick?: boolean
  /** 是否按ESC键关闭 */
  closeOnEsc?: boolean
  /** 模态框尺寸 */
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  /** 自定义容器类名 */
  containerClassName?: string
  /** 自定义内容区域类名 */
  contentClassName?: string
  /** 自定义标题区域类名 */
  headerClassName?: string
  /** 子组件 */
  children: ReactNode
  /** 是否禁用滚动 */
  disableBodyScroll?: boolean
  /** z-index层级 */
  zIndex?: number
}

const sizeClasses = {
  sm: 'max-w-md w-11/12 mx-4',
  md: 'max-w-xl w-11/12 mx-4',
  lg: 'max-w-4xl w-11/12 mx-4',
  xl: 'max-w-6xl w-11/12 mx-4',
  full: 'w-full h-full md:max-w-[1200px] md:max-h-[90vh] md:h-auto md:w-11/12 md:mx-4'
}

const containerClasses = {
  sm: 'bg-gray-800/90 border border-gray-700/50 rounded-2xl overflow-auto',
  md: 'bg-gray-800/90 border border-gray-700/50 rounded-2xl overflow-auto',
  lg: 'bg-gray-800/90 border border-gray-700/50 rounded-2xl overflow-auto',
  xl: 'bg-gray-800/90 border border-gray-700/50 rounded-2xl overflow-auto',
  full: 'bg-gray-800/90 border-0 md:border md:border-gray-700/50 rounded-none md:rounded-2xl flex flex-col overflow-hidden'
}

export default function BaseModal({
  isOpen,
  onClose,
  title,
  showCloseButton = true,
  closeOnOverlayClick = true,
  closeOnEsc = true,
  size = 'md',
  containerClassName,
  contentClassName,
  headerClassName,
  children,
  disableBodyScroll = true,
  zIndex = 50
}: BaseModalProps) {
  // ESC键关闭
  useEffect(() => {
    if (!isOpen || !closeOnEsc) return

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleEsc)
    return () => document.removeEventListener('keydown', handleEsc)
  }, [isOpen, closeOnEsc, onClose])

  // 禁用body滚动，同时避免滚动条消失导致的页面跳动
  useEffect(() => {
    if (!disableBodyScroll) return

    if (isOpen) {
      // 获取当前滚动条宽度
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth

      // 保存当前body样式
      const originalStyle = {
        overflow: document.body.style.overflow,
        paddingRight: document.body.style.paddingRight
      }

      // 禁用滚动并补偿滚动条宽度
      document.body.style.overflow = 'hidden'
      document.body.style.paddingRight = `${scrollbarWidth}px`

      return () => {
        // 恢复原来的样式
        document.body.style.overflow = originalStyle.overflow
        document.body.style.paddingRight = originalStyle.paddingRight
      }
    }
  }, [isOpen, disableBodyScroll])

  if (!isOpen) return null

  const handleOverlayClick = closeOnOverlayClick ? onClose : undefined

  const modal = (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center md:p-4"
      style={{ zIndex }}
      onClick={handleOverlayClick}
    >
      <div
        className={`
          ${sizeClasses[size]}
          ${containerClasses[size]}
          ${containerClassName || ''}
          relative transform transition-all
        `.trim()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题和关闭按钮 */}
        {(title || showCloseButton) && (
          <div className={`
            flex items-center justify-between p-4 md:p-6
            ${size === 'full' ? 'bg-gray-800/95 z-10 border-b border-gray-700/30' : ''}
            ${headerClassName || ''}
          `.trim()}>
            {title && (
              <h3 className="text-xl md:text-2xl font-bold text-white">
                {title}
              </h3>
            )}
            {showCloseButton && (
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-white transition-colors ml-auto"
                aria-label="Close"
              >
                <X className="h-5 w-5 md:h-6 md:w-6" />
              </button>
            )}
          </div>
        )}

        {/* 内容区域 */}
        <div className={`
          ${size === 'full' ? 'flex-1 overflow-y-auto p-3 pb-5 md:p-6 pt-3' : 'px-3 pb-3 md:px-6 md:pb-6'}
          ${!title && !showCloseButton ? 'pt-3 md:pt-6' : ''}
          ${contentClassName || ''}
        `.trim()}>
          {children}
        </div>
      </div>
    </div>
  )

  // SSR兼容性处理
  if (typeof window === 'undefined') {
    return null
  }

  return createPortal(modal, document.body)
}