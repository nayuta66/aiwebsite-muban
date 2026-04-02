import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'
import {
  validateParams,
  createResponse,
  getHelpInfo,
} from '@/lib/services/analyticsComputeHandler'

/**
 * ============================================================================
 * 分析数据计算接口（外部调用）
 * ============================================================================
 *
 * POST /api/admin/analytics/compute-cron
 *
 * 参数：
 *   - date: 单个日期（YYYY-MM-DD）
 *   - startDate: 日期范围开始（YYYY-MM-DD）
 *   - endDate: 日期范围结束（YYYY-MM-DD）
 *
 * 说明：
 *   - date 参数表示 UTC 时间的日期
 *   - 自动保存到两个表（song_daily_analytics 和 song_daily_analytics_zh）
 *
 * ============================================================================
 */

interface DailyStats {
  date: string
  registered_count: number
  created_orders_count: number
  paid_orders_count: number
  pending_orders_count: number
  new_paid_users_count: number
  repeat_paid_users_count: number
  total_paid_users_count: number
  new_subscription_users_count: number
  subscription_renewal_users_count: number
  total_subscription_users_count: number
  total_amount: number
  pending_amount: number
}

/**
 * 计算指定 UTC 日期的分析数据
 */
async function computeByDate(dateStr: string): Promise<DailyStats> {
  try {
    console.log(`📊 Computing analytics for UTC date: ${dateStr}`)

    // 构建查询范围（UTC）
    const startDate = `${dateStr} 00:00:00+00:00`
    const nextDate = new Date(dateStr)
    nextDate.setDate(nextDate.getDate() + 1)
    const endDate = `${nextDate.toISOString().split('T')[0]} 00:00:00+00:00`

    console.log(`Query range (UTC): ${startDate} ~ ${endDate}`)

    // 查询用户数据
    const { data: users, error: usersError } = await supabase
      .from('song_user')
      .select('id')
      .gte('created_at', startDate)
      .lt('created_at', endDate)
      .limit(10000)

    console.log('users', users)
    console.log('userslength', users?.length)

    if (usersError) throw usersError

    // 查询订单数据（改为 song_user_order）
    const { data: orders, error: ordersError } = await supabase
      .from('song_user_order')
      .select('id, customer_email, amount, order_status, ipn_type, update_time')
      .gte('update_time', startDate)
      .lt('update_time', endDate)
      .limit(10000)

    if (ordersError) throw ordersError

    console.log('orders', orders)
    console.log('orderslength', orders?.length)

    // 聚合计算
    const stats: DailyStats = {
      date: dateStr,
      registered_count: users?.length || 0,
      created_orders_count: orders?.length || 0,
      paid_orders_count: 0,
      pending_orders_count: 0,
      new_paid_users_count: 0,
      repeat_paid_users_count: 0,
      total_paid_users_count: 0,
      new_subscription_users_count: 0,
      subscription_renewal_users_count: 0,
      total_subscription_users_count: 0,
      total_amount: 0,
      pending_amount: 0,
    }

    // 统计订单和付费用户（按 ipn_type 区分）
    const newSubscriptionUserSet = new Set<string>()
    const renewalSubscriptionUserSet = new Set<string>()

    orders?.forEach((order: any) => {
      // 按 ipn_type 判断（1=新订阅，6=续订）
      if (order.ipn_type === 1) {
        stats.paid_orders_count += 1
        stats.total_amount += parseFloat(String(order.amount || 0))
        newSubscriptionUserSet.add(order.customer_email)
      } else if (order.ipn_type === 6) {
        stats.pending_orders_count += 1
        stats.pending_amount += parseFloat(String(order.amount || 0))
        renewalSubscriptionUserSet.add(order.customer_email)
      }
    })

    stats.new_subscription_users_count = newSubscriptionUserSet.size
    stats.subscription_renewal_users_count = renewalSubscriptionUserSet.size
    stats.total_subscription_users_count = new Set([
      ...newSubscriptionUserSet,
      ...renewalSubscriptionUserSet,
    ]).size

    // 暂时设为 0，需要查询历史数据来区分新用户和重复用户
    stats.new_paid_users_count = 0
    stats.repeat_paid_users_count = 0
    stats.total_paid_users_count = stats.total_subscription_users_count

    console.log(`✅ Computed stats:`, stats)
    return stats
  } catch (error) {
    console.error('computeByDate error:', error)
    throw error
  }
}

/**
 * 保存分析数据到两个表
 */
