'use client'
import { sponsorCsv, spentLabel } from '@/lib/sponsor'
import { photoProps } from '@/lib/photos'
import { useRouter } from 'next/navigation'
import { eligible } from '@/lib/model'
import { useState } from 'react'
import { Download, Edit3, Pause, Play, Plus } from 'lucide-react'
import { type Campaign, money, sen } from '@/lib/types'
import { usePaw, Modal, errorText } from '../context'
import { Numbers } from '../PageElements'
import { statusName } from './status'

export function Sponsor({ org }: { org: string }) {
  const { s, t, act, busy } = usePaw()
  const router = useRouter()
  const campaigns = s.campaigns
    .filter((c) => c.sponsor === org)
    .sort((a, b) => b.picks - a.picks || a.id.localeCompare(b.id))
  const [form, edit] = useState<Campaign | null | undefined>(undefined)
  const spent = campaigns.reduce((a, c) => a + c.spent, 0),
    budget = campaigns.reduce((a, c) => a + c.budget, 0)
  function download() {
    const link = document.createElement('a')
    link.download = 'pawpick-simulation.csv'
    link.href = URL.createObjectURL(
      new Blob([sponsorCsv(s, campaigns)], { type: 'text/csv;charset=utf-8' }),
    )
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 5000)
  }
  return (
    <>
      <Numbers
        items={[
          [t('Budget', 'Orçamento', 'Bajet'), money(budget)],
          [t('Unlocked', 'Liberado', 'Dibuka'), money(spent, true)],
          [t('Remaining', 'Disponível', 'Baki'), money(budget - spent, true)],
          [
            t('Verified picks', 'Escolhas válidas', 'Pilihan sah'),
            campaigns.reduce((a, c) => a + c.picks, 0),
          ],
        ]}
      />
      <section className="section">
        <div className="actions between">
          <h2>{t('Sponsorships', 'Patrocínios', 'Tajaan')}</h2>
          <div className="actions">
            <button className="text-action" disabled={busy} onClick={download}>
              <Download size={16} /> CSV
            </button>
            <button className="btn" disabled={busy} onClick={() => edit(null)}>
              <Plus size={18} />
              {t('New campaign', 'Nova campanha', 'Kempen baharu')}
            </button>
          </div>
        </div>
        {!campaigns.length && (
          <p className="empty">
            {t(
              'Choose a rescue and set your first budget.',
              'Escolha um animal e defina seu orçamento.',
              'Pilih haiwan dan tetapkan bajet.',
            )}
          </p>
        )}
        <div className="fund-grid">
          {campaigns.map((c) => {
            const pet = s.animals.find((p) => p.id === c.animal)
            const status = !c.active
              ? 'paused'
              : c.spent + c.rate > c.budget
                ? 'full'
                : !pet || pet.status !== 'live'
                  ? 'pending'
                  : 'live'
            return (
              <article key={c.id} className="card-box fund">
                <div className="row between">
                  <div className="row">
                    {pet && (
                      <img className="thumb" alt="" {...photoProps(pet.photos[pet.cover], 'thumb')} />
                    )}
                    <div>
                      <h3>{c.title}</h3>
                      <small>{pet?.name || t('Unavailable', 'Indisponível', 'Tidak tersedia')}</small>
                    </div>
                  </div>
                  <small className="pill">
                    {status === 'full' ? t('Complete', 'Encerrado', 'Selesai') : statusName(t, status)}
                  </small>
                </div>
                <div className="progress-box">
                  <div className="row between">
                    <b>
                      {money(c.spent, true)} / {money(c.budget)}
                    </b>
                    <span>{spentLabel(c.spent, c.budget)}</span>
                  </div>
                  <progress max={c.budget} value={c.spent} aria-label={c.title} />
                </div>
                <small>
                  {money(c.rate, true)} {t('per pick', 'por escolha', 'setiap pilihan')} · {c.picks}{' '}
                  {c.picks === 1 ? t('pick', 'escolha', 'pilihan') : t('picks', 'escolhas', 'pilihan')} ·{' '}
                  {c.reach}{' '}
                  {c.reach === 1
                    ? t('participant', 'participante', 'peserta')
                    : t('participants', 'participantes', 'peserta')}
                </small>
                <div className="actions between">
                  <button className="text-action" disabled={busy} onClick={() => edit(c)}>
                    <Edit3 size={16} />
                    {t('Edit budget', 'Editar orçamento', 'Edit bajet')}
                  </button>
                  <button
                    className="btn light btn-small"
                    disabled={busy}
                    onClick={() => act({ type: 'toggle', id: c.id, version: c.edit_version })}
                  >
                    {c.active ? (
                      <>
                        <Pause size={15} />
                        {t('Pause', 'Pausar', 'Jeda')}
                      </>
                    ) : (
                      <>
                        <Play size={15} />
                        {t('Resume', 'Retomar', 'Sambung')}
                      </>
                    )}
                  </button>
                </div>
                {s.demo &&
                  status === 'live' &&
                  pet &&
                  !pet.picked &&
                  eligible(s, pet)[0]?.id === c.id && (
                    <button
                      className="text-action trial-pick"
                      disabled={busy}
                      onClick={async () => {
                        const result = await act({ type: 'demo', role: 'supporter' })
                        if (result?.demo && result.role === 'supporter')
                          router.push('/pick/' + encodeURIComponent(pet.id))
                      }}
                    >
                      {t('Try as supporter', 'Testar como apoiador', 'Cuba sebagai penyokong')} →
                    </button>
                  )}
              </article>
            )
          })}
        </div>
      </section>
      {form !== undefined && <CampaignForm campaign={form} close={() => edit(undefined)} />}
    </>
  )
}
function CampaignForm({ campaign: c, close }: { campaign: Campaign | null; close: () => void }) {
  const { t, s, act, busy, notify } = usePaw()
  const [budget, set] = useState(String(c ? c.budget / 100 : 100))
  const [rate, price] = useState(String(c ? c.rate / 100 : 0.1))
  const cap = sen(budget),
    unit = sen(rate),
    free = cap - (c?.spent ?? 0),
    capacity = unit > 0 && free >= 0 ? Math.floor(free / unit) : 0
  return (
    <Modal
      title={
        c
          ? t('Edit budget', 'Editar orçamento', 'Edit bajet')
          : t('New campaign', 'Nova campanha', 'Kempen baharu')
      }
      close={close}
    >
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const result = await act({
            type: 'campaign',
            id: c?.id,
            version: c?.edit_version,
            title: String(f.get('title')),
            budget: cap,
            rate: unit,
            animal: c?.animal || String(f.get('animal')),
          })
          if (result) {
            close()
            notify(t('Campaign saved.', 'Campanha salva.', 'Kempen disimpan.'))
          }
        }}
      >
        <label>
          {t('Campaign name', 'Nome da campanha', 'Nama kempen')}
          <input required name="title" defaultValue={c?.title} minLength={2} maxLength={80} />
        </label>
        {!c && (
          <label>
            {t('Beneficiary animal', 'Animal beneficiado', 'Haiwan penerima')}
            <select name="animal" required>
              {s.animals
                .filter((a) => a.status === 'live')
                .map((a) => (
                  <option value={a.id} key={a.id}>
                    {a.name} · {s.organizations.find((o) => o.id === a.shelter)?.name}
                  </option>
                ))}
            </select>
          </label>
        )}
        <div className="form-grid">
          <label>
            {t('Budget (RM)', 'Orçamento (RM)', 'Bajet (RM)')}
            <input
              type="number"
              required
              min={Math.max(c?.spent || 1, 1) / 100}
              max={1000000}
              step=".01"
              value={budget}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <label>
            {t('Per pick (RM)', 'Por escolha (RM)', 'Setiap pilihan (RM)')}
            <input
              type="number"
              required
              step=".01"
              min=".01"
              max="100"
              value={rate}
              onChange={(e) => price(e.target.value)}
            />
          </label>
        </div>
        <p className="note" role="status">
          <b>{capacity}</b>{' '}
          {capacity === 1
            ? t(
                'more pick fits in this simulated budget.',
                'nova escolha cabe no orçamento simulado.',
                'pilihan lagi boleh ditaja dalam simulasi ini.',
              )
            : t(
                'more picks fit in this simulated budget.',
                'novas escolhas cabem no orçamento simulado.',
                'pilihan lagi boleh ditaja dalam simulasi ini.',
              )}{' '}
          {t(
            'Changes only affect future picks.',
            'Alterações só afetam escolhas futuras.',
            'Perubahan hanya mempengaruhi pilihan baharu.',
          )}
        </p>
        {cap < unit && <p className="error-text">{errorText('budget', t)}</p>}
        <button className="btn" disabled={busy || unit < 1 || cap < unit || free < 0}>
          {t('Save campaign', 'Salvar campanha', 'Simpan kempen')}
        </button>
      </form>
    </Modal>
  )
}
