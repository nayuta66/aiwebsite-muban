import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

export const MAX_FILE_SIZE = 20 * 1024 * 1024
export const PUBLIC_DOMAIN = 'https://oss.x2one.us'

export type FileCategory = 'image' | 'video' | 'music' | 'other'

export function getEnv(...names: string[]) {
  for (const name of names) {
    const value = process.env[name]
    if (value) {
      return value
    }
  }

  throw new Error(`Missing env variable: ${names.join(' or ')}`)
}

export function normalizeFilename(filename: string) {
  const clean = filename.replace(/[^a-zA-Z0-9._-]/g, '-')
  return clean || `upload-${Date.now()}`
}

export function resolveCategory(
  fileType: string,
  category?: FileCategory
): FileCategory {
  if (category) return category
  if (fileType.startsWith('image/')) return 'image'
  if (fileType.startsWith('video/')) return 'video'
  if (fileType.startsWith('audio/')) return 'music'
  return 'other'
}

export function createR2Client() {
  const accountId = getEnv(
    'CLOUDFLARE_R2_ACCOUNT_ID',
    'NEXT_PUBLIC_CLOUDFLARE_R2_ACCOUNT_ID'
  )
  const accessKeyId = getEnv(
    'CLOUDFLARE_R2_ACCESS_KEY_ID',
    'NEXT_PUBLIC_CLOUDFLARE_R2_ACCESS_KEY_ID'
  )
  const secretAccessKey = getEnv(
    'CLOUDFLARE_R2_SECRET_ACCESS_KEY',
    'NEXT_PUBLIC_CLOUDFLARE_R2_SECRET_ACCESS_KEY'
  )

  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  })
}

export function getBucketName() {
  return (
    process.env.CLOUDFLARE_R2_BUCKET_NAME ||
    process.env.NEXT_PUBLIC_CLOUDFLARE_R2_BUCKET_NAME ||
    'img-gen'
  )
}

export function buildFilePath(category: FileCategory, filename: string) {
  const now = new Date()
  const yyyy = now.getFullYear()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  const random = Math.random().toString(36).slice(2, 8)

  return `sass-ai-template/${category}/${yyyy}/${mm}/${dd}/${Date.now()}_${random}_${normalizeFilename(
    filename
  )}`
}

export function buildFileUrl(filePath: string) {
  return `${PUBLIC_DOMAIN}/${filePath}`
}

export async function uploadFileBufferToR2(params: {
  body: Buffer
  filename: string
  fileType: string
  category?: FileCategory
}) {
  const actualCategory = resolveCategory(params.fileType, params.category)
  const filePath = buildFilePath(actualCategory, params.filename)
  const client = createR2Client()

  const command = new PutObjectCommand({
    Bucket: getBucketName(),
    Key: filePath,
    Body: params.body,
    ContentType: params.fileType,
    CacheControl: 'public, max-age=31536000',
  })

  await client.send(command)

  return {
    filePath,
    fileUrl: buildFileUrl(filePath),
    category: actualCategory,
  }
}
