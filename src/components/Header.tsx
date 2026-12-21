'use client'
import { useEffect, useRef, useState } from 'react'
import NextLink from 'next/link'
import { tourDuration } from '@/lib/tour'
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Globe2,
  Menu,
  UserRound,
  X,
  ChevronRight,
  LogOut,
} from 'lucide-react'
import type { Lang } from '@/lib/types'
import { Link, usePaw, roles, cn } from './context'
import { warmDialog } from './dialogLoader'
import { Brand } from './brand'
export function Header() {
  const { path, s, t, user, go, open, act, setLanguage, lang, busy } = usePaw()
  const [drawer, show] = useState(false),
    [langs, toggle] = useState(false)
  const menu = useRef<HTMLButtonElement>(null)
  const language = useRef<HTMLButtonElement>(null)
  const links = useRef<HTMLElement>(null)
  const nav = [
    ['/', t('Pick a photo', 'Escolher foto', 'Pilih foto')],
    ['/campaigns', t('Campaigns', 'Campanhas', 'Kempen')],
    ['/impact', t('My impact', 'Meu impacto', 'Impak saya')],
    ['/leaderboard', t('Leaderboard', 'Ranking', 'Kedudukan')],
  ]
  if (s.role !== 'supporter') nav.push(['/workspace', t('Workspace', 'Painel', 'Ruang kerja')])
  else nav.push(['/walkthrough', t('Video', 'Vídeo', 'Video') + ' · ' + tourDuration])
  const options: Record<Lang, string> = { en: 'English', pt: 'Português (BR)', ms: 'Bahasa Melayu' }
  useEffect(() => {
    if (!drawer && !langs) return
    // On narrow screens the menu trigger follows the links in document order.
    if (drawer) links.current?.querySelector('a')?.focus({ preventScroll: true })
    const close = (e: Event) => {
      // The clicked icon may already have been replaced by the close icon.
      const hit = (selector: string) =>
        e.composedPath().some((el) => el instanceof Element && el.matches(selector))
      if (!hit('.language')) toggle(false)
      if (!hit('#main-nav, .menu-toggle')) show(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (langs) language.current?.focus()
      if (drawer) menu.current?.focus()
      toggle(false)
      show(false)
    }
    window.addEventListener('click', close)
    window.addEventListener('focusin', close)
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('click', close)
      window.removeEventListener('focusin', close)
      window.removeEventListener('keydown', esc)
    }
  }, [drawer, langs])
  function closeDrawer() {
    if (drawer && links.current?.contains(document.activeElement)) menu.current?.focus()
    show(false)
  }
  function showDemo() {
    closeDrawer()
    open('demo')
  }
  const access = user.signed ? (
    <button
      className="icon-btn"
      aria-label={t('Account', 'Conta', 'Akaun')}
      onClick={() => {
        closeDrawer()
        open('account')
      }}
    >
      <UserRound size={19} />
    </button>
  ) : (
    <button
      className="login"
      onClick={() => {
        show(false)
        go('/login')
      }}
    >
      {t('Log in', 'Entrar', 'Log masuk')}
    </button>
  )
  const demo = (
    <button {...warmDialog} className="btn btn-small" onClick={showDemo}>
      {s.demo
        ? t('Switch role', 'Trocar perfil', 'Tukar peranan')
        : t('Explore demo', 'Explorar demo', 'Teroka demo')}{' '}
      <ArrowUpRight size={17} />
    </button>
  )
  return (
    <>
      {s.demo && (
        <div
          role="region"
          aria-label={t('Demo tools', 'Controles da demo', 'Alat demo')}
          className="demo-bar"
        >
          <button onClick={showDemo}>
            {t('Private demo', 'Demo privada', 'Demo peribadi')} · {roles(t)[s.role]}
            <ChevronDown size={15} />
          </button>
          {s.role !== 'supporter' && path !== '/workspace' && (
            <Link to="/workspace">
              {t('Workspace', 'Painel', 'Ruang kerja')}
              <ChevronRight size={14} />
            </Link>
          )}
          <button
            disabled={busy}
            onClick={async () => {
              if (await act({ type: 'leave' })) window.location.replace('/')
            }}
          >
            {t('Exit demo', 'Sair da demo', 'Keluar demo')}
            <LogOut size={14} />
          </button>
        </div>
      )}
      <header className="topbar">
        <div className="top-inner">
          <NextLink href="/" prefetch={false} className="brand-link" onNavigate={() => show(false)}>
            <Brand />
          </NextLink>
          <nav
            aria-label={t('Main', 'Principal', 'Utama')}
            ref={links}
            id="main-nav"
            className={cn(drawer && 'nav-open')}
          >
            {nav.map(([url, name]) => (
              <NextLink
                prefetch={false}
                key={url}
                href={url}
                aria-current={path === url ? 'page' : undefined}
                className={cn(
                  'nav-item',
                  (path === url ||
                    (url === '/' && path.startsWith('/pick/')) ||
                    (url !== '/' && path.startsWith(url + '/'))) &&
                    'active',
                )}
                onNavigate={closeDrawer}
              >
                {name}
              </NextLink>
            ))}
            <div className="mobile-buttons">
              {!s.demo && access}
              {demo}
            </div>
          </nav>
          <div className="row top-ops">
            <div className="language">
              <button
                aria-label={t('Language · EN', 'Idioma · PT', 'Bahasa · MS')}
                ref={language}
                aria-expanded={langs}
                className="locale"
                onClick={() => {
                  toggle(!langs)
                  show(false)
                }}
              >
                <Globe2 size={18} />
                {lang.toUpperCase()}
                <ChevronDown size={15} />
              </button>
              {langs && (
                <div className="locale-options">
                  {(Object.keys(options) as Lang[]).map((key) => (
                    <button
                      key={key}
                      onClick={() => {
                        setLanguage(key)
                        toggle(false)
                        language.current?.focus()
                      }}
                    >
                      {options[key]}
                      {lang === key && <Check size={16} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {!s.demo && <div className="desktop-account">{access}</div>}
            <div className="desktop-demo">{demo}</div>
            <button
              className="menu-toggle icon-btn"
              aria-label={t('Menu', 'Menu', 'Menu')}
              ref={menu}
              aria-controls="main-nav"
              aria-expanded={drawer}
              onClick={() => {
                toggle(false)
                show(!drawer)
              }}
            >
              {drawer ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
    </>
  )
}
