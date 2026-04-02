/**
 * 订阅召回接口
 *
 * 功能: 向有待支付订单但未完成付款的用户发送召回邮件
 *
 * 业务逻辑:
 * 1. 查询10分钟前创建的待支付/已支付订单
 * 2. 按邮箱分组,过滤掉已有付费订单的用户
 * 3. 排除已经发送过召回邮件的用户
 * 4. 选择每个用户最新的待支付订单
 * 5. 查询会员等级信息,发送召回邮件
 * 6. 记录已发送的邮箱,防止重复发送
 *
 * 召回策略:
 * - 只召回完全没有付费记录的用户
 * - 每个用户只发送一次召回邮件
 * - 邮件内容包含双倍订阅时长的优惠信息
 *
 * @route POST /api/subscription/recall
 * @returns {Object} 返回发送统计信息
 */
// apps/web/app/api/subscription/recall/route.ts
import { NextResponse } from 'next/server'
import { supabase } from '../../../lib/supabaseClient'
import { sendEmail } from 'mail'

export async function POST(request: Request) {
  try {
    // 计算时间范围: 只召回15-20分钟前创建的订单
    // - 下限(15分钟): 避免用户刚创建订单就收到召回邮件
    // - 上限(10分钟): 确保召回邮件的时效性,避免等待太久
    const now = new Date()
    const tenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000) // 15分钟前
    const fifteenMinutesAgo = new Date(now.getTime() - 20 * 60 * 1000) // 20分钟前

    console.log('Subscription recall job started at:', now.toISOString())
    console.log(
      'Checking orders created between:',
      fifteenMinutesAgo.toISOString(),
      'and',
      tenMinutesAgo.toISOString()
    )

    // ========================================
    // Step 1: 查询符合条件的订单
    // ========================================
    // 查询最近100个订单,同时包含待支付(pending)和已支付(paid)状态
    // - 包含 paid 是为了后续过滤:如果用户有任何已支付订单,则不发送召回邮件
    // - 时间条件: 10分钟前 < 创建时间 < 15分钟前 (精确的时间窗口)
    // - 排序: 按创建时间倒序,优先处理最新的订单
    // - 限制: 每次最多处理100个订单,避免一次性负载过大
    const { data: allOrders, error: ordersError } = await supabase
      .from('song_order')
      .select('id, email, user_id, product_id, status, created_at')
      .in('status', ['pending', 'paid']) // 同时查询待支付和已支付订单
      .lt('created_at', tenMinutesAgo.toISOString()) // 创建时间 < 10分钟前
      .gt('created_at', fifteenMinutesAgo.toISOString()) // 创建时间 > 15分钟前
      .order('created_at', { ascending: false }) // 按创建时间倒序
      .limit(100) // 限制查询数量

    // 数据库查询错误处理
    if (ordersError) {
      console.error('Error fetching orders:', ordersError)
      throw ordersError
    }

    // 如果没有符合条件的订单,直接返回
    if (!allOrders || allOrders.length === 0) {
      console.log('No orders found')
      return NextResponse.json({
        success: true,
        data: {
          processed: 0,
          sent: 0,
          failed: 0,
          errors: [],
        },
      })
    }

    console.log(`Found ${allOrders.length} orders (pending + paid)`)

    // ========================================
    // Step 2: 按邮箱分组并过滤已付费用户
    // ========================================
    // 核心召回逻辑:只向完全没有付费记录的用户发送召回邮件
    // 原因: 如果用户已经有付费订单,说明已经完成转化,不需要召回

    // 2.1 按邮箱分组:将同一用户的所有订单放在一起
    const emailToOrdersMap = new Map<string, typeof allOrders>()

    for (const order of allOrders) {
      if (!emailToOrdersMap.has(order.email)) {
        emailToOrdersMap.set(order.email, [])
      }
      emailToOrdersMap.get(order.email)!.push(order)
    }

    console.log(`Found ${emailToOrdersMap.size} unique emails`)

    // 2.2 过滤逻辑:排除已有任何已支付订单的用户
    // 只保留完全没有付费记录的用户
    let eligibleEmails: string[] = []
    for (const [email, orders] of emailToOrdersMap.entries()) {
      const hasPaidOrder = orders.some((order) => order.status === 'paid')
      if (!hasPaidOrder) {
        // 如果用户没有任何已支付订单,才加入召回列表
        eligibleEmails.push(email)
      }
    }

    console.log(
      `${eligibleEmails.length} emails have no paid orders (eligible for recall)`
    )

    // return NextResponse.json({
    //   success: true,
    //   data: {
    //     eligibleEmails,
    //   },
    // })

    // 如果所有用户都已经有付费订单,无需发送
    if (eligibleEmails.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          processed: 0,
          sent: 0,
          failed: 0,
          errors: [],
        },
      })
    }

    // ========================================
    // Step 3: 查询已发送记录,避免重复发送
    // ========================================
    // 从 song_subscription_recall_emails 表查询已经发送过召回邮件的邮箱
    // 防止对同一用户多次发送骚扰邮件
    const { data: sentEmails, error: sentEmailsError } = await supabase
      .from('song_subscription_recall_emails')
      .select('user_email')

    if (sentEmailsError) {
      console.error('Error fetching sent emails:', sentEmailsError)
      throw sentEmailsError
    }

    // 使用 Set 数据结构存储已发送邮箱,便于快速查询(O(1)时间复杂度)
    const sentEmailSet = new Set(
      sentEmails?.map((record) => record.user_email) || []
    )

    console.log(
      `${sentEmailSet.size} emails have already received recall emails`
    )

    // ========================================
    // Step 4: 最终过滤 - 排除已发送的邮箱
    // ========================================
    // 从符合召回条件的邮箱中,剔除已经发送过的邮箱
    // 确保每个用户只收到一次召回邮件
    const emailsToProcess = eligibleEmails.filter(
      (email) => !sentEmailSet.has(email)
    )

    console.log(`${emailsToProcess.length} emails to process after filtering`)

    // 如果所有符合条件的邮箱都已发送过,无需继续
    if (emailsToProcess.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          processed: 0,
          sent: 0,
          failed: 0,
          errors: [],
        },
      })
    }

    // ========================================
    // Step 5: 选择每个用户最新的待支付订单
    // ========================================
    // 为什么选择最新订单:
    // 1. 用户可能有多个待支付订单
    // 2. 只召回最新的一个,避免用户困惑
    // 3. 最新订单更能反映用户当前意图
    const ordersToSend: typeof allOrders = []
    for (const email of emailsToProcess) {
      const userOrders = emailToOrdersMap.get(email)!
      // 从该用户的所有订单中,筛选出待支付订单
      const pendingOrders = userOrders.filter(
        (order) => order.status === 'pending'
      )

      if (pendingOrders.length > 0) {
        // 按创建时间倒序排序,选择最新的待支付订单
        pendingOrders.sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )
        ordersToSend.push(pendingOrders[0]) // 只取最新的一个
      }
    }

    console.log(`${ordersToSend.length} orders ready to send emails`)

    // 初始化统计计数器
    let sentCount = 0
    let failedCount = 0
    const errors: string[] = []

    // ========================================
    // Step 6: 发送召回邮件
    // ========================================
    // 逐个订单发送邮件,并记录发送结果
    for (const order of ordersToSend) {
      try {
        // 6.1 生成支付页面URL
        // 用户点击邮件中的按钮会跳转到这个页面完成支付
        const checkoutUrl = `https://www.sass-ai-template.ai/pricing`

        // 6.2 发送召回邮件
        // 使用 subscriptionRecall 模板,包含双倍订阅时长优惠信息
        const emailSent = await sendEmail({
          to: order.email,
          // to: 'faith1314666@gmail.com',
          templateId: 'subscriptionRecall', // 召回邮件模板
          context: {
            checkoutUrl: checkoutUrl, // 支付链接
          },
          locale: 'en', // 邮件语言:英文
        })

        if (emailSent) {
          // 6.3 邮件发送成功 - 记录到数据库
          // 将该邮箱记录到 song_subscription_recall_emails 表
          // 防止下次再发送给同一用户
          const { error: insertError } = await supabase
            .from('song_subscription_recall_emails')
            .insert({
              user_email: order.email,
              created_at: new Date().toISOString(),
            })

          if (insertError) {
            // 如果记录失败,只记录错误但不影响统计
            // 因为邮件已经成功发送
            console.error(
              `Error recording sent email for ${order.email}:`,
              insertError
            )
          }

          sentCount++
          console.log(`Successfully sent recall email to ${order.email}`)
        } else {
          // 6.4 邮件发送失败
          failedCount++
          errors.push(`Failed to send email to ${order.email}`)
          console.error(`Failed to send recall email to ${order.email}`)
        }
      } catch (error) {
        // 6.5 处理异常情况
        failedCount++
        const errorMessage = `Error processing order ${order.id}: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
        errors.push(errorMessage)
        console.error(errorMessage, error)
      }
    }

    console.log(
      `Subscription recall job completed. Sent: ${sentCount}, Failed: ${failedCount}`
    )

    // ========================================
    // 返回执行结果统计
    // ========================================
    return NextResponse.json({
      success: true,
      data: {
        processed: ordersToSend.length, // 处理的订单总数
        sent: sentCount, // 成功发送的邮件数
        failed: failedCount, // 失败的邮件数
        errors: errors.length > 0 ? errors : undefined, // 错误信息列表(如果有)
      },
    })
  } catch (error) {
    // ========================================
    // 全局异常处理
    // ========================================
    // 捕获任何未预期的错误,防止接口崩溃
    console.error('Subscription recall job error:', error)
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to process subscription recalls',
      },
      { status: 500 }
    )
  }
}
