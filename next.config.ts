import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Vercel 最適化
  images: {
    remotePatterns: [
      // microCMS 画像
      {
        protocol: 'https',
        hostname: 'images.microcms-assets.io',
      },
    ],
  },

  // サーバーコンポーネントの外部パッケージ
  serverExternalPackages: ['@prisma/client'],

  // ビルド時の環境変数チェック（本番デプロイ時に必須）
  env: {
    // クライアントサイドで使用可能な環境変数のみここに追加
  },

  // セキュリティヘッダー
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ]
  },

  // API ルートのタイムアウト設定（Vercel Pro/Enterprise で有効）
  // serverTimeout: 60000,
}

export default nextConfig
