import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'

export async function POST(req: Request) {
  try {
    // 解析请求体数据
    const body = await req.json()

    // 验证必填字段
    const {
      songClipId,
      songTitle,
      songAudioUrl,
      songImageUrl,
      songTags,
      songPrompt,
      recipientName,
      customMessage,
      shareTitle,
    } = body

    // 获取用户信息（从cookie或header中获取）
    const userEmail =
      req.headers.get('user-email') || req.headers.get('x-user-email')

    // 如果没有从header获取到，尝试从cookie解析
    const cookies = req.headers.get('cookie')
    let userId = userEmail

    if (!userId && cookies) {
      const userEmailMatch = cookies.match(/userEmail=([^;]+)/)
      if (userEmailMatch) {
        userId = decodeURIComponent(userEmailMatch[1])
      }
    }

    // 验证用户ID
    if (!userId) {
      return NextResponse.json(
        { error: 'User not authenticated' },
        { status: 401 }
      )
    }

    // 验证必填字段
    if (
      !songClipId ||
      !songTitle ||
      !songAudioUrl ||
      !recipientName ||
      !customMessage ||
      !shareTitle
    ) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // 插入分享数据到数据库
    const { data: shareData, error: insertError } = await supabase
      .from('song_share_send')
      .insert({
        user_id: userId,
        song_clip_id: songClipId,
        song_title: songTitle,
        song_audio_url: songAudioUrl,
        song_image_url: songImageUrl || null,
        song_tags: songTags || null,
        song_prompt: songPrompt || null,
        recipient_name: recipientName,
        custom_message: customMessage,
        share_title: shareTitle,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (insertError) {
      console.error('Database insert error:', insertError)
      return NextResponse.json(
        { error: 'Failed to create share' },
        { status: 500 }
      )
    }

    // 构建分享URL
    const shareUrl = `${
      req.headers.get('origin') || 'https://www.sass-ai-template.ai'
    }/send-the-song/${shareData.share_url_id}`

    // 返回成功响应
    return NextResponse.json({
      success: true,
      data: {
        id: shareData.id,
        shareUrlId: shareData.share_url_id,
        shareUrl: shareUrl,
      },
    })
  } catch (error) {
    console.error('Share creation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
