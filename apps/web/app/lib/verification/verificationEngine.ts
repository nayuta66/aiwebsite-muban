import { verificationConfig, VerificationRule } from './verification.config'

export interface VerificationCheckResult {
  needsVerification: boolean
  matchedRule?: VerificationRule
  reason: string
}

export class VerificationEngine {
  private config = verificationConfig

  checkVerificationRequired(
    userEmail: string,
    generatorNum: number
  ): VerificationCheckResult {
    if (!this.config.enabled) {
      return {
        needsVerification: false,
        reason: 'Verification system disabled',
      }
    }

    if (this.config.whitelist?.includes(userEmail.toLowerCase())) {
      return {
        needsVerification: false,
        reason: 'User in whitelist',
      }
    }

    const matchedRule = this.findMatchingRule(generatorNum)

    if (!matchedRule) {
      return {
        needsVerification: this.config.defaultBehavior === 'deny',
        reason: 'No matching rule, using default behavior',
      }
    }

    if (!matchedRule.enabled) {
      return {
        needsVerification: false,
        matchedRule,
        reason: 'Matched rule is disabled',
      }
    }
    const randomNum = Math.random()
    console.log('随机数--->', randomNum, '概率--->', matchedRule.probability)
    const shouldVerify = randomNum < matchedRule.probability

    return {
      needsVerification: shouldVerify,
      matchedRule,
      reason: `Matched rule: ${matchedRule.description}, probability: ${matchedRule.probability}`,
    }
  }

  private findMatchingRule(generatorNum: number): VerificationRule | undefined {
    return this.config.rules.find((rule: VerificationRule) => {
      const meetsMin = generatorNum >= rule.minCount
      const meetsMax = rule.maxCount === null || generatorNum <= rule.maxCount
      return meetsMin && meetsMax
    })
  }
}

export const verificationEngine = new VerificationEngine()
