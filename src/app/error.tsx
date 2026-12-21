'use client'

import { useSyncExternalStore } from 'react'
import Link from 'next/link'
import { translator } from '@/lib/i18n'
import { tourDuration } from '@/lib/tour'
import type { Lang } from '@/lib/types'

const subscribe = () => () => {}
function readLanguage(): Lang {
  const lang = document.documentElement.lang
  return lang === 'pt-BR' ? 'pt' : lang === 'ms' ? 'ms' : 'en'
}

export default function ErrorPage({ retry }: { retry: () => void }) {
  // The server snapshot may have failed before PawShell could mount.
  const lang = useSyncExternalStore<Lang>(subscribe, readLanguage, () => 'en')
  const t = translator(lang)
  return (
    <main className="empty reconnect">
      <div>
        <h1>{t('Let’s reconnect.', 'Vamos reconectar.', 'Mari sambung semula.')}</h1>
        <p>
          {t(
            'We couldn’t load the shelter updates. Check your connection and try again.',
            'Não conseguimos carregar as novidades dos abrigos. Confira sua conexão e tente de novo.',
            'Kami tidak dapat memuatkan berita pusat perlindungan. Semak sambungan anda dan cuba lagi.',
          )}
        </p>
        <div className="actions">
          <button className="btn" onClick={retry}>
            {t('Try again', 'Tentar de novo', 'Cuba lagi')}
          </button>
          <Link href="/walkthrough" prefetch={false} className="text-link">
            {t('Watch the demo', 'Assistir à demo', 'Tonton demo')} · {tourDuration}
          </Link>
        </div>
      </div>
    </main>
  )
}