async function saveBothTables(stats: DailyStats): Promise<void> {
  try {
    const record = {
      date: stats.date,
      registered_count: stats.registered_count,
      created_orders_count: stats.created_orders_count,
      paid_orders_count: stats.paid_orders_count,
      pending_orders_count: stats.pending_orders_count,
      new_paid_users_count: stats.new_paid_users_count,
      repeat_paid_users_count: stats.repeat_paid_users_count,
      total_paid_users_count: stats.total_paid_users_count,
      new_subscription_users_count: stats.new_subscription_users_count,
      subscription_renewal_users_count: stats.subscription_renewal_users_count,
      total_subscription_users_count: stats.total_subscription_users_count,
      total_amount: stats.total_amount,
      pending_amount: stats.pending_amount,
      updated_at: new Date().toISOString(),
    }

    console.log(
      `💾 Saving to song_daily_analytics and song_daily_analytics_zh...`
    )

    // 保存到 UTC 表
    const { error: utcError } = await supabase
      .from('song_daily_analytics')
      .upsert(record, { onConflict: 'date' })

    if (utcError) throw utcError

    // 保存到中国时区表
    const { error: zhError } = await supabase
      .from('song_daily_analytics_zh')
      .upsert(record, { onConflict: 'date' })

    if (zhError) throw zhError

    console.log(`✅ Saved successfully to both tables`)
  } catch (error) {
    console.error('saveBothTables error:', error)
    throw error
  }
}

/**
 * 计算并保存今天的数据（UTC）
 */
async function computeAndSaveToday(): Promise<void> {
  try {
    const today = new Date().toISOString().split('T')[0]
    const stats = await computeByDate(today)
    await saveBothTables(stats)
  } catch (error) {
    console.error('computeAndSaveToday error:', error)
    throw error
  }
}

/**
 * 计算并保存指定日期范围的数据
 */
async function computeAndSaveDateRange(
  startDateStr: string,
  endDateStr: string
): Promise<void> {
  try {
    console.log(
      `📊 Computing analytics for range: ${startDateStr} ~ ${endDateStr}`
    )

    let currentDate = new Date(startDateStr)
    const endDate = new Date(endDateStr)

    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().split('T')[0]
      const stats = await computeByDate(dateStr)
      await saveBothTables(stats)

      // 下一天
      currentDate.setDate(currentDate.getDate() + 1)
    }

    console.log(
      `✅ Completed computing for range: ${startDateStr} ~ ${endDateStr}`
    )
  } catch (error) {
    console.error('computeAndSaveDateRange error:', error)
    throw error
  }
}

/**
 * POST 处理请求
 */
export async function POST(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const date = searchParams.get('date') || undefined
    const startDate = searchParams.get('startDate') || undefined
    const endDate = searchParams.get('endDate') || undefined

    console.log(
      `📊 [Analytics Compute] date=${date}, startDate=${startDate}, endDate=${endDate}`
    )

    // 验证参数
    const validation = validateParams(date, startDate, endDate)
    if (!validation.valid) {
      return NextResponse.json(
        createResponse(
          false,
          'Parameter validation failed',
          undefined,
          validation.error
        ),
        { status: 400 }
      )
    }

    // 【情况1】默认：不传日期，计算今天
    if (!date && !startDate && !endDate) {
      await computeAndSaveToday()
      return NextResponse.json(
        createResponse(true, '✅ Analytics computed for today (both tables)'),
        { status: 200 }
      )
    }

    // 【情况2】传入单个日期
    if (date) {
      const stats = await computeByDate(date)
      await saveBothTables(stats)

      return NextResponse.json(
        createResponse(
          true,
          `✅ Analytics computed for ${date} (both tables)`,
          stats
        ),
        { status: 200 }
      )
    }

    // 【情况3】传入日期范围
    if (startDate && endDate) {
      await computeAndSaveDateRange(startDate, endDate)

      return NextResponse.json(
        createResponse(
          true,
          `✅ Analytics computed for range ${startDate} ~ ${endDate} (both tables)`,
          { startDate, endDate }
        ),
        { status: 200 }
      )
    }

    // 应该不会到这里，但以防万一
    return NextResponse.json(
      createResponse(false, 'Unknown error', undefined, 'Unexpected state'),
      { status: 500 }
    )
  } catch (error) {
    console.error('Analytics compute error:', error)
    return NextResponse.json(
      createResponse(
        false,
        'Computation failed',
        undefined,
        error instanceof Error ? error.message : 'Unknown error'
      ),
      { status: 500 }
    )
  }
}

/**
 * GET 返回帮助信息
 */
export async function GET() {
  return NextResponse.json(getHelpInfo(), { status: 200 })
}
