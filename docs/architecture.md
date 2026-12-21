# How a choice becomes a credit

PawPick has one transaction path for the community and for a judge’s isolated demo. The model can recommend a cover. Only the database can record a choice against a sponsor allocation. A supporter who skips a pair creates no credit.

```mermaid
flowchart LR
  Browser["Supporter, shelter, sponsor or admin"] -->|HTTPS| App["Next.js App Router on Vercel"]
  App -->|Verify optional accounts| Auth["Supabase Auth"]
  App -->|Scoped RPC| DB["PostgreSQL transactions"]
  App -->|Normalize and authorize| Media["Private Supabase Storage"]
  DB -->|Filtered view| Browser
  Kaggle["Kaggle CPU notebook"] -->|Graph, coefficients and reports| Static["Same-origin public files"]
  Static -->|Optional on-device diagnostic| Browser
  Browser -->|Votes from this revision| Rule["Beta posterior and cover suggestion"]
```

## One pick, end to end

1. The [request proxy](../src/proxy.ts) supplies a fresh script nonce and establishes a signed guest identity. The [server](../src/lib/server.ts) resolves a guest, an authenticated user or a demo session. The link [Explore demo](https://pawpick.qzz.io/?demo=1) opens the chooser. Selecting a role creates a separate space for 24 hours. The other roles can inspect the same work in that browser.
2. The server projects the allowed state from PostgreSQL. A visitor sees two approved photographs of one animal. The browser [selects an eligible pair](../src/lib/model.ts) with the fewest votes, except for explicit campaign requests. Display order can vary. Persisted preferences always use upload order. The server signs the current comparison offer.
3. The [action endpoint](../src/app/api/paw/route.ts) validates the request, session stamp, action schema and offer. PostgreSQL checks the current revision, permissions, sponsor commitment and available rate under locks. A unique key enforces one credit per eligible actor, animal and pair revision. The comparison and debit commit together. Historical transactions retain their original rate.
4. The updated view includes counts and balances. With a fresh demo and a ten-sen choice on Milo, RM 500 becomes RM 499.90 for GoodBowl and Milo’s RM 724 becomes RM 724.10. A simulated RM 25 direct gift changes only the second total, to RM 749.10.
5. The shelter [examines the votes](../src/components/workspace/Insights.tsx), explores unrecorded alternatives and decides whether to use the other approved photo. The [poster generator](../src/lib/poster.ts) draws the image and QR locally. A sample campaign links to its public counterpart. A new, private demo campaign uses the home page so it cannot leak a private identifier.

## What runs where

| Layer | Responsibilities | Important boundary |
| --- | --- | --- |
| Next.js, React and TypeScript | Server-rendered pages, localized controls, keyboard interaction, role workspaces and same-origin API routes | The browser receives a filtered view. The privileged database key stays server-side. |
| PostgreSQL | Idempotent gifts, due simulated installments, campaign caps, ledger, moderation, role changes, sharing and limits | [Eleven migrations](../supabase/README.md) define invariants and permissions. Money uses integer sen. No payment gateway is connected. |
| Auth and Storage | Optional confirmed accounts and protected rescue photographs | Only the server can write objects. [Uploads](../src/app/api/upload/route.ts) are checked and re-encoded as WebP. Reads check ownership or exact space-scoped permission. |
| Browser inference | Vote posterior, hypothetical trials, composition scores, poster, QR and funding calculator | A shelter supplies twelve binary tags. [ONNX Runtime Web](../src/lib/infer.ts) loads on demand and has a JavaScript fallback. No external inference service receives the images. |
| Offline analysis | Historical validation, synthetic vote experiments, export and unit economics | [Notebook](../notebooks/pawpick.ipynb) uses the official competition input and synthetic data only. It never queries the deployed application. |
| Static media | Approved MP4, poster, captions and local fonts | [Player](../src/app/walkthrough/Player.tsx) starts on demand. The transcript comes from the WebVTT tracks. The film page works without the database. |

## Failure handling

A stale role, expired offer or changed budget requires a refresh. A failed write cannot be assumed successful. Gift request IDs and the unique choice rule protect retries. A revised story or photo pair requires review. A cover change within an approved pair preserves existing preferences. Paused or exhausted allocations cannot fund a new choice. A share URL can be revoked and omits names, direct gifts and account identifiers.

No email or paid AI service participates in the demo. For optional drafting, the [local template](../src/lib/draft.ts) uses verified fields. The optional server integration can order approved sentences in an eligible shared-space case, with a timeout and fallback. It is disabled on the competition deployment.

See [security and retention](security.md), [decision limits](modeling.md), [cost assumptions](impact-and-costs.md) and [verification](verification.md) for the checks and the gaps that would matter in a funded pilot.
