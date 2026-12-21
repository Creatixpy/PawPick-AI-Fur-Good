import type { Lang } from '@/lib/types'
import chapters from './chapters.json'

export const tracks = [
  { code: 'en', label: 'English' },
  { code: 'pt-BR', label: 'Português (BR)' },
  { code: 'ms', label: 'Bahasa Melayu' },
] as const
export type TrackCode = (typeof tracks)[number]['code']
export type Cue = { start: number; end: number; text: string }
export type Transcript = Record<TrackCode, Cue[]>

export function clock(seconds: number) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
export function chapterList(lang: Lang) {
  const column = { en: 1, pt: 2, ms: 3 }[lang]
  return chapters.map((chapter) => ({ start: Number(chapter[0]), title: String(chapter[column]) }))
}

// Parse only the numbered, plain-text WebVTT format shipped with this film.
// The text is rendered as React text nodes, never as HTML.
export function readCues(vtt: string): Cue[] {
  const time = (stamp: string) => {
    const [h, m, s] = stamp.split(':').map(Number)
    return h * 3600 + m * 60 + s
  }
  return vtt
    .trim()
    .split(/\r?\n\r?\n/)
    .slice(1)
    .map((block) => {
      const [, timing, ...text] = block.split(/\r?\n/)
      const [start, end] = timing.split(' --> ').map(time)
      return { start, end, text: text.join(' ') }
    })
}
