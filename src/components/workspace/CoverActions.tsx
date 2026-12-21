'use client'
import { useEffect, useState } from 'react'
import { Download, ImageDown } from 'lucide-react'
import { posterDestination } from '@/lib/links'
import { type Pet, money } from '@/lib/types'
import { Link, usePaw } from '../context'
import { story } from '../stories'
import './poster.css'

export function CoverActions({ pet, updated }: { pet: Pet; updated: boolean }) {
  const { t, busy } = usePaw()
  const [visible, show] = useState(false)
  return (
    <>
      <div className="cover-action">
        <small role="status">
          {updated
            ? t(
                'Cover updated. Picks and funding are unchanged.',
                'Capa atualizada. Os votos e valores foram mantidos.',
                'Foto dikemas kini. Undi dan dana tidak berubah.',
              )
            : t(
                'Choose the photo that leads the campaign.',
                'Escolha a imagem principal da campanha.',
                'Pilih foto utama untuk kempen.',
              )}
        </small>
        <div className="row flex-wrap">
          <Link className="text-link" to={'/campaigns/' + pet.id}>
            {t('View campaign', 'Ver campanha', 'Lihat kempen')}
          </Link>
          <button
            className="text-action"
            aria-expanded={visible}
            disabled={busy}
            onClick={() => show(!visible)}
          >
            <ImageDown size={17} />
            {visible
              ? t('Hide poster', 'Ocultar cartaz', 'Sembunyikan poster')
              : t('Create poster', 'Criar cartaz', 'Buat poster')}
          </button>
        </div>
      </div>
      {visible && <Poster pet={pet} />}
    </>
  )
}

function Poster({ pet }: { pet: Pet }) {
  const { s, lang, t } = usePaw()
  const [image, setImage] = useState('')
  const [failed, fail] = useState(false)
  const destination = posterDestination(pet.id, s.demo)
  const organization = s.organizations.find((o) => o.id === pet.shelter)?.name || ''
  const { need } = story(pet, lang)
  const { cover, photos, name, goal } = pet
  useEffect(() => {
    let disposed = false,
      url = ''
    async function prepare() {
      try {
        const { drawPoster } = await import('@/lib/poster')
        const poster = await drawPoster({
          pet: { cover, photos, name, goal },
          organization,
          need,
          destination,
          lang,
        })
        if (disposed) return
        url = URL.createObjectURL(poster)
        setImage(url)
      } catch {
        if (!disposed) fail(true)
      }
    }
    void prepare()
    return () => {
      disposed = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [cover, photos, name, goal, lang, organization, need, destination])
  if (failed)
    return (
      <p role="alert">
        {t(
          'Could not prepare the poster. Check the photo and try again.',
          'Não foi possível criar o cartaz. Verifique a foto e tente novamente.',
          'Poster tidak dapat disediakan. Semak foto dan cuba lagi.',
        )}
      </p>
    )
  if (!image)
    return (
      <div role="status" className="row">
        <span className="spinner" />
        {t('Preparing poster…', 'Criando cartaz…', 'Menyediakan poster…')}
      </div>
    )
  const coverLabel = t('Cover', 'Capa', 'Foto') + ' ' + (cover ? 'B' : 'A')
  return (
    <figure className="campaign-poster">
      <img
        src={image}
        alt={[coverLabel, name, organization, need, money(goal)].join(' · ')}
        width={1080}
        height={1350}
      />
      <figcaption>
        <h3>{t('Campaign poster', 'Cartaz da campanha', 'Poster kempen')}</h3>
        <small>{coverLabel} · 1080 × 1350 px</small>
        <p>
          {destination === '/'
            ? t(
                'This rescue is private. The QR code opens the PawPick homepage.',
                'Este perfil é privado. O QR abre a página inicial do PawPick.',
                'Profil ini peribadi. Kod QR membuka laman utama PawPick.',
              )
            : s.demo
              ? t(
                  'The QR code opens the public campaign. Your edits stay in this demo.',
                  'O QR abre a campanha pública. Suas alterações ficam nesta demo.',
                  'Kod QR membuka kempen awam. Suntingan anda kekal dalam demo ini.',
                )
              : t(
                  'The QR code opens the campaign. Save a new poster after a change.',
                  'O QR abre a campanha. Salve outro cartaz após cada alteração.',
                  'Kod QR membuka kempen. Simpan poster baharu selepas perubahan.',
                )}
        </p>
        <a
          className="btn btn-small"
          href={image}
          download={'PawPick-cover-' + (cover ? 'B' : 'A') + '.jpg'}
        >
          <Download size={16} />
          {t('Download JPG', 'Baixar JPG', 'Muat turun JPG')}
        </a>
        <small>
          {t(
            'Created on this device. Nothing posted.',
            'Criado neste dispositivo. Nada foi publicado.',
            'Dicipta pada peranti ini. Tiada siaran dibuat.',
          )}
        </small>
      </figcaption>
    </figure>
  )
}
