'use client'
import { ChevronDown, ArrowRight } from 'lucide-react'
import { photoProps } from '@/lib/photos'
import { money } from '@/lib/types'
import { usePaw, Link } from './context'
import { ShelterView } from './ShelterView'
import { SupportEstimate } from './SupportEstimate'
import { Heading, Numbers } from './PageElements'

export function Report({ focus }: { focus?: string }) {
  const { s, t } = usePaw()
  const pets = s.animals.filter(
    (a) => a.status === 'live' && s.organizations.some((o) => o.id === a.shelter && o.verified),
  )
  const highlighted = pets.find((p) => p.id === focus)
  if (highlighted) pets.sort((a, b) => Number(b === highlighted) - Number(a === highlighted))
  const last =
    highlighted && s.history.find((row) => row.animal === highlighted.id && row.kind === 'pick')
  const fund = last && s.campaigns.find((c) => c.id === last.campaign)
  const totals = pets.reduce(
    (a, p) => ({
      opening: a.opening + p.opening,
      unlocked: a.unlocked + p.sponsored,
      all: a.all + p.raised,
    }),
    { opening: 0, unlocked: 0, all: 0 },
  )
  const org = (id: string) => s.organizations.find((o) => o.id === id)?.name ?? '—'
  const byId = new Map(pets.map((p) => [p.id, p]))
  const sponsorships = s.campaigns.filter((c) => byId.has(c.animal))
  if (fund) sponsorships.sort((a, b) => Number(b === fund) - Number(a === fund))
  const total = t('Total', 'Total', 'Jumlah'),
    unlocked = t('Unlocked', 'Liberado', 'Dibuka')
  const gifts = t('Direct gifts', 'Doações diretas', 'Derma langsung'),
    opening = t('Opening balance', 'Saldo inicial', 'Baki awal'),
    sponsored = t('Sponsor picks', 'Escolhas patrocinadas', 'Pilihan ditaja')
  return (
    <main className="wrap">
      <Heading
        title={t('Funding report', 'Relatório de arrecadação', 'Laporan dana')}
        desc={t(
          'Every ringgit here is simulated. Opening amounts are fictional examples. No money changes hands.',
          'Todo valor aqui é simulado. Os saldos iniciais são exemplos fictícios. Não há transferências reais.',
          'Semua nilai adalah simulasi. Baki awal ialah contoh rekaan. Tiada wang dipindahkan.',
        )}
      />
      {highlighted && last && fund && (
        <section className="report-focus note">
          <h2>
            {highlighted.name} · {money(last.amount, true)}
          </h2>
          <p>
            <b>{org(fund.sponsor)}</b> → {org(highlighted.shelter)} ·{' '}
            {t('Your verified pick', 'Sua escolha confirmada', 'Pilihan anda yang disahkan')}
          </p>
          <p>
            {t('Allocated', 'Reservado', 'Diperuntukkan')} {money(fund.budget, true)} −{' '}
            {t('total spent', 'total usado', 'jumlah digunakan')} {money(fund.spent, true)} ={' '}
            <strong>
              {money(fund.budget - fund.spent, true)} {t('left', 'restantes', 'baki')}
            </strong>
          </p>
          <div className="actions">
            <Link to={'/campaigns/' + highlighted.id} className="text-link">
              {t('View campaign', 'Ver campanha', 'Lihat kempen')} <ArrowRight size={16} />
            </Link>
            {s.demo &&
              s.role === 'supporter' &&
              last.revision === highlighted.revision &&
              s.organizations.some((o) => o.id === highlighted.shelter && o.mine) && (
                <ShelterView pet={highlighted} />
              )}
          </div>
        </section>
      )}
      <Numbers
        items={[
          [sponsored, money(totals.unlocked, true)],
          [gifts, money(totals.all - totals.opening - totals.unlocked, true)],
          [opening, money(totals.opening)],
          [t('Total', 'Total', 'Jumlah'), money(totals.all)],
        ]}
      />
      <section className="section">
        <h2>{t('Where it goes', 'Destino dos recursos', 'Penerima dana')}</h2>
        <p>
          {t(
            'Active animal profiles only. Each shelter gets credit for its own rescues. Direct gifts do not draw from sponsor budgets.',
            'Somente perfis ativos. Cada abrigo recebe o crédito de seus animais. Doações não usam o saldo dos patrocinadores.',
            'Profil aktif sahaja. Setiap pusat menerima kredit bagi haiwannya. Derma tidak menggunakan bajet penaja.',
          )}
        </p>
        <LedgerTable
          label={t('Funding by rescue', 'Valores por animal', 'Dana setiap haiwan')}
          headings={[t('Beneficiary', 'Beneficiário', 'Penerima'), opening, sponsored, gifts, total]}
          emphasis={3}
          rows={pets.map((a) => ({
            key: a.id,
            title: a.name,
            info: org(a.shelter),
            photo: a.photos[a.cover],
            href: '/campaigns/' + a.id,
            values: [
              money(a.opening),
              money(a.sponsored, true),
              money(a.raised - a.opening - a.sponsored, true),
              money(a.raised, true),
            ],
          }))}
        />
      </section>
      <section className="section">
        <h2>{t('Sponsor budgets', 'Orçamentos de patrocínio', 'Bajet penaja')}</h2>
        <LedgerTable
          label={t('Sponsor report', 'Relatório do patrocinador', 'Laporan penaja')}
          headings={[
            t('Sponsor', 'Patrocinador', 'Penaja'),
            t('Animal', 'Animal', 'Haiwan'),
            t('Picks', 'Escolhas', 'Pilihan'),
            t('Allocated', 'Reservado', 'Diperuntukkan'),
            unlocked,
            t('Remaining', 'Restante', 'Baki'),
          ]}
          emphasis={3}
          rows={sponsorships.map((c) => ({
            key: c.id,
            title: org(c.sponsor),
            info: c.active
              ? c.spent + c.rate <= c.budget
                ? t('Active', 'Ativo', 'Aktif')
                : t('Complete', 'Encerrado', 'Selesai')
              : t('Paused', 'Pausado', 'Dijeda'),
            values: [
              byId.get(c.animal)!.name,
              String(c.picks),
              money(c.budget),
              money(c.spent, true),
              money(c.budget - c.spent, true),
            ],
          }))}
        />
      </section>
      <SupportEstimate />
    </main>
  )
}

