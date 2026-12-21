'use client'

import { useState } from 'react'
import plans from '../../public/models/plans.json'
import { money } from '@/lib/types'
import { usePaw } from './context'

type Case = keyof typeof plans

export function SupportEstimate() {
  const { t } = usePaw()
  const [name, choose] = useState<Case>('plan')
  const p = plans[name]
  const choices: Record<Case, string> = {
    plan: t('Five picks each', 'Cinco escolhas por pessoa', 'Lima pilihan seorang'),
    low: t('Lower participation', 'Menor participação', 'Penyertaan rendah'),
    none: t('No sponsor', 'Sem patrocinador', 'Tiada penaja'),
    limited: t('Limited matching', 'Orçamento limitado', 'Bajet terhad'),
    stress: t('High traffic', 'Tráfego intenso', 'Trafik tinggi'),
  }
  return (
    <details className="what-if projection">
      <summary>
        {t(
          'What could 1,000 people fund?',
          'Quanto 1.000 pessoas poderiam arrecadar?',
          'Berapa dana daripada 1,000 orang?',
        )}
      </summary>
      <div className="scenario">
        <small>
          {t(
            'Monthly illustration only. These amounts stay out of the ledger.',
            'Exemplo mensal. Estes valores ficam fora do relatório.',
            'Contoh bulanan sahaja. Nilai ini tidak direkodkan dalam lejar.',
          )}
        </small>
        <label>
          {t('Scenario', 'Cenário', 'Senario')}
          <select value={name} onChange={(e) => choose(e.target.value as Case)}>
            {(Object.keys(choices) as Case[]).map((k) => (
              <option key={k} value={k}>
                {choices[k]}
              </option>
            ))}
          </select>
        </label>
        <section aria-live="polite" aria-atomic="true">
          <h3>
            {money(p.support)} · {t('projected', 'projetados', 'unjuran')}
          </h3>
          <p>
            {p.voters} {t('voters', 'pessoas', 'pengundi')} × {p.per_voter}{' '}
            {t('picks', 'escolhas', 'pilihan')} ·{' '}
            {t('sponsor cap', 'limite do patrocinador', 'had penaja')} {money(p.cap)}
          </p>
          <dl className="metrics">
            <div>
              <dt>
                {p.accepted} {t('accepted picks', 'escolhas aceitas', 'pilihan sah')} ×{' '}
                {money(p.rate, true)}
              </dt>
              <dd>{money(p.sponsor)}</dd>
            </div>
            <div>
              <dt>
                {p.donors} {t('gifts', 'doações', 'derma')} × {money(p.gift)}
              </dt>
              <dd>{money(p.gifts)}</dd>
            </div>
          </dl>
          <small>
            {p.within_assumptions
              ? t(
                  'Estimated hosting and local inference cost US$0 if free quotas are available.',
                  'Hospedagem e inferência local estimadas em US$ 0 se houver cota gratuita.',
                  'Anggaran kos pengehosan dan inferens tempatan AS$0 jika kuota percuma tersedia.',
                )
              : t(
                  'Beyond free quotas. Reduce traffic or reprice hosting before growing.',
                  'Acima da cota gratuita. Reduza o tráfego ou revise o custo de hospedagem antes de crescer.',
                  'Melebihi kuota percuma. Kurangkan trafik atau semak kos pengehosan dahulu.',
                )}{' '}
            Vercel {p.traffic_gb.toFixed(2)} GB · Supabase {p.supabase_gb.toFixed(2)} GB
          </small>
        </section>
      </div>
    </details>
  )
}
