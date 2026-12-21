import type { Campaign, Snapshot } from './types'
import { progress } from './types'

export function spentLabel(spent: number, budget: number) {
  const pct = progress(spent, budget)
  if (pct === 0 || pct === 100) return pct + '%'
  if (pct < 0.01) return '<0.01%'
  if (pct > 99.99) return '>99.99%'
  return Number(pct.toFixed(2)) + '%'
}

export function csvCell(input: string | number) {
  if (typeof input === 'number') return String(input)
  const oneLine = input.replace(/[\r\n\t]/g, ' ')
  // Neutralize spreadsheet formulas in titles and organization names, even
  // when preceded by whitespace. Quote text and escape double quotes.
  const value = /^\s*[=+\-@＝＋－＠]/u.test(oneLine) ? "'" + oneLine : oneLine
  return '"' + value.replaceAll('"', '""') + '"'
}
export function sponsorCsv(snapshot: Snapshot, campaigns: Campaign[]) {
  const rows = [
    [
      'Campaign ID',
      'Campaign',
      'Animal ID',
      'Animal',
      'Shelter',
      'Allocated (sen)',
      'Unlocked (sen)',
      'Remaining (sen)',
      'Rate (sen)',
      'Picks',
      'Participants',
      'Status',
      'Simulation',
    ],
    ...campaigns.map((c) => {
      const pet = snapshot.animals.find((p) => p.id === c.animal)
      const shelter = snapshot.organizations.find((o) => o.id === pet?.shelter)
      const status = !c.active
        ? 'paused'
        : c.spent + c.rate > c.budget
          ? 'complete'
          : !shelter?.verified || pet?.status !== 'live'
            ? 'pending'
            : 'active'
      return [
        c.id,
        c.title,
        c.animal,
        pet?.name ?? 'Unavailable',
        shelter?.name ?? 'Unavailable',
        c.budget,
        c.spent,
        c.budget - c.spent,
        c.rate,
        c.picks,
        c.reach,
        status,
        'Yes',
      ]
    }),
  ]
  return '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}
