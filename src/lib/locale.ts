import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import type { Lang } from './types'

export const requestPreferences = cache(async () => {
  const jar = await cookies()
  const value = jar.get('paw_lang')?.value
  const language: Lang = value === 'pt' || value === 'ms' ? value : 'en'
  return { language, shortcuts: jar.get('paw_shortcuts')?.value !== 'off' }
})

export async function requestLanguage() {
  return (await requestPreferences()).language
}

export function pageTitle(en: string, pt: string, ms: string) {
  return async function generateMetadata() {
    const lang = await requestLanguage()
    return { title: { en, pt, ms }[lang] }
  }
}
