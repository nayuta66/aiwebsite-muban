import { withContentCollections } from '@content-collections/next'
import { withSentryConfig } from '@sentry/nextjs'
import nextIntlPlugin from 'next-intl/plugin'

const withNextIntl = nextIntlPlugin('./modules/i18n/request.ts')

const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  transpilePackages: ['api', 'auth'],
  images: {
    remotePatterns: [
      {
        // google profile images
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        // github profile images
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
      },
      {
        // mock images
        protocol: 'https',
        hostname: 'picsum.photos',
      },
      {
        // mock images
        protocol: 'https',
        hostname: 'randomuser.me',
      },
      {
        protocol: 'https',
        hostname: 'aimakesong.oss-us-west-1.aliyuncs.com',
      },
      {
        // x2one oss images
        protocol: 'https',
        hostname: 'oss.x2one.us',
      },
      {
        // CDN images (R2)
        protocol: 'https',
        hostname: 'aimakesong.x2one.us',
      },
    ],
  },
  async redirects() {
    return [
      {
        source: '/app',
        destination: '/app/dashboard',
        permanent: true,
      },
      {
        source: '/app/settings',
        destination: '/app/settings/account/general',
        permanent: true,
      },
      {
        source: '/app/admin',
        destination: '/app/admin/users',
        permanent: true,
      },
    ]
  },
  async rewrites() {
    return [
      {
        source: '/dzwlai/:path*',
        destination: 'https://file.dzwlai.com/:path*',
      },
      {
        source: '/linlongai/:path*',
        destination: 'https://file.dzwlai.com/:path*',
      },
    ]
  },
  // 添加以下配置可能有助于解决问题
  async headers() {
    return [
      {
        source: '/dzwlai/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET' },
        ],
      },
      {
        source: '/linlongai/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET' },
        ],
      },
      {
        source: '/:path*',
        headers: [
          {
            key: 'Document-Policy',
            value: 'js-profiling',
          },
        ],
      },
    ]
  },
  webpack: (config: any) => {
    config.externals.push('@node-rs/argon2')
    return config
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
}

// Sentry 配置选项
const sentryWebpackPluginOptions = {
  silent: process.env.NEXT_PUBLIC_ENVIRONMENT !== 'development',
  hideSourceMaps: true,
  dryRun: process.env.NEXT_PUBLIC_ENVIRONMENT !== 'production',
}

export default withContentCollections(
  withNextIntl(withSentryConfig(nextConfig, sentryWebpackPluginOptions))
)
