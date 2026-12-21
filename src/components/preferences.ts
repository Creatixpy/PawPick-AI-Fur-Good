import { languageCode } from '@/lib/i18n'
import type { Lang } from '@/lib/types'

// These readable preferences are never used for authorization.
function remember(name: 'paw_lang' | 'paw_shortcuts', value: Lang | 'on' | 'off') {
  document.cookie =
    name +
    '=' +
    value +
    '; Max-Age=31536000; Path=/; SameSite=Lax' +
    (location.protocol === 'https:' ? '; Secure' : '')
}
export function rememberLanguage(lang: Lang) {
  remember('paw_lang', lang)
  document.documentElement.setAttribute('lang', languageCode(lang))
}
export function rememberShortcuts(active: boolean) {
  remember('paw_shortcuts', active ? 'on' : 'off')
}
