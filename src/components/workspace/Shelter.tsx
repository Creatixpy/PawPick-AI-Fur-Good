'use client'
import { photoProps } from '@/lib/photos'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { BarChart3, Camera, Edit3, Pause, Play, Plus } from 'lucide-react'
import { type Pet, money } from '@/lib/types'
import { usePaw } from '../context'
import { Numbers } from '../PageElements'
import { statusName } from './status'

import dynamic from 'next/dynamic'
const AnimalForm = dynamic(() => import('./AnimalForm').then((m) => m.AnimalForm))
const Insights = dynamic(() => import('./Insights').then((m) => m.Insights))
export function Shelter({ org, photoId }: { org: string; photoId?: string }) {
  const router = useRouter()
  const { s, t, act, busy } = usePaw()
  const pets = s.animals.filter((p) => p.shelter === org)
  const [edit, form] = useState<Pet | null | undefined>(undefined)
  const analyze = pets.find((p) => p.id === photoId)
  return (
    <>
      <Numbers
        items={[
          [t('Animal profiles', 'Perfis de animais', 'Profil haiwan'), pets.length],
          [
            t('Current pair votes', 'Votos nos pares atuais', 'Undian pasangan semasa'),
            pets.reduce((n, p) => n + p.votes_a + p.votes_b, 0),
          ],
          [
            t('Simulated funds', 'Total simulado', 'Dana simulasi'),
            money(pets.reduce((n, p) => n + p.raised, 0)),
          ],
        ]}
      />
      <section className="section">
        <div className="row between flex-wrap">
          <h2>{t('Your rescues', 'Seus animais', 'Haiwan anda')}</h2>
          <button className="btn" disabled={busy} onClick={() => form(null)}>
            <Plus size={19} />
            {t('Add animal', 'Adicionar animal', 'Tambah haiwan')}
          </button>
        </div>
        {!pets.length && (
          <div className="empty">
            <Camera />
            <p>
              {t(
                'Add an animal and two cover options to request review.',
                'Cadastre um animal e duas capas para análise.',
                'Tambah haiwan dan dua foto untuk semakan.',
              )}
            </p>
          </div>
        )}
        {pets.map((p) => (
          <div className="list-line pet-line" key={p.id}>
            <div className="row">
              <img className="thumb" {...photoProps(p.photos[p.cover], 'thumb')} alt="" />
              <div>
                <b>{p.name}</b>
                <small>
                  {statusName(t, p.status)} · {money(p.raised)} / {money(p.goal)}
                </small>
              </div>
            </div>
            <div className="actions">
              <button
                className="btn light btn-small"
                onClick={() => router.push('/workspace/photos/' + encodeURIComponent(p.id))}
              >
                <BarChart3 size={16} />
                {t('Photo insights', 'Analisar fotos', 'Analisis foto')}
              </button>
              <button
                className="text-action"
                onClick={() => form(p)}
                disabled={busy || p.status === 'hidden'}
              >
                <Edit3 size={16} />
                {t('Edit', 'Editar', 'Edit')}
              </button>
              {['live', 'paused'].includes(p.status) && (
                <button
                  className="icon-btn"
                  aria-label={
                    (p.status === 'live'
                      ? t('Pause ', 'Pausar ', 'Jeda ')
                      : t('Resume ', 'Retomar ', 'Sambung ')) + p.name
                  }
                  disabled={busy}
                  onClick={() => act({ type: 'visibility', id: p.id, version: p.edit_version })}
                >
                  {p.status === 'live' ? <Pause size={17} /> : <Play size={17} />}
                </button>
              )}
            </div>
          </div>
        ))}
      </section>
      {edit !== undefined && <AnimalForm pet={edit} close={() => form(undefined)} />}
      {analyze && (
        <Insights
          key={analyze.id + analyze.revision}
          pet={analyze}
          close={() => router.replace('/workspace')}
        />
      )}
    </>
  )
}
