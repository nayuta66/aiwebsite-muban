// apps/web/app/services/userActivity.ts
// Reusable user activity/visit logging helpers for API routes.

import { supabase } from '@/lib/supabaseClient'

type GeoInfo = {
  ip: string
  country: string
  city: string
  region: string
  latitude: number | null
  longitude: number | null
}

/**
 * Extract geolocation and IP information from a Request without consuming the body.
 */
export function getGeoFromRequest(req: Request): GeoInfo {
  const headers = new Headers(req.headers)

  // Prefer x-real-ip, then first value from x-forwarded-for, then vercel ip headers
  const forwardedFor = headers.get('x-forwarded-for')
  const xffFirst = forwardedFor?.split(',')[0]?.trim()
  const ip =
    headers.get('x-real-ip') ||
    xffFirst ||
    headers.get('x-vercel-ip') ||
    'unknown'

  const country = headers.get('x-vercel-ip-country') || 'unknown'
  const city = headers.get('x-vercel-ip-city') || 'unknown'
  const region = headers.get('x-vercel-ip-country-region') || 'unknown'
  const latitudeHeader = headers.get('x-vercel-ip-latitude')
  const longitudeHeader = headers.get('x-vercel-ip-longitude')

  const latitude = latitudeHeader ? parseFloat(latitudeHeader) : null
  const longitude = longitudeHeader ? parseFloat(longitudeHeader) : null

  return { ip, country, city, region, latitude, longitude }
}

type TrackVisitParams = {
  userId?: string | null
  userEmail?: string | null
  points?: number | null
  generator_num?: number | null
  /**
   * Task/action type. Examples: 'music.generate' | 'lyrics.generate' | 'auth.login'
   * Default: 'visit'
   */
  actionType?: string | null
  // Optional extras you might want to attach in the future
  path?: string | null
  meta?: Record<string, unknown> | null
}

/**
 * Insert a visit record into `user_visits` using data from the Request headers.
 * NOTE: This function does not read req.json() to avoid consuming the body stream.
 * Pass userId via params if available from your already-parsed body/cookies.
 */
export async function trackVisit(
  req: Request,
  params: TrackVisitParams = {}
): Promise<{ success: boolean; error?: unknown }> {
  try {
    const {
      userId = null,
      userEmail = null,
      points = null,
      generator_num = null,
      actionType = 'visit',
    } = params
    const geo = getGeoFromRequest(req)

    console.log('faith=============xx232??332329090', {
      user_id: userId,
      user_email: userEmail,
      points,
      generator_num,
      action_type: actionType,
      ip_address: geo.ip,
      country: geo.country,
      city: geo.city,
      region: geo.region,
      latitude: geo.latitude,
      longitude: geo.longitude,
      // If your table adds extra columns later (e.g., path/meta), you can include them here.
      // path: params.path ?? null,
      action_meta: params.meta ?? null,
    })

    const { error } = await supabase.from('song_user_visits').insert({
      user_id: userId,
      user_email: userEmail,
      points,
      generator_num,
      action_type: actionType,
      ip_address: geo.ip,
      country: geo.country,
      city: geo.city,
      region: geo.region,
      latitude: geo.latitude,
      longitude: geo.longitude,
      // If your table adds extra columns later (e.g., path/meta), you can include them here.
      // path: params.path ?? null,
    })

    if (error) throw error
    return { success: true }
  } catch (error) {
    // Swallow errors in service to avoid breaking primary flows; log useful fields.
    const err: any = error
    console.warn('trackVisit error:', {
      message: err?.message,
      details: err?.details,
      hint: err?.hint,
      code: err?.code,
    })
    return { success: false, error }
  }
}
