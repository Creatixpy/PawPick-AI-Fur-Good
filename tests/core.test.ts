import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { posterDestination, publicCampaignPath } from '../src/lib/links'
import { randomUUID } from 'node:crypto'
import { action } from '../src/lib/validation'
import { posterior, engagement, queue, reverse } from '../src/lib/model'
import { issue, verify } from '../src/lib/session'
import { sen, progress, type Snapshot } from '../src/lib/types'

test('signed cookies cannot be swapped between roles or used after expiration', () => {
  process.env.PAWPICK_SESSION_KEY = randomUUID()
  const t = issue('guest')
  assert.equal(verify('guest', t), t.split('.')[0])
  assert.equal(verify('demo', t), null)
  assert.equal(verify('guest', t + 'A'), null)
  assert.equal(verify('guest', issue('guest', -1)), null)
})
test('money parsing works in MY and BR and rejects fractional sen', () => {
  for (const x of ['0.29', '0,29']) assert.equal(sen(x), 29)
  for (const x of ['0.999', '-2', '3e2', 'Infinity', 'test', '']) assert.equal(sen(x), 0)
  assert.equal(progress(128, 100), 100)
})
test('votes validate quote but never accept actor, spending or role fields', () => {
  const p = { type: 'pick', id: 'fund-milo', animal: 'milo', revision: 1, side: 0, quote: 10 }
  assert(action.safeParse(p).success)
  for (const extra of [
    { actor: 'other' },
    { role: 'admin' },
    { spent: 0 },
    { amount: 100 },
    { side: 2 },
    { revision: 0 },
    { quote: 1.5 },
  ])
    assert(!action.safeParse({ ...p, ...extra }).success)
  assert(!action.safeParse({ type: 'apply', kind: 'admin', name: 'Test', city: 'Ipoh' }).success)
})
test('photo features use the real ONNX companion coefficients', () => {
  assert.throws(() => engagement([1]))
  const a = engagement([1, 1, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0])
  assert(Math.abs(a - 37.99) < 0.01)
})
test('neutral estimates are symmetric with a reversible decision based on current cover', () => {
  const a = posterior(21, 3),
    b = posterior(3, 21)
  assert(Math.abs(a.p + b.p - 1) < 1e-10)
  assert.equal(a.action, 'retain')
  assert.equal(b.action, 'trial')
  assert.equal(posterior(3, 21, 1).action, 'retain')
  assert.equal(posterior(7, 3).action, 'wait')
  assert.equal(posterior(8, 2).action, 'retain')
  assert.equal(posterior(7, 0).action, 'wait')
  assert.equal(posterior(0, 0).p, 0.5)
  assert.equal(posterior(10, 10).priority, posterior(18, 2).priority)
})
test('rare animals emerge first and hidden, exhausted, seen or skipped pairs are excluded', () => {
  const ids = ['rare', 'popular', 'hidden', 'seen', 'empty', 'skipped']
  const tags = Array(12).fill(0)
  const state = {
    animals: ids.map((id) => ({
      id,
      revision: 1,
      shelter: 'a',
      status: id === 'hidden' ? 'hidden' : 'live',
      picked: id === 'seen',
      votes_a: id === 'popular' ? 120 : 0,
      votes_b: 1,
      tags: [tags, tags],
    })),
    campaigns: ids.map((animal) => ({
      animal,
      id: animal,
      sponsor: 'b',
      spent: animal === 'empty' ? 99 : 0,
      rate: 5,
      budget: 100,
      active: true,
      picks: 0,
    })),
    stats: { picks: 2 },
    organizations: [
      { id: 'a', verified: true },
      { id: 'b', verified: true },
    ],
  } as unknown as Snapshot
  assert.deepEqual(
    queue(state, ['skipped']).map((p) => p.pet.id),
    ['rare', 'popular'],
  )
  assert.equal(queue(state, [], 'popular')[0].pet.id, 'popular')
  state.organizations[1].verified = false
  assert.equal(queue(state).length, 0)
})
test('position assignment is stable and balanced across participants', () => {
  const a = Array.from({ length: 1000 }, (_, i) => reverse(i.toString(16), 'milo'))
  assert(a.filter(Boolean).length > 450 && a.filter(Boolean).length < 550)
  assert.equal(a[9], reverse('9', 'milo'))
})
test('a displayed quote is bound to identity, revision, price and expiry', async () => {
  const { acceptsQuote, quote } = await import('../src/lib/session')
  const u = randomUUID(),
    w = randomUUID()
  const p = { id: 'test', revision: 2, quote: 10, animal: 'milo' }
  const proof = quote(w, u, p.animal, p.revision, p.id, p.quote)
  assert(acceptsQuote(w, u, p, proof))
  assert(!acceptsQuote(w, u, { ...p, quote: 11 }, proof))
  assert(!acceptsQuote(w, u, { ...p, revision: 1 }, proof))
  assert(!acceptsQuote(w, randomUUID(), p, proof))
  assert(!acceptsQuote(w, u, p, quote(w, u, p.animal, p.revision, p.id, p.quote, Date.now() - 7210000)))
})

import report from '../public/models/report.json'

