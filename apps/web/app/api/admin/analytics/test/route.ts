import { NextRequest, NextResponse } from 'next/server'
import { DailyAnalyticsService } from '@/lib/services/dailyAnalyticsService'
import { supabase } from '@/lib/supabaseClient'

/**
 * ============================================================================
 * DailyAnalyticsService 测试接口
 * ============================================================================
 *
 * 用于测试 DailyAnalyticsService 的各种功能
 * 支持单字段更新、批量更新、数据查询等
 *
 * ============================================================================
 * 文档: 支持的查询参数和请求体
 * ============================================================================
 *
 * 查询参数:
 *   - action: 操作类型 (increment | incrementBatch | query)
 *   - date: 统计日期，可选 (YYYY-MM-DD 格式，不传默认为今天)
 *
 * 请求体 (JSON):
 *   - field: 字段名 (当 action=increment 时使用)
 *   - value: 增加的值 (当 action=increment 时使用)
 *   - updates: 更新对象 (当 action=incrementBatch 时使用)
 *
 * ============================================================================
 */

interface IncrementRequest {
  field: string
  value: number
}

interface IncrementBatchRequest {
  updates: Record<string, number>
}

interface QueryRequest {
  includeZh?: boolean
}

export async function POST(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const action = searchParams.get('action') || 'increment'
    const dateStr = searchParams.get('date')

    const date = dateStr ? new Date(dateStr) : undefined
    const body = await request.json()

    // 【操作1】单字段增量更新
    if (action === 'increment') {
      const { field, value } = body as IncrementRequest

      if (!field || value === undefined) {
        return NextResponse.json(
          { error: '缺少 field 或 value 参数' },
          { status: 400 }
        )
      }

      await DailyAnalyticsService.increment(field, value, date)

      return NextResponse.json(
        {
          success: true,
          action: 'increment',
          field,
          value,
          date: date || new Date(),
          message: `成功更新字段 ${field}，增加值 ${value}`,
        },
        { status: 200 }
      )
    }

    // 【操作2】批量更新多个字段
    if (action === 'incrementBatch') {
      const { updates } = body as IncrementBatchRequest

      if (!updates || Object.keys(updates).length === 0) {
        return NextResponse.json(
          { error: '缺少 updates 参数或为空对象' },
          { status: 400 }
        )
      }

      await DailyAnalyticsService.incrementBatch(updates, date)

      return NextResponse.json(
        {
          success: true,
          action: 'incrementBatch',
          updates,
          date: date || new Date(),
          message: `成功批量更新 ${Object.keys(updates).length} 个字段`,
        },
        { status: 200 }
      )
    }

    // 【操作3】查询指定日期的数据
    if (action === 'query') {
      const { includeZh } = body as QueryRequest

      const queryDate = date || new Date()
      const dateKey = queryDate.toISOString().split('T')[0]

      // 查询 UTC 表
      const { data: utcData, error: utcError } = await supabase
        .from('song_daily_analytics')
        .select('*')
        .eq('date', dateKey)
        .single()

      if (utcError && utcError.code !== 'PGRST116') {
        throw utcError
      }

      const response: any = {
        success: true,
        action: 'query',
        date: dateKey,
        timezone: 'UTC',
        data: utcData || null,
      }

      // 查询中国时区表（如果需要）
      if (includeZh) {
        const chinaTime = new Date(queryDate.getTime() + 8 * 60 * 60 * 1000)
        const chinaDateKey = chinaTime.toISOString().split('T')[0]

        const { data: zhData, error: zhError } = await supabase
          .from('song_daily_analytics_zh')
          .select('*')
          .eq('date', chinaDateKey)
          .single()

        if (zhError && zhError.code !== 'PGRST116') {
          throw zhError
        }

        response.dataBothTimezone = {
          utc: {
            date: dateKey,
            data: utcData || null,
          },
          china: {
            date: chinaDateKey,
            data: zhData || null,
          },
        }
      }

      return NextResponse.json(response, { status: 200 })
    }

    // 不支持的操作
    return NextResponse.json(
      {
        error: '不支持的 action 参数',
        supportedActions: ['increment', 'incrementBatch', 'query'],
      },
      { status: 400 }
    )
  } catch (error) {
    console.error('Test API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '操作失败' },
      { status: 500 }
    )
  }
}

// 支持 GET 请求获取帮助信息
export async function GET() {
  return NextResponse.json({
    message: '欢迎使用 DailyAnalyticsService 测试接口',
    endpoint: '/api/admin/analytics/test',
    methods: ['POST'],
    supportedActions: [
      {
        action: 'increment',
        description: '单字段增量更新',
        method: 'POST',
        queryParams: {
          action: 'increment',
          date: '(可选) YYYY-MM-DD 格式的日期',
        },
        body: {
          field: '字段名称',
          value: '增加的数值',
        },
      },
      {
        action: 'incrementBatch',
        description: '批量更新多个字段',
        method: 'POST',
        queryParams: {
          action: 'incrementBatch',
          date: '(可选) YYYY-MM-DD 格式的日期',
        },
        body: {
          updates: {
            field1: 'value1',
            field2: 'value2',
          },
        },
      },
      {
        action: 'query',
        description: '查询指定日期的数据',
        method: 'POST',
        queryParams: {
          action: 'query',
          date: '(可选) YYYY-MM-DD 格式的日期',
        },
        body: {
          includeZh: 'boolean (可选) 是否同时查询中国时区数据',
        },
      },
    ],
    availableFields: [
      'registered_count',
      'created_orders_count',
      'paid_orders_count',
      'pending_orders_count',
      'new_paid_users_count',
      'repeat_paid_users_count',
      'total_paid_users_count',
      'new_subscription_users_count',
      'subscription_renewal_users_count',
      'total_subscription_users_count',
      'total_amount',
      'pending_amount',
    ],
  })
}
