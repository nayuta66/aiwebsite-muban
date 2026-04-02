import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const startDateStr = searchParams.get('startDate')
    const endDateStr = searchParams.get('endDate')

    if (!startDateStr || !endDateStr) {
      return NextResponse.json(
        { error: '缺少 startDate 或 endDate 参数' },
        { status: 400 }
      )
    }

    const startDate = new Date(startDateStr)
    startDate.setHours(0, 0, 0, 0)

    const endDate = new Date(endDateStr)
    endDate.setHours(23, 59, 59, 999)

    // 直接使用数据库时间范围，不做转换
    // 获取在时间段内注册的用户，按来源分类
    const { data: users, error: usersError } = await supabase
      .from('song_user')
      .select('id, register_source, created_at')
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString())
      .limit(10000)  // 移除 Supabase 默认限制

    if (usersError) throw usersError

    // 按来源分组注册用户
    const sourceUserMap = new Map<string, Set<number>>()

    users?.forEach((user: any) => {
      const source = user.register_source || 'unknown'
      if (!sourceUserMap.has(source)) {
        sourceUserMap.set(source, new Set())
      }
      sourceUserMap.get(source)!.add(user.id)
    })

    // 获取时间段内的所有付费订单
    const { data: orders, error: ordersError } = await supabase
      .from('song_order')
      .select('id, user_id, amount')
      .eq('status', 'paid')
      .gte('updated_at', startDate.toISOString())
      .lte('updated_at', endDate.toISOString())
      .limit(10000)  // 移除 Supabase 默认限制

    if (ordersError) throw ordersError

    // 按来源统计
    const sourceStats = new Map<string, {
      registered: number
      paidUsers: Set<number>
      totalAmount: number
    }>()

    // 初始化所有来源
    sourceUserMap.forEach((users, source) => {
      sourceStats.set(source, {
        registered: users.size,
        paidUsers: new Set(),
        totalAmount: 0,
      })
    })

    // 统计付费用户和金额
    orders?.forEach((order: any) => {
      // 找到该用户的来源
      const userSource = Array.from(sourceUserMap.entries()).find(([_, userIds]) =>
        userIds.has(order.user_id)
      )?.[0]

      if (userSource) {
        const stats = sourceStats.get(userSource)!
        stats.paidUsers.add(order.user_id)
        stats.totalAmount += parseFloat(order.amount)
      }
    })

    // 构建响应
    const sources = Array.from(sourceStats.entries()).map(([source, stats]) => {
      const paidUsersCount = stats.paidUsers.size
      const paymentRate = stats.registered > 0
        ? (paidUsersCount / stats.registered) * 100
        : 0

      return {
        source,
        registered: stats.registered,
        paidUsers: paidUsersCount,
        paymentRate: parseFloat(paymentRate.toFixed(2)),
        totalAmount: parseFloat(stats.totalAmount.toFixed(2)),
        avgAmount: paidUsersCount > 0
          ? parseFloat((stats.totalAmount / paidUsersCount).toFixed(2))
          : 0,
      }
    })

    return NextResponse.json({ sources })
  } catch (error) {
    console.error('Source analysis error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '获取数据失败' },
      { status: 500 }
    )
  }
}
