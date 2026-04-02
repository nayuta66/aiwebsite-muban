import { atom } from 'jotai'

/** 侧边栏是否可见（某些页面可能不需要侧边栏） */
export const sidebarVisibleAtom = atom<boolean>(true)

/** 侧边栏是否展开（true=240px，false=64px 图标模式） */
export const sidebarExpandedAtom = atom<boolean>(true)

/** 侧边栏宽度（派生 atom，根据展开状态计算） */
export const sidebarWidthAtom = atom<number>((get) =>
  get(sidebarExpandedAtom) ? 240 : 64
)
