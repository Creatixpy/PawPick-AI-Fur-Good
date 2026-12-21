'use client'

import { usePaw } from '@/components/context'

export default function Loading() {
  const { t } = usePaw()
  return (
    <main className="splash">
      <span className="spinner" aria-hidden="true" />
      <h1>
        <span role="status">{t('Loading PawPick…', 'Carregando PawPick…', 'Memuatkan PawPick…')}</span>
      </h1>
    </main>
  )
}
