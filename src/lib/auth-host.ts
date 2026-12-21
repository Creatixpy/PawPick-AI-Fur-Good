// PKCE must return to the browser on the same host. Ephemeral Vercel URLs
// aren't in the project's Supabase redirect allowlist. Do not send a link
// that would silently fall back to the production domain.
export function acceptsEmailLinks(
  host: string | null,
  environment = process.env.VERCEL_ENV,
  site = process.env.PAWPICK_SITE_URL,
) {
  if (environment !== 'preview') return true
  if (!host || !site) return false
  try {
    return new URL(site).origin === 'https://' + host
  } catch {
    return false
  }
}
