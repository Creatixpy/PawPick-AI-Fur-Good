export type Role = 'supporter' | 'shelter' | 'sponsor' | 'admin'
export type Lang = 'en' | 'pt' | 'ms'
export type T = (en: string, pt: string, ms: string) => string
export type Organization = {
  id: string
  kind: 'shelter' | 'sponsor'
  name: string
  city: string
  verified: boolean
  mine: boolean
}
export type Pet = {
  edit_version: number
  id: string
  name: string
  shelter: string
  months: number
  species: 'dog' | 'cat' | 'other'
  need: string
  goal: number
  photos: [string, string]
  cover: 0 | 1
  tags: [number[], number[]]
  revision: number
  story: string
  status: 'pending' | 'hidden' | 'paused' | 'live'
  raised: number
  opening: number
  sponsored: number
  votes_a: number
  votes_b: number
  picked: boolean
}
export type Campaign = {
  edit_version: number
  id: string
  sponsor: string
  animal: string
  title: string
  budget: number
  spent: number
  rate: number
  active: boolean
  picks: number
  reach: number
}
export type Activity = {
  id: string
  animal: string
  kind: 'pick' | 'gift' | 'monthly'
  side: 0 | 1 | null
  amount: number
  at: string
  campaign: string | null
  revision: number | null
}
export type Plan = { animal: string; id: string; next: string; amount: number }
export type Stats = {
  picks: number
  unlocked: number
  total: number
  helped: number
  today: number
  shelters_today: number
}
export type Shared = Pick<Stats, 'picks' | 'helped' | 'unlocked'> & { at: string; demo: boolean }
export type Snapshot = {
  context: string
  tickets: Record<string, string>
  role: Role
  demo: boolean
  alias: string
  blocked: boolean
  organizations: Organization[]
  animals: Pet[]
  campaigns: Campaign[]
  history: Activity[]
  stats: Stats
  plans: Plan[]
  leaders: { alias: string; mine: boolean; picks: number; total: number }[]
  reviews: {
    actor: string
    alias: string
    reason: string
    hits: number
    reviewed: boolean
    blocked: boolean
    at: string
  }[]
  audit: { action: string; subject: string; at: string }[]
}
export type CaseSummary = {
  accepted: number
  animals: number
  sponsored: number
  last: string | null
  self: boolean
}
export type Result = Snapshot & {
  summary?: CaseSummary
  credited?: number
  share?: string
  saved?: string
}
export type User = { signed: boolean; google: boolean; emailLinks: boolean }
export type Pair = { pet: Pet; fund: Campaign; sponsor: Organization; shelter: Organization }
export const money = (sen: number, precise = false) =>
  'RM ' +
  (sen / 100).toLocaleString('en-MY', {
    minimumFractionDigits: precise || sen % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  })
export const msDate = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleDateString({ en: 'en-GB', pt: 'pt-BR', ms: 'ms-MY' }[lang], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kuala_Lumpur',
  })
export function age(months: number, t: T) {
  const y = Math.floor(months / 12)
  return y < 1
    ? months + ' ' + (months === 1 ? t('month', 'mês', 'bulan') : t('months', 'meses', 'bulan'))
    : y + ' ' + (y === 1 ? t('year', 'ano', 'tahun') : t('years', 'anos', 'tahun'))
}
export function progress(value: number, goal: number) {
  return Math.min(100, Math.max(0, (value * 100) / goal))
}
export function sen(value: string) {
  return /^\d{1,7}([.,]\d{1,2})?$/.test(value) ? Math.round(Number(value.replace(',', '.')) * 100) : 0
}