test('browser scoring and preference decisions match the executed notebook examples', () => {
  const { tags, scores, scenarios } = report.synthetic_example
  const predictions = tags.map(engagement)
  const close = (a: number, b: number) => assert(Math.abs(a - b) < 1e-9)
  predictions.forEach((p, i) => close(p, scores[i]))
  for (const r of scenarios) {
    const result = posterior(r.a, r.b, r.current as 0 | 1)
    assert.equal(result.action, r.action)
    assert.equal(result.needed, r.needed)
    close(result.p, r.p)
    close(result.priority, r.priority)
    close(result.uncertainty, r.sd)
    assert.equal(result.decisive, r.decisive)
  }
  assert.equal(report.rows, report.training + report.validation + report.held_out)
  assert.equal(report.metrics.ridge.rmse.toFixed(2), report.metrics.mean.rmse.toFixed(2))
  assert(report.bootstrap_delta[0] < 0 && report.bootstrap_delta[1] > 0)
  assert(report.onnx_max_diff < 1e-4)
})
test('the integer gate agrees with the evaluated SD rule across counts and votes', () => {
  for (let n = 0; n <= 250; n++)
    for (let a = 0; a <= n; a++) {
      const actual = posterior(a, n - a)
      const p = (a + 1) / (n + 2)
      assert.equal(
        actual.decisive,
        n >= 8 && Math.abs(p - 0.5) > 1.96 * Math.sqrt((p * (1 - p)) / (n + 3)),
      )
    }
})

import study from '../docs/decision-study.json'
test('actual eligible ordering replays the notebook stream, including ties and a returning Milo', () => {
  const { start, picks, end } = study.trace
  const animals = start.map(([votes_a, votes_b], i) => ({
    id: i === 0 ? 'milo' : 'p' + i,
    votes_a,
    votes_b,
    status: 'live',
    shelter: 'h',
    picked: false,
  }))
  const data = {
    animals,
    organizations: [
      { id: 's', verified: true },
      { id: 'h', verified: true },
    ],
    campaigns: animals.map((a) => ({
      animal: a.id,
      id: a.id,
      active: true,
      rate: 1,
      budget: 100,
      spent: 0,
      picks: 0,
      sponsor: 's',
    })),
    stats: { picks: 0 },
  } as unknown as Snapshot
  for (const [idx, side] of picks) {
    const pair = queue(data)[0]
    assert.equal(pair.pet.id, animals[idx].id)
    pair.pet[side === 0 ? 'votes_a' : 'votes_b']++
  }
  assert.deepEqual(
    animals.map((p) => [p.votes_a, p.votes_b]),
    end,
  )
  assert.deepEqual(study.confirmation.round['240'], report.decision.after)
  assert.deepEqual(study.confirmation.legacy['240'], report.decision.before)
  assert.deepEqual(study.stress.round['240'], report.decision.stress)
})

import { csvCell, spentLabel } from '../src/lib/sponsor'
test('CSV exports preserve labels and neutralize user-controlled formulas', () => {
  assert.equal(csvCell('Meals, "Milo"'), '"Meals, ""Milo"""')
  assert.equal(csvCell('A\nB'), '"A B"')
  for (const s of ['=sum(2)', '+A1', '-1', '   @cmd', '\t＝B1']) assert(csvCell(s).startsWith('"\''))
  assert.equal(csvCell(25), '25')
})
test('positive sponsor spending never rounds to zero or falsely appears complete', () => {
  assert.equal(spentLabel(10, 50000), '0.02%')
  assert.equal(spentLabel(1, 100000000), '<0.01%')
  assert.equal(spentLabel(99999999, 100000000), '>99.99%')
  assert.equal(spentLabel(100, 100), '100%')
})

import { story } from '../src/components/stories'
import type { Pet } from '../src/lib/types'

test('translations never replace edited fixture details with the original story', () => {
  const milo = {
    id: 'milo',
    name: 'Milo',
    need: 'Physiotherapy for Milo',
    story: 'New information for Milo.',
  } as Pet
  assert.deepEqual(story(milo, 'pt'), { need: 'Fisioterapia para Milo', story: milo.story })
  const edited = { ...milo, need: 'Next steps for Milo' }
  assert.deepEqual(story(edited, 'ms'), { need: edited.need, story: edited.story })
})

test('public campaign links never identify private demo profiles or allow arbitrary destinations', () => {
  const id = randomUUID()
  assert.equal(publicCampaignPath(id, true), null)
  assert.equal(publicCampaignPath('unpublished', true), null)
  assert.equal(publicCampaignPath('milo', true), '/campaigns/milo')
  assert.equal(publicCampaignPath(id, false), '/campaigns/' + id)
  for (const external of ['//example.org', 'milo/../../admin', 'milo?token=private', '#'])
    assert.equal(publicCampaignPath(external, false), null)
})

test('printed demo campaign links use only a configured HTTPS origin and existing fixture IDs', () => {
  const site = 'https://pawpick.qzz.io'
  assert.equal(posterDestination('milo', true, site), site + '/campaigns/milo')
  for (const unsafe of [
    '',
    'http://localhost',
    '//example.org',
    'https://example.org/path',
    'https://example.org?ref=one',
    'https://user@example.org',
    'javascript:void(0)',
  ])
    assert.equal(posterDestination('milo', true, unsafe), '/campaigns/milo')
  assert.equal(posterDestination('pippa', true, site), '/')
  assert.equal(posterDestination('milo', false, site), '/campaigns/milo')
})
