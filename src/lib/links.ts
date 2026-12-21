// Only the original demo fixtures have public counterparts. A new profile
// inside a demo belongs exclusively to the private space that created it.
const fixtures = new Set(['milo', 'luna', 'pepper', 'kopi', 'biscuit', 'nori', 'toby', 'suki'])
export function publicCampaignPath(id: string, demo: boolean) {
  if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(id) || (demo && !fixtures.has(id))) return null
  return '/campaigns/' + id
}

// Print a durable, operator-configured HTTPS destination for the eight shared
// sample campaigns, even when the recorder is running on a temporary URL.
// Never put a private demo identifier, current session or credential in a QR.
export function posterDestination(id: string, demo: boolean, site = process.env.NEXT_PUBLIC_DEMO_SITE) {
  const path = publicCampaignPath(id, demo)
  if (!path) return '/'
  if (!demo || !site) return path
  try {
    const url = new URL(site)
    return url.protocol === 'https:' && url.origin === site ? url.origin + path : path
  } catch {
    return path
  }
}
