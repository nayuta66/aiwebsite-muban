export interface VerificationRule {
  minCount: number
  maxCount: number | null
  probability: number
  enabled: boolean
  description?: string
}

export interface VerificationConfig {
  enabled: boolean
  rules: VerificationRule[]
  defaultBehavior: 'allow' | 'deny'
  whitelist?: string[]
}

export const verificationConfig: VerificationConfig = {
  enabled: true,
  defaultBehavior: 'allow',

  whitelist: ['faith1314666@gmail.com'],

  rules: [
    {
      minCount: 0,
      maxCount: 200,
      probability: 0,
      enabled: true,
      description: '小于200次不验证',
    },
    {
      minCount: 200,
      maxCount: 500,
      probability: 0.4,
      enabled: true,
      description: '200-500次，40%概率验证',
    },
    {
      minCount: 500,
      maxCount: 1000,
      probability: 0.7,
      enabled: true,
      description: '500-1000次，70%概率验证',
    },
    {
      minCount: 1000,
      maxCount: null,
      probability: 1.0,
      enabled: true,
      description: '超过1000次，100%验证',
    },
  ],
}
