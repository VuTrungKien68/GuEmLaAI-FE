import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: false,
  eslint: {
    ignoreDuringBuilds: true
  },
  webpack: (config, { dev, isServer }) => {
    if (dev && !isServer) {
      config.watchOptions = {
        poll: 1000,
        aggregateTimeout: 300
      }
    }

    config.ignoreWarnings = [
      {
        module: /node_modules\/jsonwebtoken/,
        message: /Edge Runtime/
      },
      {
        module: /node_modules\/jws/,
        message: /Edge Runtime/
      }
    ]

    return config
  },
  redirects: async () => {
    return [
      {
        source: '/',
        destination: '/en/home',
        permanent: true,
        locale: false
      },
      {
        source: '/:lang(en|vi)',
        destination: '/:lang/home',
        permanent: true,
        locale: false
      }
    ]
  }
}

export default nextConfig
