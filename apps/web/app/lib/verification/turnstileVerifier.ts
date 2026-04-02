export interface TurnstileVerifyResult {
  success: boolean
  error?: string
}

export async function verifyTurnstileToken(
  token: string
): Promise<TurnstileVerifyResult> {
  try {
    const response = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          secret: process.env.TURNSTILE_SECRET_KEY,
          response: token,
        }),
      }
    )

    const data = await response.json()

    if (!data.success) {
      return {
        success: false,
        error: 'Turnstile verification failed'
      }
    }

    return { success: true }
  } catch (error) {
    console.error('Turnstile verification error:', error)
    return {
      success: false,
      error: 'Verification service error'
    }
  }
}
