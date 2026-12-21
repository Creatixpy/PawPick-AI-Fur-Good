import type { NextConfig } from 'next'

// Some CDNs use the short URL basename in Content-Disposition, overriding
// the download attribute. Keep one stem so local players can find each sidecar.
const filmSuffixes = ['mp4', ...['en', 'pt-BR', 'ms'].flatMap((lang) => [lang + '.srt', lang + '.vtt'])]

const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  outputFileTracingIncludes: { '/walkthrough': ['./public/tour/*.vtt'] },
  async redirects() {
    // Preserve previously shared direct video links.
    return [{ source: '/tour/PawPick.webm', destination: '/tour/PawPick.mp4', permanent: false }]
  },
  async headers() {
    return [
      ...filmSuffixes.map((suffix) => ({
        source: '/tour/' + (suffix === 'mp4' ? 'PawPick.mp4' : suffix),
        headers: [
          { key: 'Content-Disposition', value: 'inline; filename="PawPick-1080p60.' + suffix + '"' },
        ],
      })),
      {
        source: '/:path*',
        headers: [
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        ],
      },
    ]
  },
}
export default config
