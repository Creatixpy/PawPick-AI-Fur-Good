'use client'
import { photoProps } from '@/lib/photos'
import { useState } from 'react'
import validation from '../../../public/models/report.json'
import { Check, Copy, Sparkles } from 'lucide-react'
import { type Pet } from '@/lib/types'
import { learn, posterior, engagement } from '@/lib/model'
import { usePaw, Modal, errorText } from '../context'
import { CoverActions } from './CoverActions'

export function Insights({ pet, close }: { pet: Pet; close: () => void }) {
  const { t, s, lang, busy, notify, act } = usePaw()
  const [result, set] = useState<{ values: number[]; onnx: boolean }>()
  const [working, run] = useState(false)
  const [text, setText] = useState(''),
    [source, setSource] = useState('')
  const m = learn(pet)
  const demoPick = s.demo
    ? s.history.find(
        (entry) => entry.kind === 'pick' && entry.animal === pet.id && entry.revision === pet.revision,
      )?.side
    : null
  const title =
    m.action === 'wait'
      ? t(
          'Keep testing both covers',
          'Continue testando as duas capas',
          'Teruskan menguji kedua-dua foto',
        )
      : m.action === 'retain'
        ? t('Keep cover ', 'Mantenha a capa ', 'Kekalkan foto ') + (pet.cover ? 'B' : 'A')
        : t('Try cover ', 'Experimente a capa ', 'Cuba foto ') + (m.preferred ? 'B' : 'A')
  const [copied, copy] = useState(false)
  const [published, remember] = useState<number | null>(null)
  async function publish(side: 0 | 1) {
    if (side === pet.cover || busy) return
    const saved = await act({ type: 'cover', id: pet.id, revision: pet.revision, side })
    if (saved) remember(side)
  }
  return (
    <Modal
      className="wide"
      close={close}
      title={pet.name + ' · ' + t('Photo insights', 'Análise das fotos', 'Analisis foto')}
    >
      <div className="stack">
        <div className="comparison">
          {pet.photos.map((x, i) => (
            <div key={i}>
              <img {...photoProps(x, 'insight')} alt={pet.name + (i ? ' B' : ' A')} />
              <b>
                {i ? 'B' : 'A'} · {i ? pet.votes_b : pet.votes_a}{' '}
                {(i ? pet.votes_b : pet.votes_a) === 1
                  ? t('pick', 'escolha', 'pilihan')
                  : t('picks', 'escolhas', 'pilihan')}
              </b>
              {result && (
                <small>
                  {t('Proxy', 'Estimativa', 'Proksi')} {result.values[i].toFixed(2)} / 100
                </small>
              )}
              {pet.status === 'live' &&
                (i === pet.cover ? (
                  <span className="cover-label">
                    <Check size={16} />
                    {t('Current cover', 'Capa atual', 'Foto semasa')}
                  </span>
                ) : (
                  <button
                    disabled={busy}
                    className="cover-label pick-cover"
                    onClick={() => publish(i === 0 ? 0 : 1)}
                  >
                    {t('Use cover ', 'Usar capa ', 'Guna foto ')}
                    {i ? 'B' : 'A'}
                  </button>
                ))}
            </div>
          ))}
        </div>
        {pet.status === 'live' && (
          <CoverActions
            key={[pet.id, pet.edit_version, pet.cover, lang].join('.')}
            pet={pet}
            updated={published === pet.cover}
          />
        )}
        <div className="note">
          <h3>{title}</h3>
          {demoPick != null && (
            <p>
              <b>
                {t('Your demo pick', 'Sua escolha na demo', 'Pilihan demo anda')} ·{' '}
                {demoPick === 0 ? 'A' : 'B'}
              </b>{' '}
              {t(
                'Voters see the photos in varying order. This view keeps the upload order.',
                'A ordem varia para quem vota. Aqui mantemos a ordem de envio.',
                'Susunan foto berbeza mengikut pengundi. Di sini, foto mengikut urutan muat naik.',
              )}
            </p>
          )}
          <p>
            {m.n === 0
              ? t(
                  'We have no picks for these photos yet. Try a close portrait alongside a wider shot.',
                  'Ainda não há escolhas. Experimente um retrato ao lado de uma foto mais aberta.',
                  'Belum ada pilihan. Cuba potret dekat berbanding foto lebih luas.',
                )
              : t(
                  'Estimated preference for A',
                  'Preferência estimada por A',
                  'Anggaran keutamaan untuk A',
                ) +
                ' · ' +
                Math.round(100 * m.p) +
                '% · ' +
                t('uncertainty', 'incerteza', 'ketidakpastian') +
                ' ±' +
                Math.round(100 * m.uncertainty) +
                ' pp (1 SD)'}
          </p>
          <p>
            {m.needed === null
              ? t(
                  'Wait for at least eight picks. Review at a set count. At ten votes, 8–2 suggests a trial and 7–3 means wait.',
                  'Espere ao menos oito votos. Defina quando revisar. Em dez votos, 8 a 2 sugere um teste e 7 a 3 pede mais tempo.',
                  'Tunggu sekurang-kurangnya lapan undi. Tetapkan masa semakan. Pada sepuluh undi, cuba jika 8–2 dan tunggu jika 7–3.',
                )
              : t(
                  `At this review a cover needs ${m.needed} of ${m.n} votes. Recheck if the audience changes.`,
                  `Nesta revisão, a capa precisa de ${m.needed} dos ${m.n} votos. Reavalie se o público mudar.`,
                  `Semakan ini memerlukan ${m.needed} daripada ${m.n} undi. Semak semula jika audiens berubah.`,
                )}
          </p>
        </div>
        <Scenario pet={pet} />
        {!result ? (
          <button
            className="btn light"
            disabled={working}
            onClick={async () => {
              run(true)
              try {
                const { runBrowserModel } = await import('@/lib/infer')
                set(await runBrowserModel(pet.tags))
              } catch {
                set({ values: pet.tags.map(engagement), onnx: false })
              } finally {
                run(false)
              }
            }}
          >
            {working ? <span className="spinner" /> : <Sparkles size={17} />}
            {t(
              'Analyze composition on device',
              'Analisar composição no dispositivo',
              'Analisis komposisi pada peranti',
            )}
          </button>
        ) : (
          <b>
            {result.onnx ? 'ONNX Runtime Web' : 'JavaScript'} ·{' '}
            {t('Local inference', 'Inferência local', 'Inferens tempatan')}
          </b>
        )}
        <small>
          {t(
            'Twelve manual photo tags estimate historical engagement. Ridge tied the mean. Only votes guide the cover, and neither measure predicts donations.',
            'Doze atributos manuais estimam engajamento histórico. O ridge empatou com a média. Só os votos orientam a capa. Nenhuma medida prevê doações.',
            'Dua belas tag manual menganggar penglibatan lalu. Ridge setara dengan purata. Hanya undi menentukan cadangan. Kedua-duanya tidak meramalkan derma.',
          )}
        </small>
        <details className="what-if method">
          <summary>
            {t(
              'How reliable is the model?',
              'Qual é a confiabilidade do modelo?',
              'Sejauh mana model ini boleh dipercayai?',
            )}
          </summary>
          <p>
            {t(
              'Historical Pawpularity test set',
              'Teste histórico de Pawpularity',
              'Ujian sejarah Pawpularity',
            )}{' '}
            · {validation.held_out} {t('photos', 'fotos', 'foto')}
          </p>
          <dl className="metrics">
            <div>
              <dt>{t('Mean baseline', 'Referência pela média', 'Purata asas')}</dt>
              <dd>{validation.metrics.mean.rmse.toFixed(2)} RMSE</dd>
            </div>
            <div>
              <dt>{t('Ridge regression', 'Regressão ridge', 'Regresi ridge')}</dt>
              <dd>{validation.metrics.ridge.rmse.toFixed(2)} RMSE</dd>
            </div>
            <div>
              <dt>{t('Pair agreement', 'Concordância entre pares', 'Persetujuan pasangan')}</dt>
              <dd>{(validation.concordance * 100).toFixed(2)}%</dd>
            </div>
          </dl>
          <small>
            {t(
              'Lower RMSE is better. Agreement on unrelated photos was near chance. Each new pair starts with one virtual vote per photo.',
              'Menor RMSE é melhor. A concordância entre fotos distintas ficou perto do acaso. Cada foto começa com um voto virtual.',
              'RMSE lebih rendah lebih baik. Persetujuan foto berbeza hampir rawak. Setiap foto bermula dengan satu undi maya.',
            )}
          </small>
          <Study />
        </details>
        {pet.status === 'live' && (
          <>
            <hr />
            <h3>{t('Campaign copy', 'Texto da campanha', 'Teks kempen')}</h3>
            <button
              className="btn light"
              disabled={busy || working}
              onClick={async () => {
                run(true)
                try {
                  const r = await fetch('/api/paw', {
                    method: 'POST',
                    headers: { 'content-type': 'application/json', 'x-paw-context': s.context },
                    body: JSON.stringify({ type: 'draft', id: pet.id, lang }),
                  })
                  const data = await r.json()
                  if (data.error) notify(errorText(data.error, t))
                  else {
                    setText(data.text)
                    setSource(data.provider)
                    copy(false)
                  }
                } catch {
                  notify(errorText('network', t))
                } finally {
                  run(false)
                }
              }}
            >
              <Sparkles size={17} />
              {t(
                'Draft from verified facts',
                'Criar com dados verificados',
                'Draf daripada fakta disahkan',
              )}
            </button>
            <small>
              {s.demo
                ? t(
                    'Private demo uses the local template.',
                    'Demo privada usa o modelo de texto local.',
                    'Demo peribadi menggunakan templat tempatan.',
                  )
                : t(
                    'If enabled, Groq arranges approved facts. A local template is always available.',
                    'Se habilitado, o Groq organiza os fatos aprovados. Há um modelo local de reserva.',
                    'Jika aktif, Groq menyusun fakta yang diluluskan. Templat tempatan sentiasa tersedia.',
                  )}
            </small>
            {text && (
              <div className="note">
                <p>{text}</p>
                <div className="row between">
                  <small>
                    {source === 'groq'
                      ? 'GroqCloud'
                      : t('Local template', 'Modelo local', 'Templat tempatan')}
                  </small>
                  <button
                    className="text-action"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(text)
                        copy(true)
                      } catch {
                        notify(
                          t(
                            'Select and copy the text.',
                            'Selecione e copie o texto.',
                            'Pilih dan salin teks.',
                          ),
                        )
                      }
                    }}
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    {t('Copy', 'Copiar', 'Salin')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
function Study() {
  const { t, lang } = usePaw()
  const study = validation.decision
  function percent(value: number) {
    return new Intl.NumberFormat(lang === 'pt' ? 'pt-BR' : lang, {
      style: 'percent',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)
  }
  return (
    <section className="study">
      <h3>
        {t('What the voting test found', 'Como os votos se saíram no teste', 'Hasil ujian undian')}
      </h3>
      <p>
        {t(
          'Simulation with 24 pairs and 240 votes per round. Pairs with fewer votes go first. We suggest a cover at eight or more votes when the lead exceeds 1.96 standard deviations.',
          'Simulação com 24 pares e 240 votos por rodada. Pares com menos votos vêm primeiro. Sugerimos uma capa a partir de oito votos e uma vantagem superior a 1,96 desvios-padrão.',
          'Simulasi dengan 24 pasangan dan 240 undi setiap pusingan. Pasangan dengan undi paling sedikit didahulukan. Cadangan memerlukan sekurang-kurangnya lapan undi dan kelebihan melebihi 1.96 sisihan piawai.',
        )}
      </p>
      <dl className="metrics">
        <div>
          <dt>{t('Pairs with a suggestion', 'Pares com sugestão', 'Pasangan dengan cadangan')}</dt>
          <dd>{percent(study.after.coverage)}</dd>
        </div>
        <div>
          <dt>{t('Wrong among suggestions', 'Erros nas sugestões', 'Cadangan salah')}</dt>
          <dd>{percent(study.after.error)}</dd>
        </div>
        <div>
          <dt>{t('Error with closer races', 'Erro em disputas acirradas', 'Ralat jika hampir seri')}</dt>
          <dd>{percent(study.stress.error)}</dd>
        </div>
      </dl>
      <small>
        {t(
          'Even a 50:50 audience can produce a strong lead by chance. At ten votes that happens about 11% of the time. Keep any change reversible.',
          'Mesmo com as chances iguais, pode surgir uma vantagem por acaso. Em dez votos, isso ocorre em cerca de 11% dos casos. Mantenha a opção de voltar atrás.',
          'Kelebihan yang besar boleh berlaku secara kebetulan walaupun peluang sama. Dengan sepuluh undi, ini berlaku kira-kira 11% daripada masa. Pastikan perubahan boleh dibatalkan.',
        )}
      </small>
    </section>
  )
}
function Scenario({ pet }: { pet: Pet }) {
  const { t } = usePaw()
  const [extra, setExtra] = useState(20)
  const [a, change] = useState(10)
  const future = posterior(pet.votes_a + a, pet.votes_b + extra - a, pet.cover)
  const label = future.preferred ? 'B' : 'A'
  return (
    <details className="what-if">
      <summary>
        {t(
          `What if ${extra} more people voted?`,
          `E se mais ${extra} pessoas votassem?`,
          `Bagaimana jika ${extra} orang lagi mengundi?`,
        )}
      </summary>
      <div className="scenario">
        <small>
          {t(
            'Hypothetical only. Does not affect votes or funding.',
            'Cenário hipotético. Não altera votos ou valores.',
            'Senario rekaan. Tidak mengubah undian atau dana.',
          )}
        </small>
        <label className="row between">
          {t('Extra votes', 'Votos extras', 'Undi tambahan')}
          <select
            value={extra}
            onChange={(e) => {
              const n = Number(e.target.value)
              change(Math.round((a * n) / extra))
              setExtra(n)
            }}
          >
            {[8, 9, 10, 12, 20].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="row between">
            <b>A +{a}</b>
            <b>B +{extra - a}</b>
          </span>
          <input
            aria-label={t('Additional votes for A', 'Votos adicionais em A', 'Undi tambahan untuk A')}
            type="range"
            min={0}
            max={extra}
            step={1}
            value={a}
            onChange={(e) => change(Number(e.target.value))}
          />
        </label>
        <p aria-live="polite">
          <strong>
            {future.action === 'wait'
              ? t('Keep comparing', 'Continue comparando', 'Teruskan perbandingan')
              : future.action === 'retain'
                ? t('Keep cover ', 'Mantenha a capa ', 'Kekalkan foto ') + label
                : t('Test cover ', 'Teste a capa ', 'Cuba foto ') + label}
          </strong>
          {' · '}A {pet.votes_a + a} / B {pet.votes_b + extra - a}
          <br />
          {t(
            'Estimated preference for A',
            'Preferência estimada por A',
            'Anggaran keutamaan untuk A',
          )}{' '}
          {Math.round(future.p * 100)}% ±{Math.round(future.uncertainty * 100)} pp (1 SD)
        </p>
      </div>
    </details>
  )
}
