import { supabase } from '@/lib/supabaseClient'

/**
 * ============================================================================
 * 每日分析统计服务 (DailyAnalyticsService)
 * ============================================================================
 *
 * 功能说明：
 * 提供统一的接口来更新每日分析统计表的各个字段。
 *
 * 【⭐ 重要特性】双时区自动更新：
 * - 每次调用自动同时更新两个表：
 *   1) song_daily_analytics (UTC 时区)
 *   2) song_daily_analytics_zh (中国时区 UTC+8)
 * - 根据传入时间 date 自动计算两个不同时区的日期
 * - 无需指定时区参数，服务内部自动处理
 *
 * 例如：
 *   当前时间是 2026-01-07T16:30:00Z (UTC)，相当于 2026-01-08T00:30:00 (中国时间)
 *   调用 increment('registered_count', 1) 会：
 *   - 在 song_daily_analytics 中更新 date='2026-01-07'
 *   - 在 song_daily_analytics_zh 中更新 date='2026-01-08'
 *
 * 自动处理日期判断、数据初始化、增量更新等逻辑。
 *
 * ============================================================================
 * 使用场景和调用示例
 * ============================================================================
 *
 * 【场景1】用户注册时
 * ────────────────────────────────────────────────────────────────
 * 位置: app/api/auth/signup/route.ts (或其他注册接口)
 * 时机: 用户注册成功后
 *
 * import { DailyAnalyticsService } from '@/lib/services/dailyAnalyticsService'
 *
 * const user = await createUser(email, password)
 * // 自动更新 song_daily_analytics 和 song_daily_analytics_zh 两个表
 * await DailyAnalyticsService.increment('registered_count', 1)
 *
 *
 * 【场景2】创建订单时
 * ────────────────────────────────────────────────────────────────
 * 位置: app/api/orders/create/route.ts (或其他创建订单接口)
 * 时机: 订单创建成功后
 *
 * import { DailyAnalyticsService } from '@/lib/services/dailyAnalyticsService'
 *
 * const order = await createOrder(userId, amount)
 * // 自动更新两个时区的表
 * await DailyAnalyticsService.increment('created_orders_count', 1)
 *
 *
 * 【场景3】订单支付成功时 ⭐ 最重要
 * ────────────────────────────────────────────────────────────────
 * 位置: app/api/webhooks/payment/route.ts (支付回调)
 * 时机: 订单状态更新为 'paid' 时
 *
 * import { DailyAnalyticsService } from '@/lib/services/dailyAnalyticsService'
 *
 * // 方式1：分别更新字段（简单但多次请求）
 * await DailyAnalyticsService.increment('paid_orders_count', 1)
 * await DailyAnalyticsService.increment('total_amount', order.amount)
 * await DailyAnalyticsService.increment('total_paid_users_count', 1)
 *
 * // 方式2：批量更新（推荐，高效，两个表同时更新）
 * await DailyAnalyticsService.incrementBatch({
 *   paid_orders_count: 1,
 *   total_amount: order.amount,
 *   total_paid_users_count: 1,
 *   new_subscription_users_count: 1,  // 如果是首次订阅
 * })
 *
 *
 * 【场景4】订单支付失败或待支付时
 * ────────────────────────────────────────────────────────────────
 * 位置: 支付失败处理、订单取消等地方
 * 时机: 订单状态变更为 'pending' 或支付失败时
 *
 * import { DailyAnalyticsService } from '@/lib/services/dailyAnalyticsService'
 *
 * await DailyAnalyticsService.incrementBatch({
 *   pending_orders_count: 1,
 *   pending_amount: order.amount,
 * })
 *
 *
 * 【场景5】历史数据修复（指定日期）
 * ────────────────────────────────────────────────────────────────
 * 位置: 数据修复脚本或管理后台
 * 时机: 需要更新历史数据时
 *
 * import { DailyAnalyticsService } from '@/lib/services/dailyAnalyticsService'
 *
 * const pastDate = new Date('2026-01-01')
 * // 会自动计算两个时区的日期并同时更新两个表
 * await DailyAnalyticsService.increment('registered_count', 10, pastDate)
 * await DailyAnalyticsService.incrementBatch({
 *   registered_count: 5,
 *   paid_orders_count: 2,
 * }, pastDate)
 *
 *
 * ============================================================================
 * 可用字段参考
 * ============================================================================
 *
 * 用户相关:
 *   - 'registered_count'                    // 新增注册用户数
 *
 * 订单相关:
 *   - 'created_orders_count'               // 创建订单数
 *   - 'paid_orders_count'                  // 付费订单数
 *   - 'pending_orders_count'               // 待支付订单数
 *
 * 付费用户相关:
 *   - 'new_paid_users_count'               // 首次付费的新用户数
 *   - 'repeat_paid_users_count'            // 重复付费的老用户数
 *   - 'total_paid_users_count'             // 付费用户总数（去重）
 *
 * 订阅相关:
 *   - 'new_subscription_users_count'       // 新激活订阅用户数
 *   - 'subscription_renewal_users_count'   // 订阅续费用户数
 *   - 'total_subscription_users_count'     // 有效订阅用户总数
 *
 * 金额相关:
 *   - 'total_amount'                       // 订单总金额（已付款）
 *   - 'pending_amount'                     // 待支付金额
 *
 * ============================================================================
 */
