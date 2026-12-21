import { headers } from 'next/headers'
import { acceptsEmailLinks } from '@/lib/auth-host'
import PawShell from '@/components/PawShell'
import { requestPreferences } from '@/lib/locale'
import { identity, snapshot } from '@/lib/server'

export default async function Experience({ children }: { children: React.ReactNode }) {
  // This layout persists across page changes. Mutations return fresh, scoped data.
  const session = identity().then(async (who) => ({ signed: who.signed, state: await snapshot(who) }))
  const [preferences, { signed, state }, requestHeaders] = await Promise.all([
    requestPreferences(),
    session,
    headers(),
  ])
  const user = {
    signed,
    emailLinks: acceptsEmailLinks(requestHeaders.get('host')),
    google: process.env.GOOGLE_OAUTH_ENABLED === 'true',
  }
  return (
    <PawShell key={state.context} initial={state} {...preferences} user={user}>
      {children}
    </PawShell>
  )
}
