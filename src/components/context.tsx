'use client'
import { createContext, useContext, useLayoutEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import NextLink from 'next/link'
import type { Lang, Pet, Result, Role, Snapshot, T, User } from '@/lib/types'
import type { Action } from '@/lib/validation'
export type Popup =
  | 'how'
  | 'demo'
  | 'account'
  | 'apply'
  | { donate: string }
  | { photo: string; alt: string }
  | { share: string; impact?: boolean }
  | null
export type State = {
  s: Snapshot
  path: string
  msg: string
  user: User
  lang: Lang
  t: T
  busy: boolean
  popup: Popup
  open: (v: Popup) => void
  go: (path: string) => void
  notify: (msg: string) => void
  setLanguage: (l: Lang) => void
  shortcuts: boolean
  setShortcuts: (enabled: boolean) => void
  act: (a: Action) => Promise<Result | null>
}
export const PawContext = createContext<State | null>(null)
export function usePaw() {
  const v = useContext(PawContext)
  if (!v) throw new Error('Missing PawPick context')
  return v
}
export function Link({
  to,
  children,
  className = '',
  label,
}: {
  to: string
  children: React.ReactNode
  className?: string
  label?: string
}) {
  const { open, path } = usePaw()
  return (
    <NextLink
      prefetch={false}
      href={to}
      className={className}
      aria-label={label}
      aria-current={path === to ? 'page' : undefined}
      onNavigate={() => open(null)}
    >
      {children}
    </NextLink>
  )
}
export function roles(t: T): Record<Role, string> {
  return {
    supporter: t('Supporter', 'Apoiador', 'Penyokong'),
    shelter: t('Shelter', 'Abrigo', 'Pusat perlindungan'),
    sponsor: t('Sponsor', 'Patrocinador', 'Penaja'),
    admin: t('Administrator', 'Administrador', 'Pentadbir'),
  }
}
export function species(p: Pet, t: T) {
  return p.species === 'dog'
    ? t('Dog', 'Cachorro', 'Anjing')
    : p.species === 'cat'
      ? t('Cat', 'Gato', 'Kucing')
      : t('Animal', 'Animal', 'Haiwan')
}
export function Modal({
  title,
  children,
  className = '',
  close,
}: {
  title: string
  children?: React.ReactNode
  className?: string
  close?: () => void
}) {
  const { open, t, msg } = usePaw(),
    dialog = useRef<HTMLDialogElement>(null),
    id = useId()
  const dismiss = close ?? (() => open(null))
  // Close before React detaches the element so the browser can restore focus.
  useLayoutEffect(() => {
    const d = dialog.current!
    const opener = document.activeElement
    d.showModal()
    return () => {
      d.close()
      if (
        opener instanceof HTMLElement &&
        opener.isConnected &&
        document.activeElement === document.body
      )
        opener.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      className={'modal ' + className}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) {
          const b = dialog.current.getBoundingClientRect()
          if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
            dismiss()
        }
      }}
    >
      <div className="row between modal-head">
        <h2 id={id}>{title}</h2>
        <button className="icon-btn" aria-label={t('Close', 'Fechar', 'Tutup')} onClick={dismiss}>
          <X />
        </button>
      </div>
      {children}
      {msg && (
        <p className="error-text" role="alert">
          {msg}
        </p>
      )}
    </dialog>
  )
}
export function cn(...args: (string | undefined | false | null)[]) {
  return args.filter(Boolean).join(' ')
}
export function errorText(e: string, t: T) {
  const errors: Record<string, string> = {
    session: t(
      'Your session changed. Refresh this page.',
      'Sua sessão mudou. Atualize a página.',
      'Sesi berubah. Muat semula halaman.',
    ),
    reused: t(
      'This pair has been tested before. Choose a new photo.',
      'Este par já foi testado. Escolha uma foto nova.',
      'Pasangan ini pernah diuji. Pilih foto baharu.',
    ),
    related: t(
      'Your organization cannot fund its own picks.',
      'Sua organização não pode financiar os próprios votos.',
      'Organisasi anda tidak boleh membiayai undi sendiri.',
    ),
    reversed: t(
      'Swapping the two photos cannot start a new vote.',
      'Inverter as fotos não inicia uma nova votação.',
      'Menukar kedudukan foto tidak memulakan undian baharu.',
    ),
    duplicate: t(
      'This interaction was already recorded.',
      'Esta interação já foi registrada.',
      'Interaksi ini sudah direkodkan.',
    ),
    rate: t(
      'This activity has reached its limit. Try again later.',
      'Você atingiu o limite desta atividade. Tente mais tarde.',
      'Aktiviti ini telah mencapai had. Cuba lagi kemudian.',
    ),
    invalid: t(
      'Check the details and try again.',
      'Confira os dados e tente novamente.',
      'Semak butiran dan cuba lagi.',
    ),
    forbidden: t(
      'You do not have access to this action.',
      'Você não tem acesso a esta ação.',
      'Anda tiada akses kepada tindakan ini.',
    ),
    blocked: t(
      'Your activity is under review.',
      'Sua atividade está em análise.',
      'Aktiviti anda sedang disemak.',
    ),
    budget: t(
      'The budget must cover spending and the amount per pick.',
      'O orçamento precisa cobrir o gasto e o valor por escolha.',
      'Bajet mesti meliputi perbelanjaan dan nilai pilihan.',
    ),
    exhausted: t(
      'The sponsor budget has been fully used. Choose another pair.',
      'O orçamento acabou. Escolha outro par.',
      'Bajet penaja telah habis. Pilih pasangan lain.',
    ),
    stale: t(
      'This changed while you were viewing it. Reopen it to review the latest version.',
      'Houve uma mudança. Abra o item de novo para revisar a versão atual.',
      'Maklumat telah berubah. Buka semula untuk menyemak versi terkini.',
    ),
    plan: t(
      'You already support this pet monthly. Manage it in My impact.',
      'Você já apoia este animal mensalmente. Veja Meu impacto.',
      'Anda sudah menaja haiwan ini. Lihat Impak saya.',
    ),
    expired: t(
      'This link or session has expired.',
      'O link ou a sessão expirou.',
      'Pautan atau sesi tamat.',
    ),
    auth: t(
      'Check your email and password.',
      'Confira o e-mail e a senha.',
      'Semak e-mel dan kata laluan anda.',
    ),
    verify: t(
      'Please verify your email before signing in.',
      'Confirme o e-mail antes de entrar.',
      'Sahkan e-mel anda dahulu.',
    ),
    email: t(
      'Email delivery unavailable. Please try later or explore the demo.',
      'E-mail indisponível. Tente mais tarde ou explore a demo.',
      'E-mel tidak tersedia. Cuba nanti atau teroka demo.',
    ),
    password: t(
      'Use a new password of at least 8 characters.',
      'Use uma nova senha com 8 caracteres ou mais.',
      'Gunakan kata laluan baharu sekurang-kurangnya 8 aksara.',
    ),
    limit: t(
      'You reached the workspace limit.',
      'Você atingiu o limite deste espaço.',
      'Had ruang dicapai.',
    ),
    photo: t(
      'Choose a JPG, PNG or WebP up to 3 MB, at least 240 px on both sides.',
      'Use JPG, PNG ou WebP até 3 MB com pelo menos 240 px de cada lado.',
      'Pilih JPG, PNG atau WebP sehingga 3 MB, sekurang-kurangnya 240 px setiap sisi.',
    ),
    storage: t(
      'Photo upload failed. Try again.',
      'Erro no envio. Tente novamente.',
      'Muat naik gagal. Cuba lagi.',
    ),
  }
  return (
    errors[e] ||
    t(
      'Couldn’t connect. Try again.',
      'Falha na conexão. Tente novamente.',
      'Gagal menyambung. Cuba lagi.',
    )
  )
}
