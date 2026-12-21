'use client'
import { useRef, useState } from 'react'
import {
  PlayCircle,
  ArrowRight,
  Building2,
  Check,
  ChevronRight,
  Copy,
  HandHeart,
  Heart,
  Image as Photo,
  Landmark,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { tourDuration } from '@/lib/tour'
import { type Role, money, sen } from '@/lib/types'
import { usePaw, roles, Modal, Link } from './context'

export function Popups() {
  const { popup, s, t } = usePaw()
  if (!popup) return null
  if (popup === 'how') return <How />
  if (popup === 'demo') return <Demo />
  if (popup === 'account') return <Account />
  if (popup === 'apply') return <Apply />
  if ('photo' in popup)
    return (
      <Modal className="lightbox" title={popup.alt}>
        <img src={popup.photo} alt={popup.alt} />
      </Modal>
    )
  if ('share' in popup) return <Share url={popup.share} impact={popup.impact} />
  const pet = s.animals.find((p) => p.id === popup.donate)
  if (!pet)
    return <Modal title={t('Campaign unavailable', 'Campanha indisponível', 'Kempen tidak tersedia')} />
  return (
    <Donate id={pet.id} name={pet.name} org={s.organizations.find((o) => o.id === pet.shelter)!.name} />
  )
}
function How() {
  const { t, open, shortcuts, setShortcuts } = usePaw()
  const steps = [
    [
      t('Choose a campaign cover', 'Escolha uma capa', 'Pilih foto kempen'),
      t(
        'Which photo of the same animal would make you stop scrolling? Tap your preferred photo.',
        'Qual foto do mesmo animal faria você parar de rolar a tela? Toque na foto que preferir.',
        'Foto haiwan yang manakah menarik perhatian anda? Tekan foto pilihan anda.',
      ),
    ],
    [
      t('A sponsor covers the cost', 'Um patrocinador cobre o custo', 'Penaja menanggung kos'),
      t(
        'We check each pick for duplicates and available budget. Each accepted pair unlocks the displayed amount once, at no cost to you.',
        'Conferimos duplicatas e saldo. Cada par aceito libera o valor exibido uma única vez, sem custo para você.',
        'Kami menyemak undi berulang dan baki bajet. Setiap pasangan yang diterima membuka nilai tertera sekali sahaja, percuma untuk anda.',
      ),
    ],
    [
      t('Shelters learn what works', 'Abrigos descobrem o que funciona', 'Pusat perlindungan belajar'),
      t(
        'Pairs with fewer votes go first. At a planned review, a clear lead can guide a cover trial. The shelter always decides.',
        'Pares com menos votos aparecem primeiro. Na revisão, uma vantagem clara pode orientar um teste de capa. O abrigo decide.',
        'Pasangan dengan undi paling sedikit didahulukan. Semasa semakan, kelebihan jelas boleh membantu ujian foto. Pusat yang memilih.',
      ),
    ],
  ]
  return (
    <Modal title={t('How it works', 'Como funciona', 'Cara ia berfungsi')}>
      <div className="steps">
        {steps.map(([label, desc], i) => {
          const Icon = [Photo, HandHeart, Sparkles][i]
          return (
            <div key={label}>
              <span className="stamp">
                <Icon size={20} />
              </span>
              <div>
                <h3>{label}</h3>
                <p>{desc}</p>
              </div>
            </div>
          )
        })}
      </div>
      <p className="note">
        {t(
          'Hackathon simulation. Profiles are fictional, photos are AI-generated and no money moves.',
          'Simulação do hackathon. Os perfis são fictícios, as fotos são geradas por IA e não há transações reais.',
          'Simulasi hackathon. Profil rekaan, foto dijana AI dan tiada pemindahan wang.',
        )}
      </p>
      <label className="shortcut-choice">
        <input
          type="checkbox"
          checked={shortcuts}
          onChange={(e) => setShortcuts(e.currentTarget.checked)}
        />
        {t(
          'Keyboard shortcuts (A or B to pick, N for next)',
          'Atalhos de teclado (A ou B para escolher, N para avançar)',
          'Pintasan papan kekunci (A atau B untuk memilih, N untuk seterusnya)',
        )}
      </label>
      <Link to="/walkthrough" className="text-action tour-link">
        <PlayCircle size={18} />
        {t('Watch the demo', 'Assistir à demo', 'Tonton demo')} · {tourDuration}
      </Link>
      <div className="actions">
        <button className="btn" onClick={() => open(null)}>
          {t('Got it', 'Entendi', 'Faham')}
        </button>
        <Link to="/report" className="text-action">
          {t('View funding report', 'Ver relatório', 'Lihat laporan')}
          <ArrowRight size={16} />
        </Link>
      </div>
    </Modal>
  )
}
function Demo() {
  const { t, act, go, busy, s } = usePaw()
  const descriptions: Record<Role, string> = {
    supporter: t(
      'Pick photos, give and track your impact.',
      'Vote, doe e veja seu impacto.',
      'Pilih foto, derma dan jejaki impak anda.',
    ),
    shelter: t(
      'Manage rescues and compare photo insights.',
      'Gerencie animais e analise as fotos.',
      'Urus haiwan dan bandingkan analisis foto.',
    ),
    sponsor: t(
      'Set a budget and review engagement.',
      'Defina o orçamento e veja o engajamento.',
      'Tetapkan bajet dan semak penglibatan.',
    ),
    admin: t(
      'Review activity, profiles and organizations.',
      'Revise atividades, perfis e organizações.',
      'Semak aktiviti, profil dan organisasi.',
    ),
  }
  const names = roles(t)
  const [choosing, choose] = useState('')
  return (
    <Modal
      title={
        s.demo
          ? t('Switch role', 'Trocar perfil', 'Tukar peranan')
          : t('Explore the demo', 'Explore a demonstração', 'Teroka demo')
      }
    >
      <p>
        {s.demo
          ? t(
              'Follow the same pick from another role. Your demo keeps its votes, budget and cover changes.',
              'Acompanhe o mesmo voto em outro perfil. Sua demo mantém os votos, orçamentos e capas.',
              'Ikuti undian yang sama melalui peranan lain. Demo anda menyimpan undi, bajet dan perubahan foto.',
            )
          : t(
              'Start as a Supporter and pick a photo. Switch roles to follow the credit in your private 24-hour demo.',
              'Comece como apoiador e escolha uma foto. Troque de perfil para seguir o crédito na sua demo privada de 24 horas.',
              'Mulakan sebagai Penyokong dan pilih foto. Tukar peranan untuk menjejaki dana dalam demo peribadi anda selama 24 jam.',
            )}
      </p>
      <div className="choices">
        {(Object.keys(names) as Role[]).map((role, i) => {
          const Icon = [UserRound, Heart, Landmark, ShieldCheck][i]
          return (
            <button
              key={role}
              disabled={busy}
              onClick={async () => {
                choose(role)
                const result = await act({ type: 'demo', role })
                choose('')
                if (result) go(role === 'supporter' ? '/' : '/workspace')
              }}
            >
              <span className="stamp">
                <Icon size={21} />
              </span>
              <div>
                <b>{names[role]}</b>
                <small>{descriptions[role]}</small>
              </div>
              {choosing === role ? <span className="spinner" /> : <ChevronRight size={19} />}
            </button>
          )
        })}
      </div>
      <small className="row">
        <LockKeyhole size={15} />
        {t(
          'No account needed. No real payments.',
          'Sem cadastro e sem pagamentos reais.',
          'Tiada akaun atau bayaran sebenar diperlukan.',
        )}
      </small>
    </Modal>
  )
}
function Donate({ id, name, org }: { id: string; name: string; org: string }) {
  const { t, s, act, busy } = usePaw()
  const [monthly, mode] = useState(false),
    [input, set] = useState('25'),
    [gift, done] = useState(0)
  const rid = useRef<string>('')
  const existing = s.plans.some((p) => p.animal === id)
  const amount = sen(input)
  return (
    <Modal
      title={
        gift
          ? t('Thank you!', 'Agradecemos!', 'Terima kasih!')
          : t('Support ', 'Apoie ', 'Sokong ') + name
      }
    >
      {gift ? (
        <div className="stack">
          <div className="big-number">
            {money(gift)}
            {monthly ? t(' / month', ' / mês', ' / bulan') : ''}
          </div>
          <p>
            {t(
              'Your simulated gift was recorded for ',
              'Sua doação simulada foi registrada para ',
              'Derma simulasi anda direkodkan untuk ',
            )}
            {org}.
          </p>
          <Link to="/impact" className="btn">
            {t('My impact', 'Meu impacto', 'Impak saya')}
            <ArrowRight size={18} />
          </Link>
        </div>
      ) : (
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!rid.current) rid.current = crypto.randomUUID()
            const data = await act({ type: 'donate', id, amount, monthly, request: rid.current })
            if (data?.credited) done(data.credited)
          }}
        >
          <p>
            {t('Beneficiary', 'Beneficiário', 'Penerima')} · <b>{org}</b>
          </p>
          <div className="segmented">
            {[t('One time', 'Única', 'Sekali'), t('Monthly', 'Mensal', 'Bulanan')].map((l, i) => (
              <button
                type="button"
                key={i}
                aria-pressed={monthly === !!i}
                disabled={!!i && existing}
                onClick={() => mode(!!i)}
              >
                {l}
              </button>
            ))}
          </div>
          {existing && (
            <Link className="text-link" to="/impact">
              {t('Manage your monthly support', 'Gerenciar apoio mensal', 'Urus sokongan bulanan')}
            </Link>
          )}
          <div className="quick">
            {[10, 25, 50, 100].map((x) => (
              <button
                key={x}
                type="button"
                aria-pressed={amount === x * 100}
                onClick={() => set(x.toString())}
              >
                {money(x * 100)}
              </button>
            ))}
          </div>
          <label>
            {t('Amount (RM)', 'Valor (RM)', 'Amaun (RM)')}
            <input
              required
              inputMode="decimal"
              value={input}
              onChange={(e) => set(e.target.value)}
              maxLength={8}
            />
          </label>
          <small>{t('RM 1 to RM 10,000', 'De RM 1 a RM 10.000', 'RM 1 hingga RM 10,000')}</small>
          <p className="note">
            {monthly
              ? t(
                  'Simulated today and monthly until canceled in My impact. No card or real charges.',
                  'Simulação hoje e todo mês até cancelar em Meu impacto. Sem cartão ou cobrança real.',
                  'Simulasi hari ini dan setiap bulan sehingga dibatalkan di Impak saya. Tiada caj sebenar.',
                )
              : t(
                  'This is a simulation. No payment details or money are needed.',
                  'Esta é uma simulação. Nenhum pagamento ou dado bancário necessário.',
                  'Ini simulasi. Tiada butiran pembayaran atau wang diperlukan.',
                )}
          </p>
          <button className="btn" disabled={busy || amount < 100 || amount > 1000000}>
            <Heart size={18} />
            {t('Simulate ', 'Simular ', 'Simulasi ')}
            {money(amount)}
            {monthly ? t(' monthly', ' por mês', ' sebulan') : ''}
          </button>
        </form>
      )}
    </Modal>
  )
}
function Share({ url, impact }: { url: string; impact?: boolean }) {
  const { t, act, open, busy, s } = usePaw()
  const [copied, copy] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const link = window.location.origin + url
  return (
    <Modal
      title={
        impact
          ? t('Share your impact', 'Compartilhe seu impacto', 'Kongsi impak anda')
          : t('Share this campaign', 'Compartilhe a campanha', 'Kongsi kempen ini')
      }
    >
      <div className="stack">
        <p>
          {impact
            ? t(
                'This public snapshot shows picks and simulated sponsor support. It excludes your name and direct gifts.',
                'Este resumo público mostra votos e apoio simulado. Seu nome e doações diretas ficam privados.',
                'Ringkasan awam menunjukkan pilihan dan tajaan simulasi tanpa nama atau derma peribadi.',
              )
            : s.demo
              ? t(
                  'Friends will see the public campaign. Changes in your private demo stay here.',
                  'Quem receber o link verá a campanha pública. Suas alterações na demo continuam privadas.',
                  'Rakan akan melihat kempen awam. Perubahan dalam demo peribadi anda kekal di sini.',
                )
              : t(
                  'Invite a friend to help choose a cover for this rescue.',
                  'Convide alguém para ajudar a escolher uma capa.',
                  'Jemput rakan memilih foto untuk haiwan ini.',
                )}
        </p>
        <label>
          {t('Share link', 'Link para compartilhar', 'Pautan perkongsian')}
          <input value={link} ref={field} readOnly onFocus={(e) => e.currentTarget.select()} />
        </label>
        <button
          className="btn"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link)
              copy(true)
            } catch {
              field.current?.focus()
              copy(document.execCommand('copy'))
            }
          }}
        >
          {copied ? <Check size={18} /> : <Copy size={18} />}{' '}
          {copied ? t('Copied', 'Copiado', 'Disalin') : t('Copy link', 'Copiar link', 'Salin pautan')}
        </button>
        {impact && (
          <button
            className="text-link"
            disabled={busy}
            onClick={async () => {
              if (await act({ type: 'unshare' })) open(null)
            }}
          >
            {t('Revoke public link', 'Revogar link público', 'Batalkan pautan awam')}
          </button>
        )}
      </div>
    </Modal>
  )
}
function Account() {
  const { t, open, s } = usePaw()
  return (
    <Modal title={t('Your account', 'Sua conta', 'Akaun anda')}>
      <div className="stack">
        <p>
          {roles(t)[s.role]} · #{s.alias}
        </p>
        <Link className="btn" to="/impact">
          {t('My impact', 'Meu impacto', 'Impak saya')}
        </Link>
        {s.role === 'supporter' ? (
          <button className="btn light" onClick={() => open('apply')}>
            {t('Register an organization', 'Cadastrar organização', 'Daftar organisasi')}
          </button>
        ) : (
          <Link className="btn light" to="/workspace">
            {t('Workspace', 'Painel', 'Ruang kerja')}
          </Link>
        )}
        <button
          className="text-link"
          onClick={async () => {
            const r = await fetch('/api/auth', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ mode: 'logout' }),
            })
            if (r.ok) location.replace('/')
          }}
        >
          {t('Log out', 'Sair', 'Log keluar')}
        </button>
      </div>
    </Modal>
  )
}
function Apply() {
  const { t, user, s, busy, act } = usePaw()
  const mine = s.organizations.find((o) => o.mine)
  return (
    <Modal title={t('For organizations', 'Para organizações', 'Untuk organisasi')}>
      <div className="stack">
        <p>
          {t(
            'Join as a shelter or sponsor. An administrator reviews your organization before granting access.',
            'Participe como abrigo ou patrocinador. Um administrador verifica sua organização antes de liberar o acesso.',
            'Sertai sebagai pusat perlindungan atau penaja. Pentadbir akan menyemak organisasi sebelum memberikan akses.',
          )}
        </p>
        {!user.signed ? (
          <Link className="btn" to="/login">
            {t('Log in to apply', 'Entre para solicitar', 'Log masuk untuk memohon')}
          </Link>
        ) : mine ? (
          <p className="note">
            {mine.name} ·{' '}
            {mine.verified
              ? t('Verified', 'Verificada', 'Disahkan')
              : t('Awaiting verification', 'Aguardando verificação', 'Menunggu pengesahan')}
          </p>
        ) : (
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              await act({
                type: 'apply',
                name: String(f.get('name')),
                city: String(f.get('city')),
                kind: f.get('kind') as 'shelter' | 'sponsor',
              })
            }}
          >
            <label>
              {t('Organization type', 'Tipo de organização', 'Jenis organisasi')}
              <select name="kind">
                <option value="shelter">{roles(t).shelter}</option>
                <option value="sponsor">{roles(t).sponsor}</option>
              </select>
            </label>
            <label>
              {t('Organization name', 'Nome da organização', 'Nama organisasi')}
              <input required name="name" minLength={2} maxLength={70} />
            </label>
            <label>
              {t('City', 'Cidade', 'Bandar')}
              <input required name="city" minLength={2} maxLength={60} />
            </label>
            <button className="btn" disabled={busy}>
              <Building2 size={18} />
              {t('Request verification', 'Solicitar verificação', 'Mohon pengesahan')}
            </button>
          </form>
        )}
      </div>
    </Modal>
  )
}