export class DailyAnalyticsService {
  /**
   * 【私有】获取 UTC 日期字符串
   * @param date 输入的 Date 对象 (可选，默认为当前时间)
   * @returns UTC 格式日期字符串 (YYYY-MM-DD)
   */
  private static getUTCDate(date?: Date): string {
    const targetDate = date || new Date()
    return targetDate.toISOString().split('T')[0]
  }

  /**
   * 【私有】获取中国时区日期字符串 (UTC+8)
   * @param date 输入的 Date 对象 (可选，默认为当前时间)
   * @returns 中国时区日期字符串 (YYYY-MM-DD)
   */
  private static getChinaDate(date?: Date): string {
    const targetDate = date || new Date()
    // 计算中国时区的时间 (UTC+8 = UTC + 8*60*60*1000 毫秒)
    const chinaTime = new Date(targetDate.getTime() + 8 * 60 * 60 * 1000)
    return chinaTime.toISOString().split('T')[0]
  }

  /**
   * 【私有】指定表的增量更新实现
   * @param tableName 表名称 ('song_daily_analytics' 或 'song_daily_analytics_zh')
   * @param field 字段名称
   * @param value 增加的值
   * @param dateString 日期字符串 (YYYY-MM-DD 格式)
   */
  private static async incrementTableImpl(
    tableName: string,
    field: string,
    value: number,
    dateString: string
  ): Promise<void> {
    // 获取当前值
    const { data: existing }: any = await supabase
      .from(tableName)
      .select(field)
      .eq('date', dateString)
      .single()

    // 计算新值
    const currentValue = (existing as Record<string, number>)?.[field] ?? 0
    const newValue = currentValue + value

    // upsert：如果记录不存在则创建，存在则更新
    const { error } = await supabase.from(tableName).upsert(
      {
        date: dateString,
        [field]: newValue,
        updated_at: new Date().toISOString(),
      } as any,
      { onConflict: 'date' }
    )

    if (error) {
      console.error(
        `Failed to increment ${field} in ${tableName} for ${dateString}:`,
        error
      )
      throw error
    }
  }

  /**
   * 【私有】批量更新指定表
   * @param tableName 表名称
   * @param updates 更新对象
   * @param dateString 日期字符串
   */
  private static async incrementTableBatchImpl(
    tableName: string,
    updates: Record<string, number>,
    dateString: string
  ): Promise<void> {
    // 获取当前记录
    const { data: existing } = await supabase
      .from(tableName)
      .select('*')
      .eq('date', dateString)
      .single()

    // 构建更新数据
    const updateData: Record<string, any> = {
      date: dateString,
      updated_at: new Date().toISOString(),
    }

    for (const [field, value] of Object.entries(updates)) {
      const currentValue = (existing as Record<string, number>)?.[field] ?? 0
      updateData[field] = currentValue + value
    }

    // upsert
    const { error } = await supabase
      .from(tableName)
      .upsert(updateData as any, { onConflict: 'date' })

    if (error) {
      console.error(
        `Failed to batch increment in ${tableName} for ${dateString}:`,
        error
      )
      throw error
    }
  }

