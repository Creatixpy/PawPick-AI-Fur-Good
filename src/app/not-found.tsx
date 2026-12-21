import Link from 'next/link'
import { Mark } from '@/components/brand'
import { requestLanguage } from '@/lib/locale'
import { translator } from '@/lib/i18n'
export default async function NotFound() {
  const t = translator(await requestLanguage())
  return (
    <main className="empty">
      <Mark />
      <h1>{t('Nothing here yet', 'Nada por aqui', 'Belum tersedia')}</h1>
      <p>
        {t(
          'This page may be private or no longer available.',
          'Esta página pode ser privada ou estar indisponível.',
          'Halaman mungkin peribadi atau tiada lagi.',
        )}
      </p>
      <Link className="btn" prefetch={false} href="/">
        {t('Back to picks', 'Voltar às escolhas', 'Kembali memilih')}
      </Link>
    </main>
  )
}
