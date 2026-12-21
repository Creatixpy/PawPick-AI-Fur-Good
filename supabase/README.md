# PawPick database

Apply the ordered SQL files in an **empty, dedicated Supabase project**. The [operations guide](../docs/operations.md) explains credentials, migration checks, Auth configuration and bootstrap. The Supabase API role is powerful. Read [the permission review](../docs/security.md) before changing a projection or command.

| Migration | Responsibility |
| --- | --- |
| 01 · foundation | Spaces, members, organizations, animals, campaigns, plans, ledger, RLS and Storage bucket |
| 02 · fixtures | Fictional Malaysian shelters, sponsors, eight generated photo pairs and opening balances |
| 03 · read | Space-scoped projections, initial sharing and read operations |
| 04 · transactions | Role transitions, pick and sponsor debit, gifts, approvals and review actions |
| 05 · renewals | Settle due simulated plans on a visit |
| 06 · limits | Limit bursts and bound new resources |
| 07 · covers | Preserve vote history when an approved image becomes the campaign cover |
| 08 · integrity | Detect recycled pairs and self-credit, restrict moderator inspection |
| 09 · editorial integrity | Invalidate stale reviews and budget edits, tighten shared impact |
| 10 · media access | Evaluate an exact object permission without reading the ledger or settling plans |
| 11 · JSON results | Make literal JSON return types explicit in the five existing PL/pgSQL routines |

Later migrations replace some earlier functions. Read the newest definition when tracing behavior. The shared community uses the zero UUID. Each Explore Demo creates a separate space and uses the same synthetic setup. Only the server can execute the application RPCs. A server-side quote and context check precede the database transaction.

Run `sg docker -c 'python3 tests/ledger.py'` at the repository root to apply the full history to disposable PostgreSQL with stub Auth and Storage schemas. It needs a local Docker image and no account secrets. Add `--planning-case` after `tests/ledger.py` to run a synthetic month inside a transaction that is rolled back before the concurrency checks. This test does not exercise the hosted Storage API or GoTrue. Those are separate tests.

Append a new, reviewed migration for a schema change. Never reset the deployed database or publish local CLI state, exports, password files or signed links.
