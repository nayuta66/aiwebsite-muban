import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'

export async function GET(req: Request) {
  try {
    // 从URL参数或cookie获取用户ID
    const url = new URL(req.url)
    let userId = url.searchParams.get('user_id')

    // 如果URL参数中没有user_id，尝试从cookie获取
    if (!userId) {
      const cookies = req.headers.get('cookie')
      if (cookies) {
        const userEmailMatch = cookies.match(/userEmail=([^;]+)/)
        if (userEmailMatch) {
          userId = decodeURIComponent(userEmailMatch[1])
        }
      }
    }

    // 验证用户ID
    if (!userId) {
      return NextResponse.json(
        { error: 'User not authenticated' },
        { status: 401 }
      )
    }

    // 查询用户的分享历史
    const { data: shareHistory, error: queryError } = await supabase
      .from('song_share_send')
      .select(
        `
        id,
        share_title,
        recipient_name,
        share_url_id,
        song_title,
        song_image_url,
        created_at,
        is_active
      `
      )
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })

    if (queryError) {
      console.error('Database query error:', queryError)
      return NextResponse.json(
        { error: 'Failed to fetch share history' },
        { status: 500 }
      )
    }

    // 处理分享URL
    const baseUrl =
      req.headers.get('origin') || 'https://www.sass-ai-template.ai'
    const processedHistory = shareHistory.map((share) => ({
      ...share,
      shareUrl: `${baseUrl}/send-the-song/${share.share_url_id}`,
    }))

    // 返回响应
    return NextResponse.json({
      success: true,
      data: {
        totalCount: shareHistory.length,
        shares: processedHistory,
      },
    })
  } catch (error) {
    console.error('Share history fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
