import { NextResponse } from 'next/server'

const WECHAT_API_BASE = 'https://api.weixin.qq.com'
const TOKEN_CACHE_KEY = 'wechat_access_token'

interface TokenCache {
  accessToken: string
  expiresAt: number
}

async function getAccessToken() {
  const now = Date.now()

  // 暂时跳过缓存检查，每次都获取新token
  console.log(
    'Fetching new access token from WeChat API using stable_token (bypassing cache)'
  )

  // 使用推荐的 stable_token 接口
  const response = await fetch(`${WECHAT_API_BASE}/cgi-bin/stable_token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      grant_type: 'client_credential',
      appid: 'wx4bc26a99d6409922',
      secret: 'e2904109806e618d0e4fa0a963da010c',
      force_refresh: false, // 使用普通模式，避免强制刷新导致其他地方的token失效
    }),
  })

  const data = await response.json()

  if (data.errcode) {
    throw new Error(
      `WeChat API error-1: ${data.errmsg} (code: ${data.errcode})`
    )
  }

  // 计算过期时间（提前5分钟过期，确保安全）
  const expiresIn = data.expires_in || 7200 // 默认2小时
  const expiresAt = now + (expiresIn - 300) * 1000

  // 暂时跳过缓存，直接返回新token
  console.log('New access token obtained, skipping cache for now')

  return data.access_token
}

async function sendTemplateMessage(
  templateData: any,
  retryCount = 0
): Promise<any> {
  const accessToken = await getAccessToken()

  const response = await fetch(
    `${WECHAT_API_BASE}/cgi-bin/message/template/send?access_token=${accessToken}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(templateData),
    }
  )

  const data = await response.json()

  console.log('JSON.stringify(templateData)', JSON.stringify(templateData))

  // 如果是 access_token 过期错误且还没重试过，直接重试（不依赖缓存）
  if (data.errcode === 40001 && retryCount === 0) {
    console.log('Access token expired, retrying with new token...')

    // 重试一次（会自动获取新token）
    return await sendTemplateMessage(templateData, retryCount + 1)
  }

  // 检查其他错误码
  if (data.errcode && data.errcode !== 0) {
    throw new Error(
      `WeChat API error-2: ${data.errmsg} (code: ${data.errcode})`
    )
  }

  return data
}

function getBeijingTime() {
  const options: Intl.DateTimeFormatOptions = {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false, // 使用24小时制
  }

  return new Date().toLocaleString('zh-CN', options)
}

function sanitizeThingValue(value: string): string {
  // 移除非中文、英文、数字、基本符号的字符
  let sanitized = value.replace(/[^\u4e00-\u9fa5a-zA-Z0-9\s\-_.,，。]/g, '')

  // 截断到20个字符以内
  if (sanitized.length > 20) {
    sanitized = sanitized.substring(0, 20)
  }

  // 如果清理后为空，返回默认值
  if (!sanitized.trim()) {
    sanitized = '音乐生成'
  }

  return sanitized
}

export async function POST(request: Request) {
  try {
    // 解析请求数据，增加了完成时间和产品名称参数
    const {
      openid = 'ooAOG6WFy1y3J-3WsjWMs1ZtlxYU',
      completionTime,
      productName,
      content = '', // 保留原有的content参数用于兼容性
    } = await request.json()

    if (!openid) {
      return NextResponse.json(
        { errcode: 40001, errmsg: 'OpenID is required' },
        { status: 400 }
      )
    }

    // 如果没有提供 productName，使用默认值或 content 内容
    const finalProductName = productName || content || '音乐生成服务'
    const currentTime = completionTime || getBeijingTime()

    console.log(
      `Using values: productName="${finalProductName}", completionTime="${currentTime}"`
    )

    // 构造模板消息数据
    const templateData = {
      touser: openid,
      template_id: 'tkw1yc3cQ5iv4geHCeWW-pFXlqqlqwR5HS05ucW7_U0',
      url: 'https://www.sass-ai-template.ai/',
      data: {
        time5: {
          value: currentTime,
          color: '#173177',
        },
        thing2: {
          value: finalProductName,
          color: '#173177',
        },
      },
    }

    // 发送模板消息（带重试机制）
    const data = await sendTemplateMessage(templateData)

    // 打印成功响应以便调试
    console.log('Template message sent successfully:', data)

    return NextResponse.json(data)
  } catch (error) {
    console.error('Error in POST handler:', error)
    return NextResponse.json(
      {
        errcode: 500,
        errmsg:
          error instanceof Error
            ? error.message
            : 'Failed to send template message',
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 }
    )
  }
}
