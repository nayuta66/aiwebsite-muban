'use client'

import * as Dialog from '@radix-ui/react-dialog'
import { useAtom } from 'jotai'
import { globalModalAtom, closeGlobalModal } from '../globalModalAtom'
import { X } from 'lucide-react'
import { Link } from '@i18n/routing'
import { useTranslations } from 'next-intl'

/**
 * GlobalModal — 全局弹窗（Jotai + Radix Dialog）
 *
 * 使用示例（在任意客户端组件中触发）：
 *
 * 1) 订阅升级提示（使用 Link 跳转 + i18n 文案）
 *
 *   // 根据你的路径别名选择其一：'@modules/storeUI' 或 'apps/web/modules/storeUI'
 *   import { openSubscribePrompt } from '@modules/storeUI'
 *   import { useTranslations } from 'next-intl'
 *
 *   const t = useTranslations()
 *   openSubscribePrompt(
 *     t('modal.upgrade.description'),
 *     {
 *       title: t('modal.upgrade.title'),
 *       ctaLabel: t('modal.upgrade.cta'),
 *       cancelLabel: t('common.close'),
 *       href: '/pricing',   // 通过 @i18n/routing 的 Link 导航
 *       newTab: true,       // 是否新开标签
 *     }
 *   )
 *
 * 2) 自定义弹窗（自定义按钮回调，无跳转）
 *
 *   import { openGlobalModal } from '@modules/storeUI'
 *
 *   openGlobalModal({
 *     title: 'Confirm action',
 *     description: 'Are you sure to proceed?',
 *     cta: { label: 'Do it', onClick: () => console.log('confirmed') },
 *     cancel: { label: 'Close' },
 *   })
 *
 * 注意：
 * - 仅在客户端组件中调用（'use client'），避免 SSR 直接访问浏览器 API。
 * - 本组件已在根布局中挂载且被 JotaiProvider 包裹，无需重复引入。
 */

export default function GlobalModal() {
  const [modal] = useAtom(globalModalAtom)
  const t = useTranslations()

  // Fallbacks allow usage before i18n keys exist
  const title = modal.title || 'Need to upgrade'
  const description = modal.description || ''
  const ctaLabel = modal.cta?.label || 'Subscribe immediately'
  const cancelLabel = modal.cancel?.label || 'Close'

  return (
    <Dialog.Root
      open={modal.open}
      onOpenChange={(o) => (!o ? closeGlobalModal() : undefined)}
    >
      <Dialog.Portal>
        {/* Overlay — match original: bg-black/60 + blur */}
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />

        {/* Content — match original card styles */}
        <Dialog.Content className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] max-w-md">
          <div className="relative bg-[#1a1d24] border border-gray-800 rounded-xl p-6 w-full shadow-xl">
            {/* Close button */}
            <Dialog.Close
              onClick={() => closeGlobalModal()}
              className="absolute right-4 top-4 text-gray-400 hover:text-white transition-colors"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </Dialog.Close>

            {/* Content */}
            <div className="flex flex-col">
              <h3 className="text-lg font-semibold text-white text-center mb-2">
                {title}
              </h3>
              {description && (
                <p className="text-gray-300 text-center mb-5">{description}</p>
              )}

              {/* CTA */}
              {modal.cta?.href ? (
                <Link
                  href={modal.cta.href}
                  target={modal.cta.newTab ? '_blank' : undefined}
                  rel={modal.cta.newTab ? 'noopener' : undefined}
                  className="w-full block"
                  onClick={() => closeGlobalModal()}
                >
                  <button className="w-full py-3 px-4 rounded-lg font-medium bg-[#fff990] text-black hover:opacity-90 transition-all">
                    {ctaLabel}
                  </button>
                </Link>
              ) : (
                <button
                  onClick={() => {
                    modal.cta?.onClick?.()
                    closeGlobalModal()
                  }}
                  className="w-full py-3 px-4 rounded-lg font-medium bg-[#fff990] text-black hover:opacity-90 transition-all"
                >
                  {ctaLabel}
                </button>
              )}

              {/* Cancel */}
              {modal.cancel && (
                <button
                  onClick={() => {
                    modal.cancel?.onClick?.()
                    closeGlobalModal()
                  }}
                  className="w-full py-3 px-4 rounded-lg font-medium bg-transparent text-gray-400 hover:text-white mt-3"
                >
                  {cancelLabel}
                </button>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
