import { z } from 'zod'
const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,59}$/)
const text = (n: number, m = 2) =>
  z
    .string()
    .trim()
    .min(m)
    .max(n)
    .regex(/^[^<>\u0000-\u0008]+$/)
const positive = z.number().int().positive().max(2147483647)
const amount = positive.max(100000000)
const tags = z.array(z.number().int().min(0).max(1)).length(12)
const photo = z
  .string()
  .regex(/^(?:\/pets\/[a-z]+-[ab]\.webp|\/api\/media\/[a-zA-Z0-9_-]{24}_[a-f0-9]{64}\.webp)$/)
export const language = z.enum(['en', 'pt', 'ms'])
export const action = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('pick'),
    id,
    animal: id,
    side: z.union([z.literal(0), z.literal(1)]),
    revision: positive,
    quote: amount,
  }),
  z.strictObject({
    type: z.literal('donate'),
    id,
    request: z.uuid(),
    amount: amount.min(100).max(1000000),
    monthly: z.boolean(),
  }),
  z.strictObject({ type: z.literal('cancel'), id: z.uuid() }),
  z.strictObject({
    type: z.literal('demo'),
    role: z.enum(['supporter', 'shelter', 'sponsor', 'admin']),
  }),
  z.strictObject({ type: z.literal('leave') }),
  z.strictObject({ type: z.literal('refresh') }),
  z.strictObject({ type: z.literal('share') }),
  z.strictObject({ type: z.literal('unshare') }),
  z.strictObject({
    type: z.literal('apply'),
    kind: z.enum(['shelter', 'sponsor']),
    name: text(70),
    city: text(60),
  }),
  z.strictObject({
    type: z.literal('animal'),
    id: id.optional(),
    version: positive.optional(),
    revision: positive.optional(),
    months: positive.max(420),
    name: text(40, 1),
    species: z.enum(['dog', 'cat', 'other']),
    story: text(800, 5),
    need: text(100, 3),
    goal: amount.min(100),
    photos: z.tuple([photo, photo]),
    tags: z.tuple([tags, tags]),
  }),
  z.strictObject({ type: z.literal('visibility'), id, version: positive }),
  z.strictObject({
    type: z.literal('cover'),
    id,
    revision: positive,
    side: z.union([z.literal(0), z.literal(1)]),
  }),
  z.strictObject({
    type: z.literal('campaign'),
    id: id.optional(),
    version: positive.optional(),
    animal: id,
    title: text(80),
    budget: amount,
    rate: amount.max(10000),
  }),
  z.strictObject({ type: z.literal('toggle'), id, version: positive }),
  z.strictObject({ type: z.literal('verify'), id, expected: z.boolean() }),
  z.strictObject({
    type: z.literal('moderate'),
    id,
    version: positive,
    status: z.enum(['live', 'hidden']),
  }),
  z.strictObject({ type: z.literal('case'), id: z.uuid() }),
  z.strictObject({ type: z.literal('review'), id: z.uuid(), block: z.boolean() }),
  z.strictObject({ type: z.literal('draft'), id, lang: language }),
])
export type Action = z.infer<typeof action>