type Row = { key: string; title: string; info: string; photo?: string; href?: string; values: string[] }
function LedgerTable({
  headings,
  rows,
  label,
  emphasis,
}: {
  headings: string[]
  rows: Row[]
  label: string
  emphasis: number
}) {
  const { t } = usePaw()
  if (!rows.length)
    return (
      <p className="notice">
        {t('No published entries yet.', 'Nenhum registro publicado.', 'Tiada rekod disiarkan lagi.')}
      </p>
    )
  return (
    <>
      <div className="table-scroll" tabIndex={0} role="region" aria-label={label}>
        <table>
          <thead>
            <tr>
              {headings.map((h) => (
                <th scope="col" key={h}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td>
                  {r.href ? (
                    <Link className="row" to={r.href}>
                      <RowTitle row={r} />
                    </Link>
                  ) : (
                    <RowTitle row={r} />
                  )}
                </td>
                {r.values.map((v, i) => (
                  <td key={headings[i + 1]}>{i === emphasis ? <b>{v}</b> : v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="ledger-fold" role="region" aria-label={label}>
        {rows.map((r) => (
          <details key={r.key}>
            <summary>
              <span className="row">
                <RowTitle row={r} compact />
              </span>
              <span className="ledger-sum">
                <small>{headings[emphasis + 1]}</small>
                <b>{r.values[emphasis]}</b>
              </span>
              <ChevronDown size={17} />
            </summary>
            <dl className="metrics">
              {r.values.map((value, i) =>
                i === emphasis ? null : (
                  <div key={headings[i + 1]}>
                    <dt>{headings[i + 1]}</dt>
                    <dd>{value}</dd>
                  </div>
                ),
              )}
            </dl>
            {r.href && (
              <Link className="text-action" to={r.href}>
                {t('View campaign', 'Ver campanha', 'Lihat kempen')}
                <ArrowRight size={15} />
              </Link>
            )}
          </details>
        ))}
      </div>
    </>
  )
}
function RowTitle({ row: r, compact }: { row: Row; compact?: boolean }) {
  return (
    <>
      {r.photo && <img className="thumb" alt="" {...photoProps(r.photo, 'thumb')} />}
      <span>
        <b>{r.title}</b>
        <small>
          {compact && !r.href ? r.values[0] + ' · ' : ''}
          {r.info}
        </small>
      </span>
    </>
  )
}