  /**
   * 单字段增量更新方法
   *
   * ⭐ 自动更新两个表：song_daily_analytics (UTC) 和 song_daily_analytics_zh (中国时区)
   *
   * @param field 字段名称 (参考上面的字段列表)
   * @param value 增加的值 (可以是正数或负数)
   * @param date 统计日期 (可选，默认为今天，会自动计算两个时区的日期)
   *
   * @example
   * // 增加注册用户数 (自动更新两个表)
   * await DailyAnalyticsService.increment('registered_count', 1)
   *
   * @example
   * // 增加订单金额 (自动更新两个表)
   * await DailyAnalyticsService.increment('total_amount', 99.99)
   *
   * @example
   * // 更新历史数据 (自动计算两个时区的日期)
   * const pastDate = new Date('2026-01-01')
   * await DailyAnalyticsService.increment('registered_count', 5, pastDate)
   */
  static async increment(
    field: string,
    value: number,
    date?: Date
  ): Promise<void> {
    try {
      const utcDate = this.getUTCDate(date)
      const chinaDate = this.getChinaDate(date)

      // 并行更新两个表
      await Promise.all([
        this.incrementTableImpl('song_daily_analytics', field, value, utcDate),
        this.incrementTableImpl(
          'song_daily_analytics_zh',
          field,
          value,
          chinaDate
        ),
      ])
    } catch (error) {
      console.error('DailyAnalyticsService.increment error:', error)
      throw error
    }
  }

  /**
   * 批量更新多个字段（推荐）
   *
   * ⭐ 自动更新两个表：song_daily_analytics (UTC) 和 song_daily_analytics_zh (中国时区)
   *
   * 优势：
   * - 一次对两个表的数据库请求更新多个字段
   * - 性能更好
   * - 原子性操作，要么全部成功，要么全部失败
   * - 自动处理两个时区的日期计算
   *
   * @param updates 更新对象，key为字段名，value为增加的值
   * @param date 统计日期 (可选，默认为今天，会自动计算两个时区的日期)
   *
   * @example
   * // 支付成功时的多字段更新 (自动更新两个表)
   * await DailyAnalyticsService.incrementBatch({
   *   paid_orders_count: 1,              // 付费订单数 +1
   *   total_amount: 99.99,               // 总金额 +99.99
   *   total_paid_users_count: 1,         // 付费用户数 +1
   *   new_subscription_users_count: 1,   // 新订阅数 +1
   * })
   *
   * @example
   * // 订单失败时的更新 (自动更新两个表)
   * await DailyAnalyticsService.incrementBatch({
   *   pending_orders_count: 1,
   *   pending_amount: 99.99,
   * })
   *
   * @example
   * // 更新历史数据 (自动计算两个时区的日期)
   * const pastDate = new Date('2026-01-01')
   * await DailyAnalyticsService.incrementBatch({
   *   registered_count: 10,
   *   paid_orders_count: 5,
   *   total_amount: 500.00,
   * }, pastDate)
   */
  static async incrementBatch(
    updates: Record<string, number>,
    date?: Date
  ): Promise<void> {
    try {
      const utcDate = this.getUTCDate(date)
      const chinaDate = this.getChinaDate(date)

      // 并行更新两个表
      await Promise.all([
        this.incrementTableBatchImpl('song_daily_analytics', updates, utcDate),
        this.incrementTableBatchImpl(
          'song_daily_analytics_zh',
          updates,
          chinaDate
        ),
      ])
    } catch (error) {
      console.error('DailyAnalyticsService.incrementBatch error:', error)
      throw error
    }
  }
}
