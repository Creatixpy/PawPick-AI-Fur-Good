'use client'
import { ShieldCheck } from 'lucide-react'
import { usePaw, Link } from './context'
import { Mark } from './brand'

export function Missing() {
  const { t } = usePaw()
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
      <Link className="btn" to="/">
        {t('Back to picks', 'Voltar às escolhas', 'Kembali memilih')}
      </Link>
    </main>
  )
}
export function Heading({
  title,
  desc,
  children,
}: {
  title: string
  desc?: string
  children?: React.ReactNode
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {children}
    </div>
  )
}
export function Numbers({ items }: { items: [string, string | number][] }) {
  return (
    <div className="numbers">
      {items.map(([label, value]) => (
        <div key={label}>
          <b>{value}</b>
          <span>{label}</span>
        </div>
      ))}
    </div>
  )
}
export function Disclaimer() {
  const { t } = usePaw()
  return (
    <p className="notice">
      <ShieldCheck size={18} />
      <span>
        {t(
          'Simulation only. All amounts are fictional.',
          'Somente simulação. Todos os valores são fictícios.',
          'Simulasi sahaja. Semua nilai adalah rekaan.',
        )}{' '}
        <Link className="text-link" to="/report">
          {t('See the ledger', 'Ver relatório', 'Lihat lejar')}
        </Link>
      </span>
    </p>
  )
}
