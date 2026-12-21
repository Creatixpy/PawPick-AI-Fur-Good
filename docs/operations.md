# Run and operate PawPick

The [live project](https://pawpick.qzz.io) serves the competition release. To reproduce the interactive system, use a separate Supabase project under your control. For the public demo, just [select a role](https://pawpick.qzz.io/?demo=1). The test suite, film page and scientific notebook have independent instructions, so an evaluator need not provision cloud infrastructure to inspect them.

## Local application

The reference setup uses Node 24, pnpm 11.25.0, Next.js 16.5.3 and Supabase CLI 3.7.0. The repository pins pnpm and includes the Supabase CLI. Use Node 24 for the tooling in this guide. Python and Docker are needed only for the notebook or PostgreSQL tests.

```bash
git clone https://github.com/Creatixpy/PawPick-AI-Fur-Good.git
cd PawPick-AI-Fur-Good
pnpm install --frozen-lockfile
pnpm film
umask 077
test -e .env.local || cp .env.example .env.local
chmod 600 .env.local
```

Keep `.env.local` outside version control. Use a password manager or local editor to provide the following values. The existing deployment already has its own dedicated values. Never rotate them as a setup step.

| Variable | Source and scope |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL from the dedicated Supabase project |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key from that same project |
| `SUPABASE_SECRET_KEY` | Supabase server secret for server RPCs and private Storage. Keep server-only. |
| `PAWPICK_SESSION_KEY` | Stable, randomly generated private secret of at least 32 characters. Use at least 32 random bytes on a fresh installation. |
| `PAWPICK_SITE_URL` | Optional canonical HTTPS origin for your deployment. Leave empty for ephemeral previews. |
| `NEXT_PUBLIC_DEMO_SITE` | Optional public HTTPS origin with no trailing slash for the eight sample posters. Leave blank to use the local origin. |
| `SUPABASE_DB_PASSWORD` | Local CLI only, if needed. Never add it to the application deployment. |

For a **new** environment only, the following command fills an empty key in the template without printing it. It refuses to replace an existing value. Use a secure secret manager to supply the matching key to the deployment. Rotating this key affects existing sessions, tickets and private object ownership.

```bash
node --input-type=module <<'JS'
import { readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
const path = '.env.local'
const env = readFileSync(path, 'utf8')
if (!/^PAWPICK_SESSION_KEY=$/m.test(env)) throw new Error('Expected one empty session key slot')
writeFileSync(path, env.replace(/^PAWPICK_SESSION_KEY=$/m, 'PAWPICK_SESSION_KEY=' + randomBytes(32).toString('hex')), { mode: 0o600 })
JS
```

### Dedicated database

Use an empty Supabase project with Auth and Storage. Sign in through `pnpm supabase login` if needed. The wrapper unsets an inherited `SUPABASE_ACCESS_TOKEN` and uses the CLI login. Keep the CLI token in the keyring. Do not paste it into source code, a terminal transcript or a notebook.

```bash
unset SUPABASE_ACCESS_TOKEN
read -rp 'PawPick project reference: ' PROJECT_REF
read -rsp 'Dedicated database password: ' SUPABASE_DB_PASSWORD
printf '\n'
export SUPABASE_DB_PASSWORD
pnpm supabase db push --remote="$PROJECT_REF" --skip-vault --dry-run
```

Confirm the target name and review the pending files. Only apply migrations if they belong to the intended PawPick instance. A fresh project should list eleven migrations. Use the non-dry command only on that new project.

```bash
pnpm supabase db push --remote="$PROJECT_REF" --skip-vault
unset SUPABASE_DB_PASSWORD PROJECT_REF
```

The [migrations](../supabase/README.md) include synthetic fixtures, RLS, revokes, service-only RPCs and the private `rescue-photos` bucket. Keep the `paw` schema private. Do not add public object policies. Enable email confirmation with an eight-character minimum password. For a hosted instance set the Auth Site URL to your exact HTTPS origin. Allow the two callback paths below on that origin. Use your own host in place of the example. Do not add a wildcard.

- `https://demo.example.org/auth/callback`
- `https://demo.example.org/auth/callback?flow=recovery`

The demo needs no confirmation link. For real account tests, use the same browser for a request and its email link to preserve the PKCE verifier. Temporary hosts disable email-link requests by default. If enabling a new stable Preview host, set `PAWPICK_SITE_URL` to its HTTPS origin and allowlist only the matching exact callback URLs in Supabase. Start and finish the flow on the same host. The redirects after a successful exchange are `/impact` and `/password` respectively.

```bash
pnpm dev
# Or check the optimized build
pnpm build
pnpm start -H 127.0.0.1 -p 3036
```

Visit `http://127.0.0.1:3036/?demo=1` on the optimized server. Choose a role and use **Switch role** to keep the same demo. Without a backend the application shows a connection error and the film remains available at `/walkthrough`. The build script generates responsive photo derivatives and copies the matching ONNX Runtime Web WASM from the locked package. Do not commit those build products. Serve the complete app through Next.js, including the proxy and route handlers.

### Real accounts, still simulated funding

No live administrator is needed to evaluate the four roles. Demo administrators can operate only in their own space. For a future shared-community pilot, create a separate, confirmed human administrator account. Verify identity and project before granting this role once in the dedicated project's SQL editor. An application for a shelter or sponsor never grants administrator access.

```sql
insert into public.members (space, actor, role)
select '00000000-0000-0000-0000-000000000000'::uuid, id, 'admin'
from auth.users
where id = '<CONFIRMED_ADMIN_USER_UUID>'::uuid
  and email_confirmed_at is not null
on conflict (space, actor) do update set role = 'admin'
where public.members.role = 'supporter' and not public.members.blocked
returning role;
```

Expect one row. Stop and review if the role was already assigned, the account is blocked or no confirmed user matches. Use separate confirmed accounts for organizations. They apply through **For organizations** and an administrator verifies them. Do not use a seeded organization or grant an evaluator the shared administrator role.

## Optional services

- **Email.** To enable delivery outside the demo, configure a verified sender and SMTP settings directly in Supabase Auth. Brevo is the project’s mail provider. [Sender configuration](https://supabase.com/docs/guides/auth/auth-smtp) does not prove delivery. The disposable-account tests generate OTPs without sending mail. For a future account launch, separately test signup, recovery, rate limits and inbox delivery on a stable host with a consenting recipient. There is no app switch for SMTP. Guest evaluation does not use email.
- **Google.** Create a web OAuth client. Register the dedicated Supabase URL followed by `/auth/v1/callback` with Google. Put the client ID and secret only in [Supabase Auth → Providers → Google](https://supabase.com/docs/guides/auth/social-login/auth-google). Enable the provider, set `GOOGLE_OAUTH_ENABLED=true` for the Preview and redeploy. Test a verified account on the stable alias.
- **GroqCloud.** Optional for approved shared-space appeals. Confirm free capacity and consent to send the submitted facts. Set `GROQ_API_KEY` only on the server. `GROQ_MODEL` defaults to `openai/gpt-oss-20b`. The provider can select a subset and order of existing sentences. A six-second timeout, provider failure or malformed reply uses a deterministic local template. Demo requests always stay local. Keep the integration disabled for the competition demo.

## Vercel deployment

1. Sign in with the Vercel CLI and link your own Next.js project from the checkout with `vercel link`. Confirm the project and team before every deployment. Use Node 24, `corepack pnpm install --frozen-lockfile` and `corepack pnpm run build`. The included [configuration](../vercel.json) selects Singapore for functions. Serve the project root, including the proxy.
2. Configure the two public Supabase values plus the two server-only secrets in the intended environments. Use separate test credentials for a preview when available. Set `PAWPICK_SITE_URL` for production. Leave optional providers disabled unless separately configured. Never expose a service or session key through a `NEXT_PUBLIC_` variable.
3. Run `pnpm film` **before** the CLI upload. The official release uses a manual deployment with the verified MP4 present in the upload. The public Git snapshot omits the file. For a Git-connected build, restore your authorized media in the build environment before `next build`. A pipeline without that step would serve a broken film link.
4. Review the [upload exclusions](../.vercelignore). Inspect the dry-run list for credentials, raw data and local exports. Confirm that `public/tour/PawPick.mp4` and the six subtitle files are included. Test the preview in a clean browser. For posters on a preview you can pass `--build-env NEXT_PUBLIC_DEMO_SITE=https://YOUR-STABLE-HOST` with an actual origin and use the same value for browser tests.

```bash
vercel deploy --dry --environment preview
vercel deploy --environment preview
# After preview verification, stage production without moving the domain
vercel deploy --dry --prod
vercel deploy --prod --skip-domain
```

5. Inspect the staged deployment. Check its project, target, build status, model files, home page, campaign, captions and MP4 range requests. Promote that exact ready deployment with `vercel promote <deployment-id>`. Verify the public alias, HTTPS and a new signed-out browser session. For rollback, confirm compatibility with the live database, then promote the previous compatible production deployment. Keep the ledger and schema intact.

For a custom domain, add it to the intended Vercel project and follow its DNS verification instructions at the authoritative provider. PawPick uses Cloudflare DNS. Preserve mail and verification records. Avoid caching dynamic routes and personal data. Verify HTTPS redirection, certificates, server-rendered guest cookies, same-origin POSTs, video byte ranges and the intended QR destination. Routine releases on an existing domain need no DNS changes.

## Checks and availability

Use the [verification report](verification.md) to choose the appropriate tests. Run write tests only against an instance you control. The Auth smoke test creates and removes its own synthetic account without sending mail. Never publish raw traces, links with session state, database exports, cookies or environment files.

Keep the deployment, public repository, notebook and video online through judging. Monitor [Vercel limits](https://vercel.com/docs/plans/hobby), project retention, function usage, bandwidth, Supabase database size, Storage and egress. A [Supabase Free project](https://supabase.com/pricing) can pause for inactivity. Check the home page, report, fresh-input workflow and video after any interruption. Review expired private media before storage runs out. See [cost scenarios](impact-and-costs.md) for assumptions and thresholds.
