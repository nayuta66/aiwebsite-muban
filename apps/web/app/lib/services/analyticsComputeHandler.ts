/**
 * 分析数据计算接口的业务逻辑处理
 */

export interface ComputeRequest {
  date?: string
  startDate?: string
  endDate?: string
}

export interface ComputeResponse {
  success: boolean
  message: string
  data?: any
  error?: string
  timestamp: string
}

/**
 * 验证日期格式
 */
export function validateDateFormat(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date)
}

/**
 * 验证请求参数
 */
export function validateParams(
  date?: string,
  startDate?: string,
  endDate?: string
): { valid: boolean; error?: string } {
  // 参数互斥检查
  const hasDate = !!date
  const hasStartDate = !!startDate
  const hasEndDate = !!endDate

  // 只能使用一种组合
  if (hasDate && (hasStartDate || hasEndDate)) {
    return { valid: false, error: 'date 和 startDate/endDate 不能同时使用' }
  }

  if ((hasStartDate && !hasEndDate) || (!hasStartDate && hasEndDate)) {
    return {
      valid: false,
      error: 'startDate 和 endDate 必须同时传入',
    }
  }

  // 验证日期格式
  if (date && !validateDateFormat(date)) {
    return { valid: false, error: 'date 格式错误，应为 YYYY-MM-DD' }
  }

  if (
    (startDate && !validateDateFormat(startDate)) ||
    (endDate && !validateDateFormat(endDate))
  ) {
    return {
      valid: false,
      error: 'startDate 或 endDate 格式错误，应为 YYYY-MM-DD',
    }
  }

  return { valid: true }
}

/**
 * 生成响应
 */
export function createResponse(
  success: boolean,
  message: string,
  data?: any,
  error?: string
): ComputeResponse {
  return {
    success,
    message,
    ...(data && { data }),
    ...(error && { error }),
    timestamp: new Date().toISOString(),
  }
}

/**
 * 获取帮助信息
 */
export function getHelpInfo() {
  return {
    message: '📊 分析数据计算接口',
    baseUrl: '/api/admin/analytics/compute-cron',
    description:
      '查询原始数据（song_user 和 song_order），计算聚合指标，保存到两个表（song_daily_analytics 和 song_daily_analytics_zh）',
    usage: [
      {
        description: '【默认】计算今天的数据（UTC）',
        method: 'POST',
        url: '/api/admin/analytics/compute-cron',
        example: 'curl -X POST http://localhost:3000/api/admin/analytics/compute-cron',
      },
      {
        description: '【单日期】计算指定日期的数据（UTC）',
        method: 'POST',
        url: '/api/admin/analytics/compute-cron?date=2026-01-06',
        example:
          'curl -X POST http://localhost:3000/api/admin/analytics/compute-cron?date=2026-01-06',
      },
      {
        description: '【日期范围】计算日期范围的所有数据（UTC）',
        method: 'POST',
        url: '/api/admin/analytics/compute-cron?startDate=2026-01-01&endDate=2026-01-07',
        example:
          'curl -X POST "http://localhost:3000/api/admin/analytics/compute-cron?startDate=2026-01-01&endDate=2026-01-07"',
      },
    ],
    notes: [
      '日期参数表示 UTC 时间，格式为 YYYY-MM-DD',
      '查询范围：UTC dateStr 00:00:00 ~ 次日 00:00:00',
      '数据自动保存到两个表：song_daily_analytics 和 song_daily_analytics_zh',
      '对于中国时区，UTC 2026-01-06 对应中国时间的 2026-01-05 16:00 ~ 2026-01-06 16:00',
    ],
    computed_fields: [
      'registered_count - 新注册用户数',
      'created_orders_count - 订单总数',
      'paid_orders_count - 付费订单数',
      'pending_orders_count - 待支付订单数',
      'total_amount - 已付款金额',
      'pending_amount - 待支付金额',
      'total_paid_users_count - 付费用户总数（去重）',
    ],
  }
}
