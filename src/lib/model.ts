import model from '../../public/models/model.json'
import type { Pet, Snapshot, Pair } from './types'
export const featureNames = model.features
export function engagement(tags: number[]) {
  if (tags.length !== model.weights.length) throw new Error('Expected twelve cover annotations')
  return Math.max(
    1,
    Math.min(
      100,
      model.weights.reduce((a, b, i) => a + b * tags[i], model.bias),
    ),
  )
}
// A neutral Beta(1,1) learns only from choices on this revision. The
// composition diagnostic does not affect either the decision or exposure.
export const minimumPicks = 8
const z = 1.96
export function posterior(a: number, b: number, current: 0 | 1 = 0) {
  const n = a + b
  const p = (a + 1) / (n + 2)
  const uncertainty = Math.sqrt((p * (1 - p)) / (n + 3))
  const preferred = p >= 0.5 ? 0 : 1
  // Smallest integer winning count with a lead strictly above z × SD.
  const needed =
    n < minimumPicks ? null : Math.floor((n + 2) * (0.5 + z / (2 * Math.sqrt(n + 3 + z * z))))
  const decisive = needed !== null && Math.max(a, b) >= needed
  const action = !decisive ? 'wait' : preferred === current ? 'retain' : 'trial'
  return { p, n, uncertainty, preferred, decisive, action, needed, priority: -n }
}
export function learn(pet: Pet) {
  return posterior(pet.votes_a, pet.votes_b, pet.cover)
}
export function eligible(s: Snapshot, pet: Pet) {
  if (!s.demo && s.organizations.some((o) => o.id === pet.shelter && o.mine)) return []
  return s.campaigns
    .filter(
      (c) =>
        c.animal === pet.id &&
        c.active &&
        c.budget - c.spent >= c.rate &&
        s.organizations.some((o) => o.id === c.sponsor && o.verified && (s.demo || !o.mine)),
    )
    .sort((a, b) => a.picks - b.picks || a.id.localeCompare(b.id))
}
// Among eligible pairs, minimize the largest possible posterior uncertainty.
// Equal counts retain snapshot order, as in the notebook. User-selected links
// have precedence only if they qualify for a real, funded comparison.
export function queue(s: Snapshot, skipped: string[] = [], focus?: string): Pair[] {
  const orgs = new Map(
    s.organizations.filter((o) => o.verified && (s.demo || !o.mine)).map((o) => [o.id, o]),
  )
  const excluded = new Set(skipped)
  const funds = new Map<string, Snapshot['campaigns'][number]>()
  for (const fund of s.campaigns) {
    if (!fund.active || fund.budget - fund.spent < fund.rate || !orgs.has(fund.sponsor)) continue
    const best = funds.get(fund.animal)
    if (
      !best ||
      fund.picks < best.picks ||
      (fund.picks === best.picks && fund.id.localeCompare(best.id) < 0)
    )
      funds.set(fund.animal, fund)
  }
  const pool: Pair[] = []
  for (const pet of s.animals) {
    if (pet.status !== 'live' || pet.picked || excluded.has(pet.id)) continue
    const shelter = orgs.get(pet.shelter),
      fund = funds.get(pet.id)
    const sponsor = fund && orgs.get(fund.sponsor)
    if (!shelter || !fund || !sponsor) continue
    pool.push({ pet, fund, shelter, sponsor })
  }
  return pool.sort((a, b) => {
    if (focus && (a.pet.id === focus || b.pet.id === focus))
      return Number(b.pet.id === focus) - Number(a.pet.id === focus)
    return a.pet.votes_a + a.pet.votes_b - (b.pet.votes_a + b.pet.votes_b)
  })
}
// Stable within a session, independent of model score.
export function reverse(alias: string, id: string) {
  let h = parseInt(alias, 16)
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return Boolean((h >>> 6) & 1)
}
