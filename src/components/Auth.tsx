'use client'
import { useState } from 'react'
import { Mail, ArrowRight } from 'lucide-react'
import { usePaw, errorText, Link } from './context'
import { Missing } from './PageElements'
import { Mark } from './brand'
export function Auth({
  mode,
  invalidLink,
}: {
  mode: 'login' | 'forgot' | 'password' | 'register'
  invalidLink?: boolean
}) {
  const { s, t, user, open, notify } = usePaw()
  const [pending, set] = useState(false),
    [sent, done] = useState(false)
  if (s.demo) return <Missing />
  const title =
    mode === 'login'
      ? t('Welcome back', 'Boas-vindas de volta', 'Selamat kembali')
      : mode === 'forgot'
        ? t('Reset password', 'Redefinir senha', 'Tetapkan semula kata laluan')
        : mode === 'password'
          ? t('New password', 'Nova senha', 'Kata laluan baharu')
          : t('Create an account', 'Crie uma conta', 'Cipta akaun')
  const signin = mode === 'login',
    signup = mode === 'register'
  async function submit(data: Record<string, string>) {
    set(true)
    try {
      const r = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = await r.json()
      if (!r.ok) {
        notify(errorText(result.error, t))
        return
      }
      if (result.url) location.assign(result.url)
      else if (mode === 'forgot' || result.verify) done(true)
      else location.replace('/impact')
    } catch {
      notify(errorText('network', t))
    } finally {
      set(false)
    }
  }
  return (
    <main className="narrow card-box auth-page">
      <Mark />
      <h1>{sent ? t('Check your inbox', 'Confira seu e-mail', 'Semak e-mel anda') : title}</h1>
      {invalidLink && (
        <p role="alert" className="error-text">
          {errorText('expired', t)}
        </p>
      )}
      {(signup || mode === 'forgot') && !user.emailLinks ? (
        <div className="stack">
          <p>
            {t(
              'Email links are off on this preview. Explore all four roles without an account.',
              'Os links por e-mail estão desativados neste preview. Explore os quatro perfis sem conta.',
              'Pautan e-mel dimatikan untuk pratonton ini. Teroka empat peranan tanpa akaun.',
            )}
          </p>
          <button type="button" className="btn" onClick={() => open('demo')}>
            {t('Explore demo', 'Explorar demo', 'Teroka demo')} <ArrowRight size={17} />
          </button>
          <Link className="text-link align-center" to="/login">
            {t('Back to login', 'Voltar ao login', 'Log masuk')}
          </Link>
        </div>
      ) : sent ? (
        <div className="stack">
          <p>
            {t(
              'If your address is eligible, open the email link in this browser to continue.',
              'Se o endereço for elegível, abra o link do e-mail neste navegador para continuar.',
              'Jika layak, buka pautan e-mel dalam pelayar ini untuk meneruskan.',
            )}
          </p>
          <Link className="btn" to="/login">
            {t('Back to login', 'Voltar ao login', 'Log masuk')}
          </Link>
        </div>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            void submit({
              mode,
              ...Object.fromEntries(Array.from(f.entries()).map(([k, v]) => [k, String(v)])),
            })
          }}
        >
          {(signup || signin) && (
            <small>
              {t(
                'Guest history is linked to this browser. Accounts have a separate history.',
                'Seu histórico de visitante está vinculado a este navegador. O histórico da conta é separado.',
                'Sejarah tetamu terikat dengan pelayar ini. Akaun mempunyai sejarah berasingan.',
              )}
            </small>
          )}
          {(signup || mode === 'forgot') && (
            <small>
              {t(
                'Open the email link in this browser. You can try every role without email in Explore demo.',
                'Abra o link do e-mail neste navegador. Para testar todos os perfis sem e-mail, use Explorar demo.',
                'Buka pautan e-mel dalam pelayar ini. Cuba setiap peranan tanpa e-mel melalui Teroka demo.',
              )}
            </small>
          )}
          {mode !== 'password' && (
            <label>
              {t('Email', 'E-mail', 'E-mel')}
              <input name="email" required type="email" autoComplete="email" maxLength={254} />
            </label>
          )}
          {mode !== 'forgot' && (
            <label>
              {t('Password', 'Senha', 'Kata laluan')}
              <input
                name="password"
                required
                type="password"
                minLength={signin ? 1 : 8}
                maxLength={128}
                autoComplete={signin ? 'current-password' : 'new-password'}
              />
              {!signin && (
                <small>
                  {t('At least 8 characters', 'Pelo menos 8 caracteres', 'Sekurang-kurangnya 8 aksara')}
                </small>
              )}
            </label>
          )}
          {signin && (
            <Link className="text-link" to="/forgot">
              {t('Forgot password?', 'Esqueceu a senha?', 'Lupa kata laluan?')}
            </Link>
          )}
          <button className="btn" disabled={pending}>
            {pending ? <span className="spinner" /> : <Mail size={17} />}
            {signin
              ? t('Log in', 'Entrar', 'Log masuk')
              : mode === 'password'
                ? t('Save password', 'Salvar senha', 'Simpan kata laluan')
                : mode === 'forgot'
                  ? t('Send reset link', 'Enviar link', 'Hantar pautan')
                  : title}
          </button>
          {(signin || signup) && user.google && (
            <button type="button" className="btn light" onClick={() => submit({ mode: 'google' })}>
              {t('Continue with Google', 'Continuar com Google', 'Teruskan dengan Google')}
            </button>
          )}
          <Link className="text-link align-center" to={signin ? '/register' : '/login'}>
            {signin
              ? t('Create an account', 'Criar conta', 'Cipta akaun')
              : t('Back to login', 'Voltar ao login', 'Log masuk')}
          </Link>
          <button type="button" className="text-action align-center" onClick={() => open('demo')}>
            {t('Explore demo', 'Explorar demo', 'Teroka demo')}
            <ArrowRight size={17} />
          </button>
        </form>
      )}
    </main>
  )
}
