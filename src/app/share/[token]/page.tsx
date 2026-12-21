import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { z } from 'zod'
import { pageTitle, requestLanguage } from '@/lib/locale'
import { translator } from '@/lib/i18n'
import { service } from '@/lib/server'
import { money, msDate, type Shared } from '@/lib/types'
import { Brand, Mark } from '@/components/brand'
import { LanguageChoice } from '@/components/LanguageChoice'

// A shared card never loads the viewer's session, the donor ledger, or the owner's identity.
async function readShare(token: string): Promise<Shared> {
  if (!z.uuid().safeParse(token).success) notFound()
  const { data, error } = await service().rpc('paw_shared', { token })
  if (error) throw new Error('Could not load this shared card')
  if (!data) notFound()
  return data
}
export default async function SharedImpact({ params }: { params: Promise<{ token: string }> }) {
  const [lang, shared] = await Promise.all([
    requestLanguage(),
    params.then(({ token }) => readShare(token)),
  ])
  const t = translator(lang)
  const values = [
    [t('Picks', 'Escolhas', 'Pilihan'), shared.picks],
    [t('Sponsor support', 'Patrocínio', 'Tajaan'), money(shared.unlocked, true)],
    [t('Rescues', 'Animais', 'Haiwan'), shared.helped],
  ] as const
  return (
    <>
      <header className="topbar">
        <div className="top-inner">
          <Link href="/" prefetch={false}>
            <Brand />
          </Link>
          <LanguageChoice lang={lang} />
        </div>
      </header>
      <main className="wrap board">
        <div className="card-box empty">
          <Mark />
          <h1>{t('Every choice helps', 'Cada escolha ajuda', 'Setiap pilihan membantu')}</h1>
          <p>
            {msDate(shared.at, lang)} ·{' '}
            {t('Shared supporter snapshot', 'Resumo compartilhado', 'Ringkasan penyokong')}
            {shared.demo ? ' · Demo' : ''}
          </p>
          <div className="numbers">
            {values.map(([label, value]) => (
              <div key={label}>
                <b>{value}</b>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <small>
            {t(
              'Simulated support only. No money changes hands.',
              'Apenas apoio simulado. Sem movimentação de dinheiro.',
              'Sokongan simulasi sahaja. Tiada wang dipindahkan.',
            )}
          </small>
          <Link className="btn" prefetch={false} href="/">
            {t('Make your pick', 'Faça sua escolha', 'Buat pilihan')}
            <ArrowRight size={17} />
          </Link>
        </div>
      </main>
    </>
  )
}

export const generateMetadata = pageTitle('Shared impact', 'Impacto compartilhado', 'Impak dikongsi')
