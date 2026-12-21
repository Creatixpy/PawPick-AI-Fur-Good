import type { Lang, T } from './types'
export const translator =
  (locale: Lang): T =>
  (en, pt, ms) =>
    locale === 'pt' ? pt : locale === 'ms' ? ms : en
export const languageCode = (locale: Lang) => (locale === 'pt' ? 'pt-BR' : locale)
