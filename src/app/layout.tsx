import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { requestLanguage } from '@/lib/locale'
import { languageCode } from '@/lib/i18n'
import './globals.css'

const sans = localFont({
  src: '../../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2',
  weight: '100 1000',
  variable: '--dm-sans',
  display: 'swap',
  adjustFontFallback: 'Arial',
})
const display = localFont({
  src: [
    {
      path: '../../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2',
      weight: '100 900',
      style: 'normal',
    },
    {
      path: '../../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-italic.woff2',
      weight: '100 900',
      style: 'italic',
    },
  ],
  variable: '--fraunces',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
})
export const metadata: Metadata = {
  metadataBase: new URL(process.env.PAWPICK_SITE_URL || 'https://pawpick.qzz.io'),
  title: { default: 'PawPick — Every Choice Helps', template: '%s · PawPick' },
  description:
    'Choose a rescue photo and unlock simulated sponsor support for animal shelters across Malaysia.',
  robots: { index: false, follow: false },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#fcfaf3' }
export default async function Layout({ children }: { children: React.ReactNode }) {
  const language = await requestLanguage()
  return (
    <html lang={languageCode(language)} className={sans.variable + ' ' + display.variable}>
      <body>{children}</body>
    </html>
  )
}
