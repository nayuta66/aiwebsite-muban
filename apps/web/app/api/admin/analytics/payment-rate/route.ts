import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'

// 获取用户注册数（直接使用数据库时间）
async function getRegisteredUsers(
  startDate: Date,
  endDate: Date
): Promise<Map<string, number>> {
  const { data, error } = await supabase
    .from('song_user')
    .select('id, created_at')
    .gte('created_at', startDate.toISOString())
    .lte('created_at', endDate.toISOString())
    .limit(10000)  // 移除 Supabase 默认限制（通常是 1000）

  if (error) throw error

  const dateMap = new Map<string, number>()

  data?.forEach((user: any) => {
    // 直接使用数据库时间，不转换
    const dateKey = user.created_at.split('T')[0]
    dateMap.set(dateKey, (dateMap.get(dateKey) || 0) + 1)
  })

  return dateMap
}

// 获取付费订单（直接使用数据库时间）
async function getPaidOrders(
  startDate: Date,
  endDate: Date
): Promise<{ orders: any[]; userMap: Map<string, number> }> {
  const { data, error } = await supabase
    .from('song_order')
    .select('id, user_id, amount, created_at, updated_at, status')
    .eq('status', 'paid')
    .gte('updated_at', startDate.toISOString())
    .lte('updated_at', endDate.toISOString())
    .limit(10000)  // 移除 Supabase 默认限制

  if (error) throw error

  const dateMap = new Map<string, number>()
  const userSet = new Map<string, Set<number>>() // dateKey -> Set of user_ids

  data?.forEach((order: any) => {
    // 直接使用数据库时间，不转换
    const dateKey = order.updated_at.split('T')[0]

    dateMap.set(dateKey, (dateMap.get(dateKey) || 0) + 1)

    if (!userSet.has(dateKey)) {
      userSet.set(dateKey, new Set())
    }
    userSet.get(dateKey)!.add(order.user_id)
  })

  // 转换为按日期的付费用户数
  const paidUserMap = new Map<string, number>()
  userSet.forEach((userIds, dateKey) => {
    paidUserMap.set(dateKey, userIds.size)
  })

  return {
    orders: data || [],
    userMap: paidUserMap,
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const startDateStr = searchParams.get('startDate')
    const endDateStr = searchParams.get('endDate')
    const granularity = searchParams.get('granularity') || 'day' // day, week, month

    if (!startDateStr || !endDateStr) {
      return NextResponse.json(
        { error: '缺少 startDate 或 endDate 参数' },
        { status: 400 }
      )
    }

    // 将输入的日期字符串转换为完整的时间范围
    // 例：2026-01-04 → 2026-01-04T00:00:00.000Z 到 2026-01-04T23:59:59.999Z
    const startDate = new Date(startDateStr)
    startDate.setHours(0, 0, 0, 0)

    const endDate = new Date(endDateStr)
    endDate.setHours(23, 59, 59, 999)

    // 获取历史数据（用于环比）
    const daysDiff = Math.ceil(
      (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
    )
    const prevStartDate = new Date(startDate)
    prevStartDate.setDate(prevStartDate.getDate() - daysDiff)
    const prevEndDate = new Date(endDate)
    prevEndDate.setDate(prevEndDate.getDate() - daysDiff)

    // 获取当期数据
    const registeredCurrentMap = await getRegisteredUsers(startDate, endDate)
    const { orders: paidOrdersCurrent, userMap: paidUsersCurrentMap } =
      await getPaidOrders(startDate, endDate)

    // 获取上期数据（用于环比）
    const registeredPrevMap = await getRegisteredUsers(
      prevStartDate,
      prevEndDate
    )
    const { userMap: paidUsersPrevMap, orders: paidOrdersPrev } =
      await getPaidOrders(prevStartDate, prevEndDate)

    // 计算当期汇总数据
    const totalRegisteredCurrent = Array.from(
      registeredCurrentMap.values()
    ).reduce((a, b) => a + b, 0)
    const totalPaidUsersCurrent = new Set(
      paidOrdersCurrent.map((o: any) => o.user_id)
    ).size
    const paymentRateCurrent =
      totalRegisteredCurrent > 0
        ? (totalPaidUsersCurrent / totalRegisteredCurrent) * 100
        : 0
    const totalAmountCurrent = paidOrdersCurrent.reduce(
      (sum: number, o: any) => sum + parseFloat(o.amount),
      0
    )
    const avgAmountCurrent =
      totalPaidUsersCurrent > 0 ? totalAmountCurrent / totalPaidUsersCurrent : 0

    // 计算上期汇总数据
    const totalRegisteredPrev = Array.from(registeredPrevMap.values()).reduce(
      (a, b) => a + b,
      0
    )
    const totalPaidUsersPrev = new Set(
      paidOrdersPrev.map((o: any) => o.user_id)
    ).size
    const paymentRatePrev =
      totalRegisteredPrev > 0
        ? (totalPaidUsersPrev / totalRegisteredPrev) * 100
        : 0
    const totalAmountPrev = paidOrdersPrev.reduce(
      (sum: number, o: any) => sum + parseFloat(o.amount),
      0
    )

    // 计算环比增长率
    const registeredGrowth =
      totalRegisteredPrev > 0
        ? ((totalRegisteredCurrent - totalRegisteredPrev) /
            totalRegisteredPrev) *
          100
        : 0
    const paymentRateChange = paymentRateCurrent - paymentRatePrev
    const amountGrowth =
      totalAmountPrev > 0
        ? ((totalAmountCurrent - totalAmountPrev) / totalAmountPrev) * 100
        : 0

    // 生成时间序列数据
    const timeseriesMap = new Map<string, any>()
    let currentDate = new Date(startDate)

    while (currentDate <= endDate) {
      let dateKey: string

      if (granularity === 'week') {
        const weekStart = new Date(currentDate)
        const day = weekStart.getDay()
        const diff = weekStart.getDate() - day + (day === 0 ? -6 : 1)
        weekStart.setDate(diff)
        dateKey = weekStart.toISOString().split('T')[0]
      } else if (granularity === 'month') {
        const monthStart = new Date(
          currentDate.getFullYear(),
          currentDate.getMonth(),
          1
        )
        dateKey = monthStart.toISOString().split('T')[0]
      } else {
        dateKey = currentDate.toISOString().split('T')[0]
      }

      if (!timeseriesMap.has(dateKey)) {
        const registered = registeredCurrentMap.get(dateKey) || 0
        const paidUsers = paidUsersCurrentMap.get(dateKey) || 0
        const paidOrders = paidOrdersCurrent.filter((o: any) => {
          const oDateKey = o.updated_at.split('T')[0]
          return oDateKey === dateKey
        }).length

        const amount = paidOrdersCurrent
          .filter((o: any) => {
            const oDateKey = o.updated_at.split('T')[0]
            return oDateKey === dateKey
          })
          .reduce((sum: number, o: any) => sum + parseFloat(o.amount), 0)

        timeseriesMap.set(dateKey, {
          date: dateKey,
          registered,
          paidOrders,
          paidUsers,
          paymentRate: registered > 0 ? (paidUsers / registered) * 100 : 0,
          amount,
          avgAmount: paidUsers > 0 ? amount / paidUsers : 0,
        })
      }

      if (granularity === 'week') {
        currentDate.setDate(currentDate.getDate() + 7)
      } else if (granularity === 'month') {
        currentDate.setMonth(currentDate.getMonth() + 1)
      } else {
        currentDate.setDate(currentDate.getDate() + 1)
      }
    }

    const timeseries = Array.from(timeseriesMap.values()).sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    )

    return NextResponse.json({
      summary: {
        totalRegistered: totalRegisteredCurrent,
        totalPaidUsers: totalPaidUsersCurrent,
        paymentRate: parseFloat(paymentRateCurrent.toFixed(2)),
        totalAmount: parseFloat(totalAmountCurrent.toFixed(2)),
        avgAmount: parseFloat(avgAmountCurrent.toFixed(2)),
        comparison: {
          registeredGrowth: parseFloat(registeredGrowth.toFixed(2)),
          paymentRateChange: parseFloat(paymentRateChange.toFixed(2)),
          amountGrowth: parseFloat(amountGrowth.toFixed(2)),
        },
      },
      timeseries,
    })
  } catch (error) {
    console.error('Payment rate analytics error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '获取数据失败' },
      { status: 500 }
    )
  }
}
