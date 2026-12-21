# Security and permissions review

Reviewed on 21 December 2026 for the dedicated PawPick prototype. The community and demos both use simulated contributions. No payment credentials, money or production rescue listings are involved. These checks cover application behavior and the dedicated project. A formal penetration test and legal review remain outside their scope.

## Trust boundaries

| Principal | Allowed | Enforcement |
| --- | --- | --- |
| Guest or supporter | Read public profiles, vote, give simulated support, manage own plans, share own aggregate impact | Signed guest ID or verified Supabase session, per-space and per-actor checks |
| Confirmed user | Apply to represent a shelter or sponsor | One application per actor in the shared space. Admin status cannot be requested. Verification is manual. |
| Verified shelter | Manage own profiles, photos, goals, composition tags, visibility and approved cover | Organization ownership and role checked in the transaction. New and edited profiles await moderation. |
| Verified sponsor | Set and pause owned allocations and export aggregate results | Server ownership, edit version and budget validation. The original beneficiary is immutable on edit. |
| Administrator | Review content, verify organizations and inspect flagged accounts within the space | Database role and block checks, versioned moderation, audit entries and no self-block override |
| Judge in Explore demo | Switch between four roles in the same isolated dataset | A signed 24-hour cookie binds the unpredictable sandbox and its actor. The community ID cannot be selected by a request. No third-party inference in demos. |
| Person holding an impact URL | Read a snapshot of sponsor-funded pick count, unlocked amount and distinct picked animals | Random UUID, timestamp, simulation label and revocation. No profile, user ID, alias, plan or direct gifts. |

The browser never selects the authenticated actor, organization owner or space. The server confirms signed-in users through Supabase Auth and checks the confirmation timestamp. A visitor can use the app without an account. Sign-in keeps guest history separate to avoid merging votes across identities. Server-side clients use trusted environment values. Only the public URL and publishable key are eligible for browser exposure. The app does not need Supabase secret credentials in the browser.

## Row-level security

- All six application tables in `public` and all six in the private `paw` schema have RLS enabled. Direct anonymous access is revoked. Authenticated users can select only their own member, ledger, plan and owned organization rows in the shared space, with corresponding restrictions for owned animals and budgets. There are no direct application-table write grants for either client role.
- The server uses a privileged client. RLS does not constrain that role. Every command validates the actor, space and applicable role or ownership again in PostgreSQL. Public application RPCs are invoker functions with a pinned search path, service-only execution and qualified table references. The internal Auth confirmation helper is callable only by the privileged service. Guests and demo actors do not receive database sessions.
- The server sends a filtered projection. Only the moderator receives the review queue and action log. Inspecting an unflagged actor is denied. Inspect shows accepted pick counts, distinct animals, aggregate sponsor credit and latest time for the past day. Personal donations and IPs stay out of the view. Blocking prevents future commands without rewriting historical credits.
- The isolated PostgreSQL suite also creates two distinct users with stubbed confirmation records, applies for a shelter and a sponsor, verifies each through an administrator, publishes a reviewed profile and debits one allocation. An unverified applicant and a suspended organization lose write access. Neither the other organization nor an unrelated supporter can read the owner's private rows. Suspension of either side immediately stops new picks. The role returns on reinstatement.
- The [read-only catalog check](../tests/permissions.sql) found 12 of 12 tables protected, zero anonymous table grants, zero authenticated insert/update/delete grants and zero client-executable public PawPick RPCs. All seven public application routines are executable by the service role and none use definer privileges. The final Supabase schema lint reported zero findings across `public` and `paw` after explicit JSON return types were added. Security and performance Advisors reported no errors or warnings. Six information notices concern RLS without policies for the internal `paw` tables. This intentionally denies client access. Two concern unused indexes on the ledger and plans. Keep these pending representative usage and query plans. A real, disposable authenticated user saw zero unrelated rows across the six tables. The anonymous client was denied by PostgREST and could not list private media. The account was removed by its creating test.

## Transactions and concurrent changes

1. Signed comparison tickets bind the space, actor, animal, revision, campaign, rate and issue time for up to two hours. A separate session stamp in `x-paw-context` rejects stale tabs after an identity or sandbox change. Each `x-paw-pair` is a scoped authorization for one displayed comparison. Neither is an administrative credential.
2. The server accepts a strictly validated action, never a credited amount or a client-supplied total. PostgreSQL locks the actor, current photo revision and sponsor row. It rechecks verified organizations, activity, displayed rate, revision, eligibility and available funds. Integer sen avoid rounding drift. A conditional debit requires `spent <= budget - rate`. A table check independently enforces `0 <= spent <= budget`.
3. A partial unique index covers space, actor, animal and photo revision for picks, including across multiple sponsors. The ledger entry and debit commit together. A shared-space trigger rejects an owner voting for the owner's own sponsorship or shelter and rolls back the debit. The single-actor role demo intentionally permits that scenario.
4. A canonical pair history rejects a previously used pair for the same animal, including reversed order. Existing pairs were recorded when the migration was applied. Photo changes require approval, reset the cover and advance the voting revision. Updating a reviewed cover leaves both the pair revision and funding intact. A separate edit version invalidates stale moderation and sponsor edits, including text-only edits that must preserve voting history. Verification checks the expected organizational status.
5. A request UUID makes gift retries idempotent. A partial index allows only one active plan per supporter and animal. Due simulations use `FOR UPDATE SKIP LOCKED`. Plans can be canceled only by their owner. No payment integration exists.
6. The public report explicitly covers currently visible profiles. Opening balances, direct gifts and sponsored credits are separate. The leaderboard counts picks only. CSV fields are quoted and user-controlled formula prefixes are neutralized. A share snapshot can be refreshed with the same link or explicitly revoked. Revocation cannot recall a copy already made by someone else.

