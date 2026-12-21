'use client'
import { useState, useEffect, useRef, useTransition, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { type Lang, type Snapshot, type User, type Result } from '@/lib/types'
import { translator } from '@/lib/i18n'
import { tourDuration } from '@/lib/tour'
import { rememberLanguage, rememberShortcuts } from './preferences'
import { PawContext, Link, errorText, type Popup } from './context'
import { Header } from './Header'
import type { Action } from '@/lib/validation'

const Popups = dynamic(() => import('./Dialogs').then((m) => m.Popups))
type Props = { initial: Snapshot; language: Lang; shortcuts: boolean; user: User; children: ReactNode }

export default function PawShell({
  initial,
  language,
  shortcuts: initialShortcuts,
  user,
  children,
}: Props) {
  const router = useRouter()
  const path = usePathname()
  const [opening, startOpening] = useTransition()
  const [s, set] = useState(initial),
    [lang, setLang] = useState<Lang>(language)
  const [shortcuts, setKeys] = useState(initialShortcuts)
  // The film and writeup can open the role chooser. Creating a private
  // workspace still requires a deliberate role choice, never a GET.
  const params = useSearchParams()
  const fromFilm = path === '/' && params.get('demo') === '1'
  const [popup, setPopup] = useState<Popup>(fromFilm ? 'demo' : null),
    [busy, setBusy] = useState(false),
    lock = useRef(false)
  const [msg, message] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const t = translator(lang)
  const current: User = s.demo ? { signed: false, google: false, emailLinks: false } : user
  function open(next: Popup) {
    if (!next && fromFilm) {
      const url = new URL(window.location.href)
      url.searchParams.delete('demo')
      window.history.replaceState(null, '', url.pathname + url.search + url.hash)
    }
    message('')
    if (next) startOpening(() => setPopup(next))
    else setPopup(null)
  }
  function notify(str: string) {
    if (timer.current) clearTimeout(timer.current)
    message(str)
    timer.current = setTimeout(() => message(''), 5100)
  }
  function setShortcuts(enabled: boolean) {
    setKeys(enabled)
    rememberShortcuts(enabled)
  }
  function setLanguage(l: Lang) {
    setLang(l)
    rememberLanguage(l)
  }

  function go(to: string) {
    // Only used for the three destinations decided by login or demo role.
    if (!['/', '/workspace', '/login'].includes(to)) return
    open(null)
    if (path !== to) router.push(to)
    else window.scrollTo(0, 0)
  }
  useEffect(() => {
    const back = () => setPopup(null)
    window.addEventListener('popstate', back)
    return () => {
      window.removeEventListener('popstate', back)
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])
  const lastPath = useRef(path)
  useEffect(() => {
    if (lastPath.current !== path) {
      document.getElementById('content')?.focus({ preventScroll: true })
      lastPath.current = path
    }
  }, [path])
  async function act(a: Action): Promise<Result | null> {
    if (lock.current) return null
    lock.current = true
    if (timer.current) clearTimeout(timer.current)
    message('')
    setBusy(true)
    const send = async (body: Action) => {
      const r = await fetch('/api/paw', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-paw-context': s.context,
          ...(body.type === 'pick' ? { 'x-paw-pair': s.tickets[body.id] || '' } : {}),
        },
        body: JSON.stringify(body),
      })
      return r.json()
    }
    try {
      const data = await send(a)
      if (data.error) {
        if (data.error === 'session') {
          location.reload()
          return null
        }
        if (['stale', 'duplicate', 'exhausted'].includes(data.error)) {
          const newer = await send({ type: 'refresh' })
          if (newer.animals) set(newer)
        }
        notify(errorText(data.error, t))
        return null
      }
      if (data.animals) set(data)
      return data
    } catch {
      notify(errorText('network', t))
      return null
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return (
    <PawContext.Provider
      value={{
        s,
        user: current,
        t,
        lang,
        path,
        busy,
        popup,
        open,
        go,
        notify,
        act,
        setLanguage,
        shortcuts,
        setShortcuts,
        msg,
      }}
    >
      <a className="skip-main" href="#content">
        {t('Skip to content', 'Pular para conteúdo', 'Langkau ke kandungan')}
      </a>
      <Header />
      <div id="content" tabIndex={-1} key={s.context}>
        {s.blocked && <div className="demo-bar">{errorText('blocked', t)}</div>}
        {children}
      </div>
      <footer className="footer">
        <span>
          PawPick <span>·</span>{' '}
          {t('Every Choice Helps', 'Cada escolha ajuda', 'Setiap pilihan membantu')}
        </span>
        <div className="row">
          <button onClick={() => open('how')}>
            {t('How it works', 'Como funciona', 'Cara ia berfungsi')}
          </button>
          <Link to="/report">{t('Transparency', 'Transparência', 'Ketelusan')}</Link>
          <Link to="/walkthrough">
            {t('Film', 'Filme', 'Filem')} · {tourDuration}
          </Link>
          {!s.demo && (
            <button onClick={() => open('apply')}>
              {t('For organizations', 'Para organizações', 'Untuk organisasi')}
            </button>
          )}
        </div>
      </footer>
      {opening && (
        <div className="toast" role="status">
          <span className="spinner" />
          {t('Opening…', 'Abrindo…', 'Membuka…')}
        </div>
      )}
      {popup && <Popups />}
      {msg && !popup && (
        <div role="alert" className="toast">
          {msg}
        </div>
      )}
    </PawContext.Provider>
  )
}
