import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabaseClient'

export async function GET(
  req: Request,
  { params }: { params: { shareId: string } }
) {
  try {
    const { shareId } = params

    // 验证shareId格式（应该是UUID）
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(shareId)) {
      return NextResponse.json(
        { error: 'Invalid share ID format' },
        { status: 400 }
      )
    }

    // 查询分享详情
    const { data: shareData, error: queryError } = await supabase
      .from('song_share_send')
      .select(`
        id,
        share_title,
        recipient_name,
        custom_message,
        song_title,
        song_audio_url,
        song_image_url,
        song_tags,
        song_prompt,
        created_at,
        is_active
      `)
      .eq('share_url_id', shareId)
      .eq('is_active', true)
      .single()

    if (queryError || !shareData) {
      console.error('Database query error:', queryError)
      return NextResponse.json(
        { error: 'Share not found' },
        { status: 404 }
      )
    }

    // 返回分享详情
    return NextResponse.json({
      success: true,
      data: {
        shareTitle: shareData.share_title,
        recipientName: shareData.recipient_name,
        customMessage: shareData.custom_message,
        song: {
          title: shareData.song_title,
          audioUrl: shareData.song_audio_url,
          imageUrl: shareData.song_image_url,
          tags: shareData.song_tags,
          prompt: shareData.song_prompt,
        },
        createdAt: shareData.created_at,
      },
    })

  } catch (error) {
    console.error('Share fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}