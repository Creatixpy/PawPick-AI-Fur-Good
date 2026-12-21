'use client'
import { rememberLanguage } from './preferences'
import { useRouter } from 'next/navigation'
import type { Lang } from '@/lib/types'
import { translator } from '@/lib/i18n'
export function LanguageChoice({ lang }: { lang: Lang }) {
  const router = useRouter()
  return (
    <select
      className="locale"
      value={lang}
      aria-label={translator(lang)('Language', 'Idioma', 'Bahasa')}
      onChange={(e) => {
        rememberLanguage(e.target.value as Lang)
        router.refresh()
      }}
    >
      <option value="en">English</option>
      <option value="pt">Português (BR)</option>
      <option value="ms">Bahasa Melayu</option>
    </select>
  )
}
