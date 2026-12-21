'use client'
import { publicCampaignPath } from '@/lib/links'
import { ShelterView } from './ShelterView'
import { photoProps } from '@/lib/photos'
import { useState, useEffect, useRef, useMemo, useEffectEvent } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleHelp,
  Expand,
  Heart,
  Info,
  RefreshCw,
  SkipForward,
  Share2,
} from 'lucide-react'
import { age, money, progress, type Pair } from '@/lib/types'
import { queue, reverse, learn } from '@/lib/model'
import { usePaw, cn, Link } from './context'
import { photoText } from './photoText'
import { warmDialog } from './dialogLoader'
import { Bowl, HeartDoodle, Mark, Spark } from './brand'

type Receipt = { pair: Pair; side: number; value: number; flipped: boolean }
export function Pick({ focus }: { focus?: string }) {
  const { s, t, act, open, busy, popup, shortcuts } = usePaw()
  const [skipped, setSkipped] = useState<string[]>([])
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const [pending, setPending] = useState<number>()
  const [failed, setFailed] = useState<string[]>([])
  const nextBtn = useRef<HTMLButtonElement>(null),
    firstBtn = useRef<HTMLButtonElement>(null)
  const [targeted, target] = useState(Boolean(focus))
  const next = useMemo(
    () => queue(s, skipped, targeted ? focus : undefined)[0],
    [s, skipped, focus, targeted],
  )
  const unavailable = targeted && !receipt && next?.pet.id !== focus
  const pair = receipt?.pair || next
  const flip = receipt?.flipped ?? (pair && reverse(s.alias, pair.pet.id))
  const indexes = flip ? [1, 0] : [0, 1]
  const ready =
    !!pair &&
    !unavailable &&
    !receipt &&
    !busy &&
    !s.blocked &&
    !pair.pet.photos.some((x) => failed.includes(x))
  async function choose(idx: number) {
    if (!ready) return
    setPending(idx)
    const result = await act({
      type: 'pick',
      id: pair.fund.id,
      animal: pair.pet.id,
      revision: pair.pet.revision,
      side: idx as 0 | 1,
      quote: pair.fund.rate,
    })
    if (result?.credited) {
      const updated = result.animals.find((a) => a.id === pair.pet.id)!
      const funded = result.campaigns.find((c) => c.id === pair.fund.id) ?? pair.fund
      setReceipt({
        pair: { ...pair, pet: updated, fund: funded },
        side: idx,
        flipped: flip,
        value: result.credited,
      })
      requestAnimationFrame(() => nextBtn.current?.focus({ preventScroll: true }))
    }
    setPending(undefined)
  }
  function advance() {
    target(false)
    if (!receipt) setSkipped((prev) => [...prev, pair.pet.id])
    setReceipt(null)
    requestAnimationFrame(() => firstBtn.current?.focus({ preventScroll: true }))
  }
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (
      !shortcuts ||
      event.isComposing ||
      document.querySelector('nav.nav-open,.locale-options') ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.repeat ||
      popup ||
      document.querySelector('dialog[open]') ||
      !pair
    )
      return
    if (
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLTextAreaElement ||
      event.target instanceof HTMLSelectElement
    )
      return
    const k = event.key.toLowerCase()
    if (ready && (k === 'a' || k === 'b')) {
      event.preventDefault()
      void choose(indexes[k === 'a' ? 0 : 1])
    }
    if (receipt && (k === 'arrowright' || k === 'n')) {
      event.preventDefault()
      advance()
    }
  })
  useEffect(() => {
    const handle = (event: KeyboardEvent) => onKey(event)
    document.addEventListener('keydown', handle)
    return () => document.removeEventListener('keydown', handle)
  }, [])
  if (unavailable)
    return (
      <main className="wrap" id="main">
        <div className="empty finish">
          <Mark />
          <h1>
            {t(
              'This pair is unavailable',
              'Este par não está disponível',
              'Pasangan ini tidak tersedia',
            )}
          </h1>
          <p>
            {t(
              'You may have already voted, or the campaign may have ended. You can still browse other rescues.',
              'Talvez você já tenha votado ou a campanha tenha terminado. Você ainda pode ver outros animais.',
              'Anda mungkin sudah mengundi atau kempen telah tamat. Anda masih boleh melihat haiwan lain.',
            )}
          </p>
          <div className="actions">
            {next && (
              <Link className="btn" to="/">
                {t('Find another pair', 'Ver outro par', 'Cari pasangan lain')}
                <ChevronRight size={17} />
              </Link>
            )}
            <Link className="text-action" to="/campaigns">
              {t('View campaigns', 'Ver campanhas', 'Lihat kempen')}
            </Link>
          </div>
        </div>
      </main>
    )
  if (!pair) return <Finished skipped={skipped} reset={() => setSkipped([])} />
  const { pet, shelter, fund, sponsor } = pair
  const done = Math.min(5, s.stats.today)
  const pct = progress(pet.raised, pet.goal)
  const alternatives = [
    t('First photo', 'Primeira foto', 'Foto pertama'),
    t('Second photo', 'Segunda foto', 'Foto kedua'),
  ]
  const selected = receipt ? receipt.side : 0
  const support = learn(pet)
  const count = selected === 0 ? pet.votes_a : pet.votes_b
  const choice = receipt && support.n >= 2 ? Math.round((count / support.n) * 100) : null
  return (
    <main id="main" className="pick-page">
      <section className="pick-intro">
        <div className="pick-title">
          {!receipt ? (
            <>
              <Spark />
              <h1>
                {t('Pick ', 'Escolha a melhor foto de ', 'Pilih foto terbaik ')}
                <em>
                  {pet.name}
                  {t('’s', '', '')}
                </em>
                {t(' best photo', '', '')}
              </h1>
              <HeartDoodle />
            </>
          ) : (
            <>
              <Spark />
              <h1>
                <em>{money(receipt.value, true)}</em>
                {t(' unlocked!', ' liberados!', ' dibuka!')}
              </h1>
              <HeartDoodle />
            </>
          )}
        </div>
        <div className="subtitle" role="status" aria-live="polite">
          {receipt ? (
            <span>
              {t('Simulated support for ', 'Apoio simulado para ', 'Sokongan simulasi untuk ')}
              <strong>{shelter.name}</strong>.{' '}
              {choice === null
                ? t(
                    'You made the first pick for this pair.',
                    'Você fez a primeira escolha deste par.',
                    'Anda membuat pilihan pertama untuk pasangan ini.',
                  )
                : t(
                    choice + '% picked this photo.',
                    choice + '% escolheram esta foto.',
                    choice + '% memilih foto ini juga.',
                  )}
            </span>
          ) : (
            <span>
              {t(
                'Pick a cover to unlock ',
                'Escolha uma capa e libere ',
                'Pilih foto kempen untuk membuka ',
              )}
              <strong>{money(fund.rate, true)}</strong>
              {t(' in simulated support for ', ' em apoio simulado para ', ' dana simulasi untuk ')}
              <Link to={'/shelters/' + shelter.id}>{shelter.name}</Link>
              {t(', at no cost to you.', ', sem custo para você.', ', percuma untuk anda.')}
            </span>
          )}
        </div>
      </section>
      <section
        className="photo-match"
        aria-label={t(
          'Compare two campaign covers',
          'Compare duas capas de campanha',
          'Bandingkan dua foto kempen',
        )}
      >
        {indexes.map((idx, pos) => {
          const label = pos === 0 ? 'A' : 'B',
            photo = pet.photos[idx],
            chosen = receipt?.side === idx
          const alt = pet.name + ' — ' + (photoText(photo, t) || alternatives[pos])
          const action = t('Pick ', 'Escolher ', 'Pilih ') + label
          const response =
            support.n < 2
              ? chosen
                ? t('Your pick', 'Sua escolha', 'Pilihan anda')
                : label
              : Math.round(((idx === 0 ? pet.votes_a : pet.votes_b) / support.n) * 100) + '%'
          const accessibleLabel = failed.includes(photo)
            ? t('Photo unavailable', 'Foto indisponível', 'Foto tidak tersedia') + ' · ' + label
            : receipt
              ? response === label
                ? label
                : response + ' · ' + label
              : action
          return (
            <div
              key={pet.id + idx}
              className={cn('photo-side', chosen && 'chosen', receipt && !chosen && 'dim')}
            >
              <button
                ref={pos === 0 ? firstBtn : undefined}
                className="photo-vote"
                onClick={() => choose(idx)}
                aria-keyshortcuts={shortcuts && ready ? label : undefined}
                aria-label={accessibleLabel + ' · ' + pet.name}
                aria-describedby={'photo-info-' + label}
                disabled={!ready}
                aria-pressed={!!chosen}
              >
                {!failed.includes(photo) ? (
                  <img
                    alt={alt}
                    {...photoProps(photo)}
                    width="987"
                    height="793"
                    loading="eager"
                    fetchPriority="high"
                    onError={() => setFailed((p) => [...p, photo])}
                  />
                ) : (
                  <span className="unavailable">
                    {t('Photo unavailable', 'Foto indisponível', 'Foto tidak tersedia')}
                  </span>
                )}
                <span id={'photo-info-' + label} className="sr-only">
                  {alt}
                </span>
                <span className="photo-shade" />
                <span className="vote-label">
                  {receipt ? (
                    <>
                      {chosen ? <Check size={20} strokeWidth={3} /> : null}
                      {response}
                    </>
                  ) : pending === idx ? (
                    <span className="spinner" />
                  ) : (
                    <>
                      <Heart strokeWidth={2.15} size={21} />
                      {action}
                    </>
                  )}
                </span>
              </button>
              <button
                {...warmDialog}
                className="zoom"
                aria-label={t('Enlarge photo ', 'Ampliar foto ', 'Besarkan foto ') + label}
                onClick={() => open({ photo, alt })}
              >
                <Expand size={18} />
              </button>
            </div>
          )
        })}
        <div className="versus" aria-hidden="true">
          {receipt ? <Check size={27} strokeWidth={3} /> : t('or', 'ou', 'atau')}
        </div>
      </section>
      {receipt ? (
        <div className="receipt-tools row between">
          <div>
            <strong>{money(s.stats.unlocked, true)}</strong>{' '}
            {t('unlocked by you', 'liberados por você', 'telah anda buka')}
          </div>
          <button className="btn" ref={nextBtn} onClick={advance}>
            {next
              ? t('Next pair', 'Próximo par', 'Pasangan seterusnya')
              : t('Finish', 'Concluir', 'Selesai')}
            <ArrowRight size={18} />
          </button>
          {s.demo && s.role === 'supporter' && shelter.mine ? (
            <ShelterView pet={pet} />
          ) : publicCampaignPath(pet.id, s.demo) ? (
            <button className="text-action" onClick={() => open({ share: '/campaigns/' + pet.id })}>
              <Share2 size={17} />
              {t('Share', 'Compartilhar', 'Kongsi')}
            </button>
          ) : (
            <Link className="text-action" to="/impact">
              {t('Impact', 'Impacto', 'Impak')}
            </Link>
          )}
        </div>
      ) : (
        <div className="match-tools">
          <button {...warmDialog} className="text-action hint" onClick={() => open('how')}>
            <CircleHelp size={17} />
            {t('How it works', 'Como funciona', 'Cara ia berfungsi')}
          </button>
          <Link to="/impact" className="goal-link">
            <span>{t('Daily goal', 'Meta diária', 'Sasaran harian')}</span>
            <span className="paw-track">
              {[1, 2, 3, 4, 5].map((i) => (
                <span className={cn(i <= done && 'earned')} key={i}>
                  <Mark />
                </span>
              ))}
            </span>
            <strong>{done}/5</strong>
          </Link>
          <button className="text-action skip" disabled={busy} onClick={advance}>
            {t('Skip pair', 'Pular par', 'Langkau')}
            <SkipForward size={17} />
          </button>
        </div>
      )}
      <section className="campaign-ribbon">
        <Link to={'/campaigns/' + pet.id} className="pet-mini">
          <img {...photoProps(pet.photos[pet.cover])} alt="" width={54} height={54} />
          <div>
            <strong>
              {t('Meet ', 'Conheça ', 'Kenali ')}
              {pet.name} <ArrowUpRight size={16} />
            </strong>
            <small>
              {age(pet.months, t)} · {shelter.city}
            </small>
          </div>
        </Link>
        <div className="progress-box">
          <div className="row between">
            <span>
              <b>{money(pet.raised)}</b> {t('raised', 'arrecadados', 'terkumpul')}
            </span>
            <span>
              {money(pet.goal)} {t('goal', 'meta', 'sasaran')}
            </span>
          </div>
          <progress
            value={pct}
            max="100"
            aria-label={t('Progress to goal', 'Progresso da meta', 'Kemajuan sasaran')}
          />
        </div>
        <Link to="/report" className="sponsor-mini">
          <Bowl />
          <div>
            <small>{t('Sponsored by', 'Patrocínio', 'Ditaja oleh')}</small>
            <b>{sponsor.name}</b>
          </div>
        </Link>
      </section>
      {receipt && (
        <div className="receipt-trace">
          <span>
            <strong>{sponsor.name}</strong> → {shelter.name} ·{' '}
            <strong>{money(receipt.value, true)}</strong>
          </span>
          <span>
            {money(fund.budget - fund.spent, true)}{' '}
            {t('left in this budget', 'restantes no orçamento', 'baki dalam bajet ini')}
          </span>
          <Link className="text-link" to={'/report?animal=' + encodeURIComponent(pet.id)}>
            {t('See the credit', 'Ver o crédito', 'Lihat kredit')} <ArrowUpRight size={15} />
          </Link>
        </div>
      )}
      <p className="sim-note">
        <Info size={14} />
        {t(
          'Fictional rescue profiles · AI-generated photos',
          'Perfis fictícios · Fotos geradas por IA',
          'Profil rekaan · Foto dijana AI',
        )}
      </p>
    </main>
  )
}
function Finished({ skipped, reset }: { skipped: string[]; reset: () => void }) {
  const { t, s } = usePaw()
  return (
    <main className="wrap" id="main">
      <div className="empty finish">
        <Mark />
        <h1>
          {skipped.length
            ? t('All caught up', 'Tudo em dia', 'Semuanya selesai')
            : t('Every pick helped.', 'Cada escolha ajudou.', 'Setiap pilihan membantu.')}
        </h1>
        <p>
          {t('You unlocked ', 'Você liberou ', 'Anda membuka ')}
          {money(s.stats.unlocked, true)}
          {t(
            ' in simulated support. Each photo pair can count once.',
            ' em apoio simulado. Cada par só conta uma vez.',
            ' dalam bantuan simulasi. Setiap pasangan hanya dikira sekali.',
          )}
        </p>
        <div className="actions">
          {skipped.length > 0 && (
            <button className="btn light" onClick={reset}>
              <RefreshCw size={17} />
              {t('Revisit skipped pairs', 'Rever pares pulados', 'Lihat pasangan dilangkau')}
            </button>
          )}
          <Link className="btn" to="/impact">
            {t('See my impact', 'Ver meu impacto', 'Lihat impak saya')}
            <ChevronRight size={17} />
          </Link>
          <Link className="text-action" to="/campaigns">
            {t('View campaigns', 'Ver campanhas', 'Lihat kempen')}
          </Link>
        </div>
      </div>
    </main>
  )
}
