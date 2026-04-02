import { atom } from 'jotai'
import { appStore } from './jotaiStore'

export type GlobalModalAction = {
  label: string
  href?: string
  newTab?: boolean
  onClick?: () => void
}

export type GlobalModalState = {
  open: boolean
  title?: string
  description?: string
  cta?: GlobalModalAction
  cancel?: GlobalModalAction
}

export const globalModalAtom = atom<GlobalModalState>({ open: false })

export function openGlobalModal(next: Omit<GlobalModalState, 'open'> & { open?: boolean }) {
  appStore.set(globalModalAtom, { open: true, ...next })
}

export function closeGlobalModal() {
  appStore.set(globalModalAtom, (prev) => ({ ...prev, open: false }))
}

export function openSubscribePrompt(
  message: string,
  opts?: {
    ctaLabel?: string
    cancelLabel?: string
    href?: string
    newTab?: boolean
    title?: string
  },
) {
  openGlobalModal({
    title: opts?.title ?? 'Need to upgrade',
    description: message,
    cta: {
      label: opts?.ctaLabel ?? 'Subscribe immediately',
      href: opts?.href ?? '/pricing',
      newTab: opts?.newTab ?? true,
    },
    ...(opts?.cancelLabel ? { cancel: { label: opts.cancelLabel } } : {}),
  })
}
