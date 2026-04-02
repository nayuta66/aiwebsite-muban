import { atom } from 'jotai'
//
/**
 * 广告栏关闭状态 atom
 * 仅存储在内存中，刷新页面后重置
 */
export const marqueeAdClosedAtom = atom<boolean>(false)

/**
 * 广告栏高度 atom
 * 用于动态调整导航栏和布局的 padding-top
 */
export const marqueeAdHeightAtom = atom<number>(0)
