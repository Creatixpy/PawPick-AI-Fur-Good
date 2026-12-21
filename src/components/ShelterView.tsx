'use client'

import { useRouter } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { usePaw } from './context'
import type { Pet } from '@/lib/types'

export function ShelterView({ pet }: { pet: Pet }) {
  const { act, busy, t } = usePaw()
  const router = useRouter()
  return (
    <button
      className="text-action to-insights"
      disabled={busy}
      onClick={async () => {
        const view = await act({ type: 'demo', role: 'shelter' })
        if (view?.demo && view.role === 'shelter')
          router.push('/workspace/photos/' + encodeURIComponent(pet.id))
      }}
    >
      {t('Shelter view', 'Visão do abrigo', 'Paparan pusat')}
      <ArrowUpRight size={17} />
    </button>
  )
}
