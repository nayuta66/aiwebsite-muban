import { atom } from 'jotai'
import { atomWithStorage } from 'jotai/utils'

/**
 * 弹窗显示状态
 */
export const promotionModalOpenAtom = atom(false)

/**
 * 本地存储：最后一次显示的日期
 */
export const lastShownDateAtom = atomWithStorage<string | null>(
  'promotion-modal-last-shown',
  null,
  undefined,
  { getOnInit: true }
)

/**
 * 派生 atom：判断今天是否应该显示弹窗
 */
export const shouldShowModalAtom = atom((get) => {
  if (typeof window === 'undefined') return false

  const lastShown = get(lastShownDateAtom)
  if (!lastShown) return true

  const lastDate = new Date(lastShown)
  const today = new Date()

  // 检查是否是新的一天（对比日期字符串）
  return lastDate.toDateString() !== today.toDateString()
})
