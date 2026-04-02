import { supabase } from '@/lib/supabaseClient'

/**
 * ============================================================================
 * 每日分析数据计算服务 (DailyAnalyticsComputeService)
 * ============================================================================
 *
 * 功能说明：
 * 通过查询 song_user 和 song_order 表的原始数据，计算每日分析指标。
 * 自动聚合和更新 song_daily_analytics 和 song_daily_analytics_zh 两个表。
 *
 * 时间规则：
 * - 输入 date='2026-01-06' 表示 UTC 时间的 2026-01-06
 * - 查询范围：UTC 2026-01-06 00:00:00 ~ 2026-01-07 00:00:00
 * - 对应中国时间：2026-01-05 16:00:00 ~ 2026-01-06 16:00:00（这就是中国的 2026-01-06）
 * - 保存到两个表：date='2026-01-06'
 *
 * ============================================================================
 */

interface DailyStats {
  date: string // YYYY-MM-DD
  registered_count: number
  created_orders_count: number
  paid_orders_count: number
  pending_orders_count: number
  total_amount: number
  pending_amount: number
  total_paid_users_count: number
}

interface User {
  id: number
  created_at: string
}

interface Order {
  id: number
  user_id: number
  amount: string | number
  status: string
  created_at: string
}

export class DailyAnalyticsComputeService {
  /**
   * 计算指定 UTC 日期的分析数据
   * 查询范围：UTC dateStr 00:00:00 ~ 次日 00:00:00
   *
   * @param dateStr UTC 日期（YYYY-MM-DD）
   * @returns 聚合后的分析数据
   */
  static async computeByDate(dateStr: string): Promise<DailyStats> {
    try {
      console.log(`📊 Computing analytics for UTC date: ${dateStr}`)

      // 构建查询范围（UTC）
      const startDate = `${dateStr} 00:00:00+00:00`
      const endDate = `${this.addDays(dateStr, 1)} 00:00:00+00:00`

      console.log(`Query range (UTC): ${startDate} ~ ${endDate}`)

      // 查询用户数据
      const { data: users, error: usersError } = await supabase
        .from('song_user')
        .select('id, created_at')
        .gte('created_at', startDate)
        .lt('created_at', endDate)
        .limit(10000)

      if (usersError) throw usersError

      // 查询订单数据
      const { data: orders, error: ordersError } = await supabase
        .from('song_order')
        .select('id, user_id, amount, status, created_at')
        .gte('created_at', startDate)
        .lt('created_at', endDate)
        .limit(10000)

      if (ordersError) throw ordersError

      // 聚合计算
      const stats: DailyStats = {
        date: dateStr,
        registered_count: users?.length || 0,
        created_orders_count: orders?.length || 0,
        paid_orders_count: 0,
        pending_orders_count: 0,
        total_amount: 0,
        pending_amount: 0,
        total_paid_users_count: 0,
      }

      // 统计订单和付费用户
      const paidUserSet = new Set<number>()

      orders?.forEach((order: Order) => {
        if (order.status === 'paid') {
          stats.paid_orders_count += 1
          stats.total_amount += parseFloat(String(order.amount || 0))
          paidUserSet.add(order.user_id)
        } else if (order.status === 'pending') {
          stats.pending_orders_count += 1
          stats.pending_amount += parseFloat(String(order.amount || 0))
        }
      })

      stats.total_paid_users_count = paidUserSet.size

      console.log(`✅ Computed stats:`, stats)
      return stats
    } catch (error) {
      console.error('computeByDate error:', error)
      throw error
    }
  }

  /**
   * 保存分析数据到两个表
   *
   * @param stats 分析数据
   */
  static async saveBothTables(stats: DailyStats): Promise<void> {
    try {
      const record = {
        date: stats.date,
        registered_count: stats.registered_count,
        created_orders_count: stats.created_orders_count,
        paid_orders_count: stats.paid_orders_count,
        pending_orders_count: stats.pending_orders_count,
        total_amount: stats.total_amount,
        pending_amount: stats.pending_amount,
        total_paid_users_count: stats.total_paid_users_count,
        updated_at: new Date().toISOString(),
      }

      console.log(`💾 Saving to song_daily_analytics and song_daily_analytics_zh...`)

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
  static async computeAndSaveToday(): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0]
      const stats = await this.computeByDate(today)
      await this.saveBothTables(stats)
    } catch (error) {
      console.error('computeAndSaveToday error:', error)
      throw error
    }
  }

  /**
   * 计算并保存指定日期范围的数据
   *
   * @param startDateStr 开始日期（YYYY-MM-DD）
   * @param endDateStr 结束日期（YYYY-MM-DD）
   */
  static async computeAndSaveDateRange(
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
        const stats = await this.computeByDate(dateStr)
        await this.saveBothTables(stats)

        // 下一天
        currentDate.setDate(currentDate.getDate() + 1)
      }

      console.log(`✅ Completed computing for range: ${startDateStr} ~ ${endDateStr}`)
    } catch (error) {
      console.error('computeAndSaveDateRange error:', error)
      throw error
    }
  }

  /**
   * 辅助函数：将日期加上指定天数
   */
  private static addDays(dateStr: string, days: number): string {
    const date = new Date(dateStr)
    date.setDate(date.getDate() + days)
    return date.toISOString().split('T')[0]
  }
}
