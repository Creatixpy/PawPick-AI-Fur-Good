'use client'
import { useState } from 'react'
import { ArrowRight, Upload } from 'lucide-react'
import { type Pet, sen } from '@/lib/types'
import { maxPhotoBytes } from '@/lib/photos'
import { featureNames } from '@/lib/model'
import { usePaw, Modal, errorText } from '../context'

export function AnimalForm({ pet, close }: { pet: Pet | null; close: () => void }) {
  const { s, act, t, busy, notify } = usePaw()
  const [photos, change] = useState<[string, string]>(pet?.photos || ['', ''])
  const [tags, tag] = useState<[number[], number[]]>(pet?.tags || [Array(12).fill(0), Array(12).fill(0)])
  const samples = s.demo
    ? s.animals.filter(
        (a) =>
          a.photos[0] === '/pets/' + a.id + '-a.webp' && a.photos[1] === '/pets/' + a.id + '-b.webp',
      )
    : []
  const selected = samples.find((a) => a.photos[0] === photos[0] && a.photos[1] === photos[1])
  const [uploading, upload] = useState(-1)
  const [issue, error] = useState('')
  const labels = [
    t('Subject focus', 'Foco no animal', 'Fokus subjek'),
    t('Eyes', 'Olhos', 'Mata'),
    t('Face', 'Rosto', 'Muka'),
    t('Near', 'Perto', 'Dekat'),
    t('Action', 'Ação', 'Aksi'),
    t('Accessory', 'Acessório', 'Aksesori'),
    t('Group', 'Grupo', 'Kumpulan'),
    t('Collage', 'Montagem', 'Kolaj'),
    t('Human', 'Humano', 'Manusia'),
    t('Occlusion', 'Obstrução', 'Terlindung'),
    t('Info', 'Texto', 'Maklumat'),
    t('Blur', 'Desfoque', 'Kabur'),
  ]
  async function uploadFile(file: File, i: number) {
    error('')
    upload(i)
    try {
      if (file.size > maxPhotoBytes) throw new Error('photo')
      const r = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': file.type, 'x-paw-context': s.context },
        body: file,
      })
      if (!r.headers.get('content-type')?.includes('application/json')) throw new Error('storage')
      const d = await r.json()
      if (!d.url) throw new Error(d.error)
      // Never combine fixtures with uploads, or carry annotations to a new image.
      const keepOther = photos[1 - i].startsWith('/api/media/')
      const other = keepOther ? photos[1 - i] : ''
      const blank = () => Array(featureNames.length).fill(0)
      change(i ? [other, d.url] : [d.url, other])
      tag((prev) => {
        const retained = keepOther ? prev[1 - i] : blank()
        return i ? [retained, blank()] : [blank(), retained]
      })
    } catch (e) {
      error(errorText((e as Error).message, t))
    } finally {
      upload(-1)
    }
  }
  return (
    <Modal
      className="wide"
      close={close}
      title={
        pet
          ? t('Edit profile', 'Editar perfil', 'Edit profil')
          : t('Add animal', 'Adicionar animal', 'Tambah haiwan')
      }
    >
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          if (!photos.every(Boolean) || photos[0] === photos[1]) {
            error(
              t(
                'Add two different photos of this animal.',
                'Adicione duas fotos diferentes deste animal.',
                'Tambah dua foto berbeza haiwan ini.',
              ),
            )
            return
          }
          const data = await act({
            type: 'animal',
            id: pet?.id,
            revision: pet?.revision,
            version: pet?.edit_version,
            name: String(f.get('name')),
            species: f.get('species') as Pet['species'],
            months: Number(f.get('months')),
            goal: sen(String(f.get('goal'))),
            need: String(f.get('need')),
            story: String(f.get('story')),
            photos,
            tags,
          })
          if (data) {
            close()
            notify(
              t(
                'Sent for administrator review.',
                'Enviado para análise do administrador.',
                'Dihantar untuk semakan pentadbir.',
              ),
            )
          }
        }}
      >
        <div className="form-grid">
          <label>
            {t('Name', 'Nome', 'Nama')}
            <input name="name" required maxLength={40} defaultValue={pet?.name} />
          </label>
          <label>
            {t('Species', 'Espécie', 'Spesies')}
            <select name="species" defaultValue={pet?.species}>
              <option value="dog">{t('Dog', 'Cachorro', 'Anjing')}</option>
              <option value="cat">{t('Cat', 'Gato', 'Kucing')}</option>
              <option value="other">{t('Other', 'Outro', 'Lain')}</option>
            </select>
          </label>
          <label>
            {t('Age in months', 'Idade em meses', 'Umur dalam bulan')}
            <input name="months" type="number" required min={1} max={420} defaultValue={pet?.months} />
          </label>
          <label>
            {t('Goal (RM)', 'Meta (RM)', 'Sasaran (RM)')}
            <input
              name="goal"
              type="number"
              step="0.01"
              min={1}
              max={1000000}
              required
              defaultValue={pet ? pet.goal / 100 : undefined}
            />
          </label>
        </div>
        <label>
          {t('Fundraising title', 'Título da campanha', 'Tajuk kempen')}
          <input name="need" required minLength={3} maxLength={100} defaultValue={pet?.need} />
        </label>
        <label>
          {t('Verified story', 'História verificada', 'Kisah disahkan')}
          <textarea
            name="story"
            required
            minLength={5}
            maxLength={800}
            rows={3}
            defaultValue={pet?.story}
          />
        </label>
        <h3>
          {t('Two photos of the same rescue', 'Duas fotos do mesmo animal', 'Dua foto haiwan yang sama')}
        </h3>
        <small>
          {t(
            'JPG, WebP or PNG · Up to 3 MB each, at least 240 px per side. Use photos you may share. Tags are optional.',
            'JPG, WebP ou PNG · Até 3 MB e pelo menos 240 px de cada lado. Use fotos que possa compartilhar. Atributos opcionais.',
            'JPG, WebP atau PNG · Maksimum 3 MB setiap foto, minimum 240 piksel setiap sisi. Gunakan foto yang dibenarkan untuk dikongsi. Tag adalah pilihan.',
          )}
        </small>
        {s.demo && (
          <label>
            {t('Or try a sample pair', 'Ou use um par de exemplo', 'Atau cuba pasangan contoh')}
            <select
              value={selected?.id || ''}
              disabled={uploading !== -1}
              onChange={(e) => {
                const sample = samples.find((a) => a.id === e.target.value)
                if (sample) {
                  change(sample.photos)
                  tag(sample.tags)
                  error('')
                }
              }}
            >
              <option value="" disabled>
                {t('Select photos', 'Escolha fotos', 'Pilih foto')}
              </option>
              {samples.map((a) => (
                <option value={a.id} key={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {selected && (
          <small>
            {t(
              'An upload replaces both sample photos.',
              'Enviar uma foto remove as duas fotos de exemplo.',
              'Muat naik menggantikan kedua-dua foto contoh.',
            )}
          </small>
        )}
        <div className="comparison">
          {photos.map((src, i) => (
            <div key={i}>
              {src && <img alt={i ? 'B' : 'A'} src={src} />}
              <label className="file-input">
                {uploading === i ? <span className="spinner" /> : <Upload size={16} />}{' '}
                {t('Photo', 'Foto', 'Foto')} {i ? 'B' : 'A'}
                <input
                  type="file"
                  disabled={uploading !== -1}
                  accept="image/webp,image/jpeg,image/png"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (file) void uploadFile(file, i)
                  }}
                />
              </label>
              <details>
                <summary>
                  {t('Photo tags', 'Atributos', 'Tag foto')} ({tags[i].filter(Boolean).length})
                </summary>
                {featureNames.map((k, j) => (
                  <label className="check" key={k}>
                    <input
                      type="checkbox"
                      checked={!!tags[i][j]}
                      onChange={() => {
                        const next = structuredClone(tags)
                        next[i][j] = 1 - next[i][j]
                        tag(next)
                      }}
                    />
                    {labels[j]}
                  </label>
                ))}
              </details>
            </div>
          ))}
        </div>
        <small>
          {t(
            'New or edited profiles are hidden until an administrator approves them. Changing photos starts a new vote.',
            'Perfis novos ou editados ficam ocultos até aprovação. Mudar fotos reinicia a votação.',
            'Profil baharu atau dikemas kini disembunyikan sehingga diluluskan. Foto baharu memulakan undian baharu.',
          )}
        </small>
        {issue && (
          <p className="error-text" role="alert">
            {issue}
          </p>
        )}
        <button className="btn" disabled={busy || uploading !== -1}>
          {t('Send for review', 'Enviar para análise', 'Hantar untuk semakan')}
          <ArrowRight size={17} />
        </button>
      </form>
    </Modal>
  )
}
