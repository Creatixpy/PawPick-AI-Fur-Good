'use client'
import { photoProps } from '@/lib/photos'
import { useState } from 'react'
import { ChevronRight, ShieldCheck } from 'lucide-react'
import { type Pet, type CaseSummary, type Snapshot, age, money, msDate } from '@/lib/types'
import { usePaw, roles, Modal, cn, species } from '../context'
import { Numbers } from '../PageElements'
import { statusName } from './status'

export function Admin() {
  const { s, t, act, busy, lang } = usePaw()
  const [tab, pick] = useState(0)
  const [detail, review] = useState<Pet | null>(null)
  const [inspection, inspect] = useState<{
    item: Snapshot['reviews'][number]
    summary: CaseSummary
  } | null>(null)
  const tabs = [
    t('Content', 'Conteúdo', 'Kandungan'),
    t('Organizations', 'Organizações', 'Organisasi'),
    t('Safety', 'Segurança', 'Keselamatan'),
    t('Activity', 'Atividades', 'Aktiviti'),
  ]
  return (
    <>
      <Numbers
        items={[
          [
            t('Awaiting review', 'Em análise', 'Menunggu semakan'),
            s.animals.filter((a) => a.status === 'pending').length,
          ],
          [
            t('Unverified organizations', 'Organizações pendentes', 'Organisasi belum disahkan'),
            s.organizations.filter((o) => !o.verified).length,
          ],
          [
            t('Open flags', 'Alertas abertos', 'Laporan terbuka'),
            s.reviews.filter((r) => !r.reviewed).length,
          ],
        ]}
      />
      <div className="section">
        <div className="segmented wrap-tabs">
          {tabs.map((label, i) => (
            <button key={label} aria-pressed={i === tab} onClick={() => pick(i)}>
              {label}
            </button>
          ))}
        </div>
        {tab === 0 &&
          [...s.animals]
            .sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'))
            .map((p) => (
              <div className="list-line" key={p.id}>
                <div className="row">
                  <img className="thumb" alt="" {...photoProps(p.photos[p.cover], 'thumb')} />
                  <div>
                    <b>{p.name}</b>
                    <small>
                      {statusName(t, p.status)} · {s.organizations.find((o) => o.id === p.shelter)?.name}
                    </small>
                  </div>
                </div>
                <button className="text-action" disabled={busy} onClick={() => review(p)}>
                  {t('Review', 'Revisar', 'Semak')}
                  <ChevronRight size={16} />
                </button>
              </div>
            ))}
        {tab === 1 &&
          [...s.organizations]
            .sort((a, b) => Number(a.verified) - Number(b.verified))
            .map((o) => (
              <div key={o.id} className="list-line">
                <div>
                  <b>{o.name}</b>
                  <small>
                    {roles(t)[o.kind]} · {o.city} ·{' '}
                    {o.verified ? statusName(t, 'verified') : statusName(t, 'pending')}
                  </small>
                </div>
                <button
                  disabled={busy}
                  className={cn('btn btn-small', o.verified && 'light')}
                  onClick={() => act({ type: 'verify', id: o.id, expected: o.verified })}
                >
                  {o.verified ? (
                    t('Suspend', 'Suspender', 'Gantung')
                  ) : (
                    <>
                      <ShieldCheck size={16} />
                      {t('Verify', 'Verificar', 'Sahkan')}
                    </>
                  )}
                </button>
              </div>
            ))}
        {tab === 2 &&
          (s.reviews.length ? (
            s.reviews.map((r) => (
              <div className="list-line" key={r.actor + r.reason}>
                <div>
                  <b>
                    #{r.alias} ·{' '}
                    {r.reason === 'rate'
                      ? t('Rate limit', 'Limite de uso', 'Had kadar')
                      : t('Repeated vote', 'Voto repetido', 'Undi berulang')}{' '}
                    × {r.hits}
                  </b>
                  <small>
                    {msDate(r.at, lang)} ·{' '}
                    {statusName(t, r.blocked ? 'blocked' : r.reviewed ? 'cleared' : 'pending')}
                  </small>
                </div>
                <div className="actions">
                  <button
                    className="text-action"
                    disabled={busy}
                    onClick={async () => {
                      const result = await act({ type: 'case', id: r.actor })
                      if (result?.summary) inspect({ item: r, summary: result.summary })
                    }}
                  >
                    {t('Inspect', 'Investigar', 'Periksa')}
                    <ChevronRight size={15} />
                  </button>
                  {r.alias !== s.alias && (
                    <>
                      {!r.reviewed && !r.blocked && (
                        <button
                          className="text-link"
                          disabled={busy}
                          onClick={() => act({ type: 'review', id: r.actor, block: false })}
                        >
                          {t('Dismiss', 'Dispensar', 'Tutup')}
                        </button>
                      )}
                      <button
                        className="btn btn-small light"
                        disabled={busy}
                        onClick={() => act({ type: 'review', id: r.actor, block: !r.blocked })}
                      >
                        {r.blocked
                          ? t('Unblock', 'Desbloquear', 'Nyahsekat')
                          : t('Block', 'Bloquear', 'Sekat')}
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          ) : (
            <p className="empty">{t('No flagged activity.', 'Nenhum alerta.', 'Tiada laporan.')}</p>
          ))}
        {tab === 3 &&
          (s.audit.length ? (
            s.audit.map((entry, i) => (
              <div key={i} className="list-line">
                <b>{entry.subject}</b>
                <span>
                  {statusName(t, entry.action)} · {msDate(entry.at, lang)}
                </span>
              </div>
            ))
          ) : (
            <p className="empty">
              {t(
                'Review actions appear here.',
                'As decisões aparecerão aqui.',
                'Tindakan semakan dipaparkan di sini.',
              )}
            </p>
          ))}
      </div>
      {inspection && (
        <Modal
          close={() => inspect(null)}
          title={
            '#' +
            inspection.item.alias +
            ' · ' +
            t('Activity review', 'Análise de atividade', 'Semakan aktiviti')
          }
        >
          <div className="stack">
            <p>
              {t(
                'Last 24 hours of accepted sponsor picks. Rejected attempts do not spend the budget.',
                'Escolhas patrocinadas válidas nas últimas 24 horas. Tentativas recusadas não gastam o orçamento.',
                'Pilihan penaja yang diterima dalam 24 jam lalu. Percubaan ditolak tidak menggunakan bajet.',
              )}
            </p>
            <dl className="metrics">
              <div>
                <dt>{t('Alerts for this reason', 'Alertas deste tipo', 'Amaran atas sebab ini')}</dt>
                <dd>{inspection.item.hits}</dd>
              </div>
              <div>
                <dt>{t('Accepted picks', 'Escolhas válidas', 'Pilihan diterima')}</dt>
                <dd>{inspection.summary.accepted}</dd>
              </div>
              <div>
                <dt>{t('Distinct animals', 'Animais distintos', 'Haiwan berbeza')}</dt>
                <dd>{inspection.summary.animals}</dd>
              </div>
              <div>
                <dt>{t('Simulated credits', 'Créditos simulados', 'Kredit simulasi')}</dt>
                <dd>{money(inspection.summary.sponsored, true)}</dd>
              </div>
              <div>
                <dt>{t('Last pick', 'Última escolha', 'Pilihan terakhir')}</dt>
                <dd>{inspection.summary.last ? msDate(inspection.summary.last, lang) : '—'}</dd>
              </div>
            </dl>
            <small className="note">
              {inspection.summary.self
                ? t(
                    'A second moderator must review your own activity.',
                    'Outro moderador precisa analisar sua atividade.',
                    'Moderator lain mesti menyemak aktiviti anda.',
                  )
                : t(
                    'Retries can be accidental. Blocking stops future actions and keeps existing records intact.',
                    'Repetições podem ser acidentais. O bloqueio impede novas ações e mantém os registros existentes.',
                    'Percubaan semula boleh berlaku tanpa sengaja. Sekatan menghalang tindakan baharu dan mengekalkan rekod sedia ada.',
                  )}
            </small>
            <button className="btn light" onClick={() => inspect(null)}>
              {t('Back to safety', 'Voltar à segurança', 'Kembali ke keselamatan')}
            </button>
          </div>
        </Modal>
      )}
      {detail && (
        <Modal title={detail.name} close={() => review(null)}>
          <div className="stack">
            <div className="comparison">
              {detail.photos.map((img, i) => (
                <img key={img} alt={detail.name + ' ' + (i + 1)} src={img} />
              ))}
            </div>
            <h3>
              {detail.need} · {money(detail.goal)}
            </h3>
            <small>
              {species(detail, t)} · {age(detail.months, t)} ·{' '}
              {s.organizations.find((o) => o.id === detail.shelter)?.name}
            </small>
            <p>{detail.story}</p>
            <small>
              {t(
                'Check both photos show the same animal and confirm the shelter’s story before publishing.',
                'Verifique se as fotos são do mesmo animal e confirme a história antes de publicar.',
                'Pastikan foto haiwan sama dan sahkan kisah sebelum menerbitkan.',
              )}
            </small>
            <div className="actions">
              {(['live', 'hidden'] as const)
                .filter((status) => detail.status !== status)
                .map((status) => (
                  <button
                    key={status}
                    disabled={busy}
                    className={cn('btn', status === 'hidden' && 'light')}
                    onClick={async () => {
                      if (
                        await act({
                          type: 'moderate',
                          id: detail.id,
                          version: detail.edit_version,
                          status,
                        })
                      )
                        review(null)
                    }}
                  >
                    {status === 'live'
                      ? t('Approve & publish', 'Aprovar e publicar', 'Lulus dan siar')
                      : t('Hide profile', 'Ocultar perfil', 'Sembunyi profil')}
                  </button>
                ))}
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
