import { readFile } from 'node:fs/promises'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Brand } from '@/components/brand'
import { LanguageChoice } from '@/components/LanguageChoice'
import { pageTitle, requestLanguage } from '@/lib/locale'
import { translator } from '@/lib/i18n'
import { Player } from './Player'
import { readCues, tracks, type Transcript } from './film'
import './walkthrough.css'

export const generateMetadata = pageTitle('Video tour', 'Guia em vídeo', 'Panduan video')

// This page remains usable if the database or Auth is unavailable. Keep
// the accessible transcript in sync with the three reviewed caption tracks.
export default async function Walkthrough() {
  const lang = await requestLanguage()
  const t = translator(lang)
  const transcripts = Object.fromEntries(
    await Promise.all(
      tracks.map(async ({ code }) => {
        const text = await readFile(process.cwd() + '/public/tour/' + code + '.vtt', 'utf8')
        return [code, readCues(text)]
      }),
    ),
  ) as Transcript
  return (
    <>
      <header className="topbar">
        <div className="top-inner">
          <Link href="/" prefetch={false}>
            <Brand />
          </Link>
          <LanguageChoice lang={lang} />
        </div>
      </header>
      <main className="wrap walkthrough">
        <div className="page-heading">
          <div>
            <h1>{t('Follow one pick', 'Acompanhe uma escolha', 'Ikuti satu pilihan')}</h1>
            <p>
              {t(
                'See how Milo’s shelter earns ten simulated sen. English AI narration.',
                'Veja como o abrigo do Milo recebe dez sen na simulação. Narração por IA em inglês.',
                'Lihat bagaimana pusat perlindungan Milo menerima sepuluh sen dalam simulasi. Suara AI dalam bahasa Inggeris.',
              )}
            </p>
          </div>
          <Link href="/?demo=1" prefetch={false} className="btn">
            {t('Explore demo', 'Explorar demo', 'Teroka demo')}
            <ArrowRight size={18} />
          </Link>
        </div>
        <Player lang={lang} transcripts={transcripts} />
      </main>
    </>
  )
}
