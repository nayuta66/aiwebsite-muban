import { headers } from 'next/headers'
import { supabase } from '../../../apps/web/app/lib/supabaseClient'

function getClientIpFromHeaders(h: Headers): string | null {
  const xff = h.get('x-forwarded-for')
  if (xff) {
    const first = xff.split(',')[0]?.trim()
    if (first) return first
  }
  const cf = h.get('cf-connecting-ip')
  if (cf) return cf
  const xRealIp = h.get('x-real-ip')
  if (xRealIp) return xRealIp
  const vercelFwd = h.get('x-vercel-forwarded-for')
  if (vercelFwd) return vercelFwd.split(',')[0]?.trim() || null
  return null
}

export async function resolveInitialPointsAndLog(email: string): Promise<{
  points: number
  ip: string | null
}> {
  // 从当前请求上下文读取头部，提取客户端 IP
  const h = await headers()
  const ip = getClientIpFromHeaders(h)
  const country = h.get('x-vercel-ip-country') || ''

  if (!ip) {
    // 无法识别 IP 时，不发放首奖，也不写入日志
    return { points: 0, ip: null }
  }

  // 先尝试插入 is_first=true；若唯一约束冲突，则插入 is_first=false
  try {
    const { error } = await supabase
      .from('song_signup_ip_log')
      .insert([{ ip, email, is_first: true }])
      .select('id')
      .maybeSingle()

    if (error) {
      // 唯一约束冲突（该 IP 已有首奖）
      if ((error as any).code === '23505') {
        await supabase
          .from('song_signup_ip_log')
          .insert([{ ip, email, is_first: false }])
        return { points: 0, ip }
      }
      // 其他错误：降级为非首奖插入（尽力而为）
      await supabase
        .from('song_signup_ip_log')
        .insert([{ ip, email, is_first: false }])
      return { points: 0, ip }
    }

    // 插入 is_first=true 成功
    // 印度用户获得 5 积分，其他用户 8 积分
    const points = country === 'IN' ? 0 : 8
    return { points, ip }
  } catch (e) {
    // 非预期异常：谨慎降级
    try {
      await supabase
        .from('song_signup_ip_log')
        .insert([{ ip, email, is_first: false }])
    } catch {}
    return { points: 0, ip }
  }
}
