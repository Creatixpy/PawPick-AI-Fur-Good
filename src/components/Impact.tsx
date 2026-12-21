'use client'
import { photoProps } from '@/lib/photos'
import { useState } from 'react'
import { ArrowRight, Check, HandHeart, Heart, Medal, Share2, Target, Trophy, X } from 'lucide-react'
import { money, msDate } from '@/lib/types'
import { usePaw, Link, cn } from './context'
import { Mark } from './brand'
import { Heading, Disclaimer, Numbers } from './PageElements'

export function Impact() {
  const { s, user, t, lang, open, act, busy } = usePaw()
  const v = s.stats
  const level = 1 + Math.floor(v.picks / 5)
  const [cancel, ask] = useState('')
  const badges = [
    [t('First pick', 'Primeira escolha', 'Pilihan pertama'), 1],
    [t('Helping paw', 'Pata amiga', 'Kaki penyayang'), 3],
    [t('Cover scout', 'Curador de capas', 'Pencari foto'), 5],
    [t('Rescue champion', 'Campeão do resgate', 'Juara penyelamat'), 8],
  ] as const
  return (
    <main className="wrap">
      <Heading
        title={t('My impact', 'Meu impacto', 'Impak saya')}
        desc={
          t('Level ', 'Nível ', 'Tahap ') +
          level +
          ' · #' +
          s.alias +
          ' · ' +
          (s.demo
            ? t('Demo', 'Demo', 'Demo')
            : user.signed
              ? t('Account', 'Conta', 'Akaun')
              : t('Guest on this browser', 'Visitante neste navegador', 'Tetamu di pelayar ini'))
        }
      >
        <button
          className="btn light"
          disabled={busy}
          onClick={async () => {
            const res = await act({ type: 'share' })
            if (res?.share) open({ share: '/share/' + res.share, impact: true })
          }}
        >
          <Share2 size={17} />
          {t('Share impact', 'Compartilhar impacto', 'Kongsi impak')}
        </button>
      </Heading>
      <Numbers
        items={[
          [t('Picks', 'Escolhas', 'Pilihan'), v.picks],
          [t('Unlocked', 'Liberado', 'Dibuka'), money(v.unlocked, true)],
          [t('Rescues helped', 'Animais ajudados', 'Haiwan dibantu'), v.helped],
          [t('Direct gifts', 'Doações diretas', 'Derma langsung'), money(v.total - v.unlocked, true)],
        ]}
      />
      <div className="two-col section">
        <section className="card-box">
          <h2>{t('Daily missions', 'Missões diárias', 'Misi harian')}</h2>
          <p>
            {t(
              'Resets at midnight in Malaysia. Each pair counts once.',
              'Reinicia à meia-noite na Malásia. Cada par só vale uma vez.',
              'Ditetapkan semula pada tengah malam di Malaysia. Setiap pasangan dikira sekali.',
            )}
          </p>
          {(
            [
              [t('Pick five covers', 'Escolha cinco capas', 'Pilih lima foto'), 5, v.today],
              [t('Help two shelters', 'Ajude dois abrigos', 'Bantu dua pusat'), 2, v.shelters_today],
            ] as const
          ).map(([label, goal, count]) => (
            <div key={label} className="mission">
              <div className="row between">
                <span className="row">
                  {count >= goal ? <Check size={18} /> : <Target size={18} />}
                  {label}
                </span>
                <b>
                  {Math.min(goal, count)} / {goal}
                </b>
              </div>
              <progress value={Math.min(goal, count)} max={goal} aria-label={label} />
            </div>
          ))}
          <Link className="text-action" to="/">
            {t('Pick a photo', 'Escolher foto', 'Pilih foto')} <ArrowRight size={17} />
          </Link>
        </section>
        <section className="card-box">
          <h2>{t('Achievements', 'Conquistas', 'Pencapaian')}</h2>
          <p>
            {t(
              'Every five picks unlock a level.',
              'A cada cinco escolhas você sobe de nível.',
              'Setiap lima pilihan membuka satu tahap.',
            )}
          </p>
          <div className="badges">
            {badges.map(([name, min], i) => {
              const Icon = [Heart, HandHeart, Medal, Trophy][i]
              return (
                <div className={cn(v.picks >= min && 'won')} key={name}>
                  <span>
                    <Icon />
                  </span>
                  <b>{name}</b>
                  <small>
                    {Math.min(min, v.picks)}/{min}
                  </small>
                </div>
              )
            })}
          </div>
        </section>
      </div>
      {s.plans.length > 0 && (
        <section className="section">
          <h2>{t('Monthly support', 'Apoio mensal', 'Sokongan bulanan')}</h2>
          {s.plans.map((x) => (
            <div key={x.id} className="list-line">
              <div>
                <b>
                  {s.animals.find((a) => a.id === x.animal)?.name || t('Rescue', 'Resgate', 'Haiwan')} ·{' '}
                  {money(x.amount)}
                </b>
                <small>
                  {t('Next simulation', 'Próxima simulação', 'Simulasi seterusnya')} ·{' '}
                  {msDate(x.next, lang)}
                </small>
              </div>
              {cancel === x.id ? (
                <div className="actions">
                  <button
                    className="btn btn-small"
                    disabled={busy}
                    onClick={() => act({ type: 'cancel', id: x.id })}
                  >
                    {t('Confirm cancellation', 'Confirmar cancelamento', 'Sahkan pembatalan')}
                  </button>
                  <button
                    className="icon-btn"
                    onClick={() => ask('')}
                    aria-label={t('Keep', 'Manter', 'Kekalkan')}
                  >
                    <X size={17} />
                  </button>
                </div>
              ) : (
                <button className="text-link" onClick={() => ask(x.id)}>
                  {t('Cancel', 'Cancelar', 'Batal')}
                </button>
              )}
            </div>
          ))}
        </section>
      )}
      <section className="section">
        <h2>{t('Recent activity', 'Atividade recente', 'Aktiviti terkini')}</h2>
        {s.history.length === 0 ? (
          <div className="empty card-box">
            <Mark />
            <h3>
              {t(
                'Your first pick starts here.',
                'Comece com sua primeira escolha.',
                'Buat pilihan pertama anda.',
              )}
            </h3>
            <Link className="btn" to="/">
              {t('Start picking', 'Começar', 'Mula')}
            </Link>
          </div>
        ) : (
          s.history.map((h) => {
            const p = s.animals.find((a) => a.id === h.animal)
            return (
              <div key={h.id} className="list-line">
                <div className="row">
                  {p && (
                    <img
                      className="thumb"
                      alt=""
                      {...photoProps(
                        p.photos[h.revision === p.revision && h.side !== null ? h.side : p.cover],
                        'thumb',
                      )}
                    />
                  )}
                  <div>
                    <b>
                      {p?.name || t('Rescue', 'Resgate', 'Haiwan')} ·{' '}
                      {h.kind === 'pick'
                        ? t('Photo pick', 'Escolha de foto', 'Pilihan foto')
                        : h.kind === 'monthly'
                          ? t('Monthly gift', 'Doação mensal', 'Derma bulanan')
                          : t('One-time gift', 'Doação única', 'Derma sekali')}
                    </b>
                    <small>
                      {msDate(h.at, lang)} · {t('Simulated', 'Simulado', 'Simulasi')}
                    </small>
                  </div>
                </div>
                <b>+{money(h.amount, true)}</b>
              </div>
            )
          })
        )}
      </section>
      <Disclaimer />
    </main>
  )
}
