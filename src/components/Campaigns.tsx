'use client'
import { photoProps } from '@/lib/photos'
import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Check,
  ChevronRight,
  Heart,
  Search,
  Share2,
} from 'lucide-react'
import { type Pet, money, age } from '@/lib/types'
import { usePaw, Link, cn, species } from './context'
import { photoText } from './photoText'
import { story } from './stories'
import { publicCampaignPath } from '@/lib/links'
import { eligible } from '@/lib/model'
import { Missing, Heading, Disclaimer, Numbers } from './PageElements'

function Progress({ pet }: { pet: Pet }) {
  const { t } = usePaw()
  return (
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
        max={pet.goal}
        value={Math.min(pet.raised, pet.goal)}
        aria-label={t('Funding progress', 'Progresso da arrecadação', 'Kemajuan dana')}
      />
    </div>
  )
}
function CampaignCard({ pet }: { pet: Pet }) {
  const { s, t, lang } = usePaw()
  const shelter = s.organizations.find((o) => o.id === pet.shelter)!
  return (
    <Link to={'/campaigns/' + pet.id} className="campaign-card">
      <div className="photo-frame">
        <img
          width="490"
          height="356"
          loading="lazy"
          {...photoProps(pet.photos[pet.cover], 'card')}
          alt={pet.name}
        />
        <span className="card-tag">
          {species(pet, t)} · {age(pet.months, t)}
        </span>
      </div>
      <div className="card-desc">
        <div className="row between">
          <h2>{story(pet, lang).need}</h2>
          <ArrowUpRight size={20} />
        </div>
        <small>{shelter.name}</small>
        <Progress pet={pet} />
      </div>
    </Link>
  )
}
export function Campaigns({ shelter, id }: { shelter?: boolean; id?: string }) {
  const { s, t, lang } = usePaw()
  const [q, setQ] = useState(''),
    [kind, filter] = useState('')
  const org =
    shelter && id
      ? s.organizations.find((o) => o.id === id && o.kind === 'shelter' && o.verified)
      : undefined
  const pets = s.animals.filter(
    (p) =>
      p.status === 'live' &&
      s.organizations.some((o) => o.verified && o.id === p.shelter) &&
      (!org || p.shelter === id),
  )
  const matches = pets.filter(
    (p) =>
      (!kind || kind === p.species) &&
      [p.name, p.need, story(p, lang).need, s.organizations.find((o) => o.id === p.shelter)?.name]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  )
  if (id && !shelter) {
    const pet = pets.find((a) => a.id === id)
    return pet ? <Profile pet={pet} /> : <Missing />
  }
  if (shelter && !org) return <Missing />
  return (
    <main className="wrap">
      {org ? (
        <>
          <Link to="/campaigns" className="crumb">
            {t('All campaigns', 'Todas as campanhas', 'Semua kempen')}
            <ChevronRight size={16} />
          </Link>
          <Heading
            title={org.name}
            desc={
              org.city +
              ' · ' +
              t('Verified shelter profile', 'Perfil de abrigo verificado', 'Profil pusat disahkan')
            }
          >
            <span className="pill">
              <BadgeCheck size={17} />
              {t('Shelter', 'Abrigo', 'Pusat perlindungan')}
            </span>
          </Heading>
          <Numbers
            items={[
              [t('Rescues', 'Animais', 'Haiwan'), pets.length],
              [
                t('Simulated funds', 'Total simulado', 'Dana simulasi'),
                money(pets.reduce((a, b) => a + b.raised, 0)),
              ],
              [
                t('Sponsor support', 'Apoio de marcas', 'Sokongan penaja'),
                money(pets.reduce((a, b) => a + b.sponsored, 0)),
              ],
            ]}
          />
        </>
      ) : (
        <Heading
          title={t('Campaigns', 'Campanhas', 'Kempen')}
          desc={t(
            'Find a rescue to support with a pick or a simulated gift.',
            'Ajude um animal com uma escolha ou uma doação simulada.',
            'Sokong haiwan dengan pilihan foto atau derma simulasi.',
          )}
        >
          <Link to="/report" className="btn light">
            {t('Funding report', 'Relatório', 'Laporan dana')}
            <ArrowRight size={17} />
          </Link>
        </Heading>
      )}
      <div className="filters">
        <div className="segmented">
          {['', 'dog', 'cat'].map((k, i) => (
            <button key={k} aria-pressed={kind === k} onClick={() => filter(k)}>
              {
                [t('All', 'Todos', 'Semua'), t('Dogs', 'Cães', 'Anjing'), t('Cats', 'Gatos', 'Kucing')][
                  i
                ]
              }
            </button>
          ))}
        </div>
        <label className="search">
          <Search size={19} />
          <input
            type="search"
            aria-label={t('Search campaigns', 'Buscar campanhas', 'Cari kempen')}
            value={q}
            placeholder={t(
              'Search by animal or shelter',
              'Buscar animal ou abrigo',
              'Cari haiwan atau pusat',
            )}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
      </div>
      {matches.length ? (
        <div className="cards">
          {matches.map((p) => (
            <CampaignCard key={p.id} pet={p} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h2>{t('No matches', 'Nada encontrado', 'Tiada padanan')}</h2>
          <button
            className="btn light"
            onClick={() => {
              setQ('')
              filter('')
            }}
          >
            {t('Clear filters', 'Limpar filtros', 'Kosongkan penapis')}
          </button>
        </div>
      )}
      <Disclaimer />
    </main>
  )
}
function Profile({ pet }: { pet: Pet }) {
  const { s, t, lang, open } = usePaw()
  const [index, choose] = useState<number>(pet.cover)
  const share = publicCampaignPath(pet.id, s.demo)
  const shelter = s.organizations.find((o) => o.id === pet.shelter)!
  const fund = eligible(s, pet)[0]
  const sponsor = s.organizations.find((o) => o.id === fund?.sponsor)
  const bio = story(pet, lang)
  const alt = [pet.name, photoText(pet.photos[index], t)].filter(Boolean).join(' — ')
  return (
    <main className="wrap">
      <Link to="/campaigns" className="crumb">
        {t('Campaigns', 'Campanhas', 'Kempen')}
        <ChevronRight size={16} />
        {pet.name}
      </Link>
      <article className="profile">
        <div className="gallery">
          <button
            onClick={() => open({ photo: pet.photos[index], alt })}
            aria-label={t('Enlarge', 'Ampliar', 'Besarkan') + ' · ' + alt}
          >
            <img src={pet.photos[index]} alt={alt} width={600} height={480} />
          </button>
          <div className="row">
            {pet.photos.map((url, i) => (
              <button
                aria-pressed={i === index}
                aria-label={t('View photo ', 'Ver foto ', 'Lihat foto ') + (i + 1)}
                onClick={() => choose(i)}
                key={url}
              >
                <img alt="" {...photoProps(url, 'thumb')} width={68} height={60} />
              </button>
            ))}
          </div>
        </div>
        <div className="detail stack">
          <div className="row between">
            <span className="pill">
              {species(pet, t)} · {age(pet.months, t)}
            </span>
            {share && (
              <button className="text-action" onClick={() => open({ share })}>
                <Share2 size={17} />
                {t('Share', 'Compartilhar', 'Kongsi')}
              </button>
            )}
          </div>
          <h1>{bio.need}</h1>
          <Link className="text-action" to={'/shelters/' + shelter.id}>
            <BadgeCheck size={18} />
            {shelter.name}
            <ArrowUpRight size={16} />
          </Link>
          <p>{bio.story}</p>
          <Progress pet={pet} />
          <div className="actions">
            {!pet.picked && fund && (
              <Link to={'/pick/' + pet.id} className="btn">
                <Heart size={18} />
                {t('Pick a photo', 'Escolher foto', 'Pilih foto')}
              </Link>
            )}
            <button
              className={cn('btn', !pet.picked && !!fund && 'light')}
              onClick={() => open({ donate: pet.id })}
            >
              {t('Donate', 'Doar', 'Derma')}
            </button>
          </div>
          {pet.picked ? (
            <p className="row">
              <Check size={18} />
              {t(
                'Your pick is in. Thank you!',
                'Escolha registrada. Agradecemos!',
                'Pilihan direkodkan. Terima kasih!',
              )}
            </p>
          ) : sponsor && fund ? (
            <p className="muted">
              {sponsor.name} · {money(fund.rate, true)}{' '}
              {t('per verified pick', 'por escolha válida', 'setiap pilihan sah')}
            </p>
          ) : (
            <p>
              {t('Waiting for a new sponsor.', 'Aguardando novo patrocínio.', 'Menunggu penaja baharu.')}
            </p>
          )}
          <small>
            {t(
              'Simulated amounts include ',
              'Os valores simulados incluem ',
              'Nilai simulasi termasuk ',
            )}
            {money(pet.opening)}{' '}
            {t('of fictional opening funds.', 'de saldo inicial fictício.', 'baki permulaan rekaan.')}
          </small>
        </div>
      </article>
      <Disclaimer />
    </main>
  )
}
