'use client'
import { Trophy } from 'lucide-react'
import { money } from '@/lib/types'
import { usePaw, Link, cn } from './context'
import { Heading, Disclaimer } from './PageElements'

export function Board() {
  const { s, t } = usePaw()
  return (
    <main className="wrap board">
      <Heading
        title={t('Leaderboard', 'Ranking', 'Kedudukan')}
        desc={t(
          'Ranked by verified picks. Direct donations never affect your rank.',
          'Classificação por escolhas válidas. Doações diretas não alteram o ranking.',
          'Mengikut pilihan sah. Derma langsung tidak mempengaruhi kedudukan.',
        )}
      />
      <div className="card-box">
        {s.leaders.length ? (
          s.leaders.map((p, i) => (
            <div key={p.alias + i} className={cn('list-line', p.mine && 'mine')}>
              <div className="row">
                <span className="stamp">{i === 0 ? <Trophy size={20} /> : i + 1}</span>
                <b>
                  {p.mine ? t('You', 'Você', 'Anda') : t('Supporter', 'Apoiador', 'Penyokong')} #
                  {p.alias}
                </b>
              </div>
              <div className="right">
                <b>
                  {p.picks}{' '}
                  {p.picks === 1 ? t('pick', 'escolha', 'pilihan') : t('picks', 'escolhas', 'pilihan')}
                </b>
                <small>{money(p.total, true)}</small>
              </div>
            </div>
          ))
        ) : (
          <div className="empty">
            <Trophy size={38} />
            <h2>
              {t('The first spot is open', 'O primeiro lugar está livre', 'Tempat pertama masih kosong')}
            </h2>
            <Link className="btn" to="/">
              {t('Make the first pick', 'Fazer a primeira escolha', 'Buat pilihan pertama')}
            </Link>
          </div>
        )}
      </div>
      <Disclaimer />
    </main>
  )
}
