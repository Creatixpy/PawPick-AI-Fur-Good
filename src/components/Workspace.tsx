'use client'
import dynamic from 'next/dynamic'
import { ChevronDown } from 'lucide-react'
import { usePaw, roles } from './context'
import { Heading, Missing, Disclaimer } from './PageElements'

function LoadingRole() {
  return (
    <div className="splash" role="status">
      <span className="spinner" />
      PawPick
    </div>
  )
}
const Shelter = dynamic(() => import('./workspace/Shelter').then((m) => m.Shelter), {
  loading: LoadingRole,
})
const Sponsor = dynamic(() => import('./workspace/Sponsor').then((m) => m.Sponsor), {
  loading: LoadingRole,
})
const Admin = dynamic(() => import('./workspace/Admin').then((m) => m.Admin), { loading: LoadingRole })

export function Workspace({ photoId }: { photoId?: string }) {
  const { s, t, open } = usePaw()
  if (s.blocked || s.role === 'supporter') return <Missing />
  const org = s.organizations.find((o) => o.kind === s.role && o.mine)
  if (
    photoId &&
    (s.role !== 'shelter' ||
      !org?.verified ||
      !s.animals.some((a) => a.id === photoId && a.shelter === org.id))
  )
    return <Missing />
  return (
    <main className="wrap desk">
      <Heading
        title={org?.name || roles(t)[s.role]}
        desc={
          s.role === 'admin'
            ? t(
                'Review profiles, verify organizations and investigate unusual activity.',
                'Revise perfis, verifique organizações e investigue atividades suspeitas.',
                'Semak profil, sahkan organisasi dan siasat aktiviti luar biasa.',
              )
            : roles(t)[s.role] +
              ' · ' +
              (s.demo
                ? t('Private simulation', 'Simulação privada', 'Simulasi peribadi')
                : t('Organization workspace', 'Painel da organização', 'Ruang organisasi'))
        }
      >
        <button className="btn light" onClick={() => open('how')}>
          {t('How it works', 'Como funciona', 'Cara ia berfungsi')}
          <ChevronDown size={16} />
        </button>
      </Heading>
      {s.role === 'admin' ? (
        <Admin />
      ) : !org?.verified ? (
        <p className="note">
          {t(
            'This organization needs verification.',
            'Esta organização precisa de verificação.',
            'Organisasi perlu disahkan.',
          )}
        </p>
      ) : s.role === 'sponsor' ? (
        <Sponsor org={org.id} />
      ) : (
        <Shelter org={org.id} photoId={photoId} />
      )}
      <Disclaimer />
    </main>
  )
}
