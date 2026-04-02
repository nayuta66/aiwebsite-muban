// apps/web/constants/index.ts
//
export const POINTS_CONFIG = {
  MUSIC_GENERATION: 3, // 音乐生成消耗积分
  // MUSIC_GENERATION: 100 // 音乐生成消耗积分
  // VIDEO_GENERATION: 200, // 视频生成消耗积分（如果有的话）
  // IMAGE_GENERATION: 50 // 图片生成消耗积分（如果有的话）
  COVER_SONG: 5, // 音乐翻唱需要的积分
  TRAIN_VOICE: 50, // 训练专属音色，默认为翻唱的10倍
} as const

export const GENERATION_TYPES = {
  MUSIC: 'music',
  VIDEO: 'video',
  IMAGE: 'image',
} as const

export const PAYMENT_BETA_WHITELIST = ['support@sass-ai-template.ai'] as const

export const isInPaymentBetaWhitelist = (email?: string): boolean => {
  if (!email) return false
  return PAYMENT_BETA_WHITELIST.includes(email as any)
}
