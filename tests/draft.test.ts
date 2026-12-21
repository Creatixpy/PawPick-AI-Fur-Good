import { strict as assert } from 'node:assert'
import { registerHooks } from 'node:module'
import { test } from 'node:test'

// In a plain Node test, use the server condition of Next's marker package.
// Neither this hook nor these test doubles are included in the app build.
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    return nextResolve(
      specifier === 'server-only' ? 'next/dist/compiled/server-only/empty.js' : specifier,
      context,
    )
  },
})
const load = import('../src/lib/draft').finally(() => hooks.deregister())
const facts = {
  name: 'Milo',
  species: 'dog',
  months: 24,
  need: 'Physiotherapy for Milo',
  story: 'Milo likes to play with a tennis ball.',
}
const text =
  'Physiotherapy for Milo. Milo likes to play with a tennis ball. Choose a cover to unlock simulated sponsor support.'
const local = { provider: 'template', text }

test('a missing provider key or a private demo keeps the story on PawPick', async (t) => {
  const { draft } = await load
  const blocked = t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('Forbidden in test')
  })
  delete process.env.GROQ_API_KEY
  assert.deepEqual(await draft(facts, 'en', true), local)
  process.env.GROQ_API_KEY = 'test-only'
  assert.deepEqual(await draft(facts, 'en', false), local)
  assert.match((await draft(facts, 'pt', false)).text, /Escolha uma foto/)
  assert.match((await draft(facts, 'ms', false)).text, /Pilih foto/)
  assert.equal(blocked.mock.callCount(), 0)
})

test('a limited, unavailable or invalid provider falls back without using unverified copy', async (t) => {
  const { draft } = await load
  process.env.GROQ_API_KEY = 'test-only'
  const content = (order: unknown) =>
    Response.json({
      choices: [{ message: { content: JSON.stringify({ order, text: 'An invented appeal' }) } }],
    })
  const responses = [
    () => new Response(null, { status: 429 }),
    () => {
      throw new Error('simulated failure')
    },
    () => new Response('not JSON'),
    () => content([0, 1, 3]),
    () => content([0, 2, 2, 3]),
    () => content([0, 3, 2]),
    () => content([7, 2, 3]),
    () => content([0, '2', 3]),
  ]
  let index = 0
  const provider = t.mock.method(globalThis, 'fetch', async () => responses[index++]())
  for (let i = 0; i < responses.length; i++) assert.deepEqual(await draft(facts, 'en', true), local)
  assert.equal(provider.mock.callCount(), responses.length)
})

test('a mocked valid provider can select and order only existing sentences', async (t) => {
  const { draft } = await load
  process.env.GROQ_API_KEY = 'test-only'
  const provider = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      choices: [
        { message: { content: JSON.stringify({ order: [0, 2, 3], text: 'Unverified diagnosis' }) } },
      ],
    }),
  )
  assert.deepEqual(await draft(facts, 'en', true), {
    provider: 'groq',
    text: 'Meet Milo. Milo likes to play with a tennis ball. Choose a cover to unlock simulated sponsor support.',
  })
  assert.equal(provider.mock.callCount(), 1)
})