## Browser and network

The [Next.js proxy](../src/proxy.ts) issues a per-response nonce and a same-origin content security policy. Production scripts require trusted nonces and strict dynamic loading. The narrower WebAssembly permission enables local ONNX. Development-only HMR allowances are excluded from production. Frames, plugins, foreign form actions and base tag overrides are blocked. Camera, microphone, geolocation and payment are disabled. Headers include private no-store for personalized responses, no-referrer, frame denial, nosniff and no indexing. The Vercel feedback toolbar is off for PawPick to avoid third-party script conflicts.

Guest cookies last 90 days. Sandbox cookies last 24 hours. Both are signed with separate purposes. Guest, demo and server-managed Auth cookies are HTTP-only, SameSite Lax and secure under a production build. The readable language and keyboard shortcut cookies are untrusted interface preferences. Write endpoints compare the origin to the host, reject cross-site fetches and require expected content types. JSON is size-limited and parsed with strict Zod schemas. Callback destinations are fixed paths. The public share and video routes skip identity resolution. The video can be watched without a database connection. It cannot record contributions.

Posters are created on the shelter device from the displayed, approved campaign. The application downloads the selected image and its own icon. A local encoder draws a QR without a tracking service. Posters for the eight shared sample campaigns can use the operator’s stable HTTPS origin (`NEXT_PUBLIC_DEMO_SITE`) plus a public path. Otherwise the destination uses the current origin. No session or authorization data is encoded. For demo profiles outside the eight built-in fixtures, the share control is absent and the QR opens the public homepage. Demo edits never appear at the public destination. A saved JPG contains visible profile information, including the photo, name, shelter, campaign title and goal. Creating it does not upload or post it. Anyone receiving a copy can retain it. A local export cannot be revoked like an impact link.

## Rate and upload controls

Write endpoints require a matching browser origin. The server rejects invalid content types and limits JSON requests to 12,000 UTF-8 bytes as they arrive, including when the client sends no size. The same streaming limit mechanism checks the actual upload length against the 3,000,000-byte ceiling and the declared byte count. Decoded images must match the declared MIME type.

The transaction layer uses fixed windows over keyed address digests and actor IDs. On Vercel the source is the platform-provided real IP. Local test traffic shares one address bucket. Limits are an abuse deterrent. Each participant is a signed identity. This cannot establish unique personhood.

| Operation | Limit |
| --- | --- |
| General commands | 120 per IP per minute, 36 per actor per minute for ordinary commands |
| Picks | 18 per actor per minute and 12 eligible attempts per IP per animal revision per hour outside demos |
| New demo spaces | 18 per IP per hour. Switching roles reuses the existing space. |
| Image uploads | 12 per actor per hour and 30 per IP per hour |
| Copy drafts | 6 per actor per hour and 30 per IP per hour |
| Inventory | 50 profiles per shelter, 100 campaigns per sponsor |

POST validation and Supabase Auth apply additional checks. The table does not cover read-only pages, refreshes, sign-in or static files. Auth uses provider rate limits. Shared networks can hit quotas. New browsers, accounts and networks can still permit repeat people. A real-money pilot would need independent reconciliation and stronger anti-abuse controls.

Only a verified shelter may upload. The server checks size, format, decoded dimensions and single-frame content. The input must be JPEG, PNG or WebP, at least 240 pixels per side and at most 16 megapixels. The request limit is 3,000,000 bytes. Sharp reorients and crops to 980 × 784, strips metadata and encodes WebP up to 300,000 bytes. The private bucket rejects other types. The storage key contains a scoped ownership digest and normalized content hash. The submit endpoint verifies both objects exist, requires distinct images from the same owner, and forbids mixing a built-in demo sample with an upload. Human review determines whether the photos actually depict the same animal. Similar-looking re-encodings are not reliably deduplicated.

The media endpoint requires an exact key and retrieves within the active space only. Apart from owners, reads require a visible profile or authorized moderation context. Copying a private path into a different guest session returns 404. The non-owner permission check uses a stable read-only SQL function that returns a boolean. It never opens an account, processes monthly plans or reads the ledger. Responses are marked private, no-store. The 2,400-file guard provides an approximate safety margin and can be exceeded during concurrent uploads.

## Residual risk and retention

- Demo creation opportunistically removes up to 20 sandbox records older than 25 hours and clears limiter buckets older than two days. Cleanup depends on later demo traffic. Demo share URLs can outlive the cookie until the old space is cleaned. Exiting a demo clears local access and does not erase data. Revoke a shared link before exiting.
- Private objects are not automatically deleted by SQL cascades. Review expired folders and unused photos before a broader rollout, with an explicit retention policy and approval. Only use synthetic, non-sensitive data here. Community ledger entries persist separately from cookies and Auth account lifetimes.
- On a configuration change, the server continues to require ownership and scoped keys. Changing the session key invalidates cookies, tickets and owner digests. Plan a media-key migration before rotation if preserving uploaded assets is necessary.
- Monitoring, fraud adjudication, dispute reversal, retention compliance, legal organization verification, inbox delivery verification and production settlement are outside this prototype. An outage must fail closed. Use the recorded tour while the service is restored.

Evidence includes [the concurrency suite](../tests/ledger.py), [real Auth checks](../tests/auth-smoke.mjs), [release audit](../tests/release-smoke.mjs), [browser journeys](../tests/journeys.spec.ts) and [upload isolation](../tests/storage.spec.ts).
