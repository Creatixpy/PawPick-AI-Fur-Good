'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Download, Play } from 'lucide-react'
import { languageCode, translator } from '@/lib/i18n'
import { tourDuration } from '@/lib/tour'
import type { Lang } from '@/lib/types'
import { tracks, chapterList, clock, type TrackCode, type Transcript } from './film'

type Props = { lang: Lang; transcripts: Transcript }
type Captions = TrackCode | 'off'

function showTrack(video: HTMLVideoElement, choice: Captions) {
  // Safari may expose both the embedded MP4 tracks and our WebVTT tracks.
  // Select one copy only. Leave description and chapter tracks untouched.
  const selected = Array.from(video.querySelectorAll('track')).find((t) => t.srclang === choice)
  for (const track of Array.from(video.textTracks)) {
    if (track.kind === 'captions' || track.kind === 'subtitles')
      track.mode = track === selected?.track ? 'showing' : 'disabled'
  }
}

export function Player({ lang, transcripts }: Props) {
  const t = translator(lang)
  const code = languageCode(lang)
  const video = useRef<HTMLVideoElement>(null)
  const seekWhenReady = useRef<number | null>(null)
  const [time, setTime] = useState(0)
  const [failed, fail] = useState(false)
  const [selected, select] = useState<Captions>(code)
  const chapters = chapterList(lang)
  const current = chapters.findLastIndex(({ start }) => time >= start)
  const transcriptCode = selected === 'off' ? code : selected
  const subtitles = t('Subtitles', 'Legendas', 'Sari kata')

  useEffect(() => {
    const player = video.current!
    showTrack(player, code)
    const sync = () => {
      // WebKit briefly disables all external captions while registering
      // the MP4's embedded tracks. Keep the viewer's choice until metadata
      // loads and showTrack can select exactly one copy of the language.
      if (player.readyState === 0 && player.textTracks.length > tracks.length) return
      const active = Array.from(player.textTracks).find(
        (track) => track.mode === 'showing' && ['captions', 'subtitles'].includes(track.kind),
      )
      const match = tracks.find(
        ({ code }) => code === active?.language || code.split('-')[0] === active?.language,
      )
      select(match?.code ?? 'off')
    }
    sync()
    player.textTracks.addEventListener('change', sync)
    return () => player.textTracks.removeEventListener('change', sync)
  }, [code])

  async function jump(start: number) {
    const player = video.current
    if (!player) return
    try {
      const bounds = player.getBoundingClientRect()
      if (bounds.top < 0 || bounds.bottom > window.innerHeight)
        player.scrollIntoView({ block: 'center' })
      // A first click on a chapter may arrive before the lazy media has a timeline.
      seekWhenReady.current = player.readyState === 0 ? start : null
      if (player.readyState !== 0) player.currentTime = start
      player.focus({ preventScroll: true })
      await player.play()
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) fail(true)
    }
  }

  return (
    <div className="watch">
      <div className="screening">
        <video
          ref={video}
          controls
          preload="none"
          playsInline
          poster="/tour/poster.jpg"
          width={1920}
          height={1080}
          aria-label={t('PawPick video tour', 'Guia em vídeo do PawPick', 'Panduan video PawPick')}
          onError={() => fail(true)}
          onPlaying={() => fail(false)}
          onLoadedMetadata={({ currentTarget }) => {
            if (seekWhenReady.current !== null) {
              currentTarget.currentTime = seekWhenReady.current
              seekWhenReady.current = null
            }
            showTrack(currentTarget, selected)
          }}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onSeeked={(e) => setTime(e.currentTarget.currentTime)}
        >
          <source src="/tour/PawPick.mp4" type="video/mp4" onError={() => fail(true)} />
          {tracks.map(({ code: id, label }) => (
            <track
              key={id}
              kind="captions"
              label={label}
              srcLang={id}
              default={code === id}
              src={'/tour/' + id + '.vtt'}
            />
          ))}
          {t(
            'Download the film or read the transcript.',
            'Baixe o filme ou leia a transcrição.',
            'Muat turun video atau baca transkrip.',
          )}
        </video>
        {failed && (
          <p role="alert" className="error-text">
            {t(
              'Playback failed. Try the MP4 or read the transcript below.',
              'Não foi possível reproduzir. Baixe o MP4 ou leia a transcrição abaixo.',
              'Video gagal dimainkan. Cuba MP4 atau baca transkrip di bawah.',
            )}
          </p>
        )}
        <div className="tour-info">
          <span>{tourDuration} · 1080p60</span>
          <label>
            {subtitles}
            <select
              value={selected}
              onChange={(event) => {
                const choice = event.target.value as Captions
                select(choice)
                if (video.current) showTrack(video.current, choice)
              }}
            >
              <option value="off">{t('Off', 'Desativadas', 'Matikan')}</option>
              {tracks.map(({ code, label }) => (
                <option key={code} value={code} lang={code}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <a className="text-link" href="/tour/PawPick.mp4" download="PawPick-1080p60.mp4">
            <Download size={16} aria-hidden />
            {t('Download MP4', 'Baixar MP4', 'Muat turun MP4')} · 73 MB
          </a>
        </div>
        <details className="transcript">
          <summary>
            {t('Read the transcript', 'Ler a transcrição', 'Baca transkrip')}
            <ChevronDown size={19} aria-hidden />
          </summary>
          <div lang={transcriptCode}>
            {transcripts[transcriptCode].map(({ start, end, text }) => (
              <button
                type="button"
                key={start}
                onClick={() => jump(start)}
                aria-current={time >= start && time < end ? 'time' : undefined}
              >
                <span>{clock(start)}</span>
                {text}
              </button>
            ))}
          </div>
        </details>
        <details className="caption-downloads">
          <summary>
            {t('Download subtitles', 'Baixar legendas', 'Muat turun sari kata')}
            <ChevronDown size={19} aria-hidden />
          </summary>
          {tracks.map(({ code, label }) => (
            <div key={code}>
              <span lang={code}>{label}</span>
              {['srt', 'vtt'].map((ext) => (
                <a
                  key={ext}
                  className="text-link"
                  href={'/tour/' + code + '.' + ext}
                  aria-label={label + ' · ' + ext.toUpperCase()}
                  download={'PawPick-1080p60.' + code + '.' + ext}
                >
                  {ext.toUpperCase()}
                </a>
              ))}
            </div>
          ))}
        </details>
      </div>
      <section className="chapters" aria-labelledby="chapter-title">
        <h2 id="chapter-title">{t('Chapters', 'Capítulos', 'Bab')}</h2>
        {chapters.map(({ start, title }, i) => (
          <button
            type="button"
            key={start}
            onClick={() => jump(start)}
            aria-current={current === i ? 'step' : undefined}
          >
            <span>{clock(start)}</span>
            {title}
            {i === current && <Play size={14} fill="currentColor" aria-hidden />}
          </button>
        ))}
      </section>
    </div>
  )
}
