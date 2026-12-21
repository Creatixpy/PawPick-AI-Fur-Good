import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { guestCookie, cookieOptions, issue, lifetime, verify } from '@/lib/session'

function contentPolicy() {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const dev = process.env.NODE_ENV === 'development'
  // WebAssembly is required by the local cover model. No external script hosts.
  return [
    "default-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "worker-src 'self' blob:",
    `connect-src 'self'${dev ? ' ws: wss:' : ''}`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ''}`,
    dev ? "style-src 'self' 'unsafe-inline'" : `style-src 'self' 'nonce-${nonce}'`,
  ].join('; ')
}

export async function proxy(req: NextRequest) {
  const policy = contentPolicy()
  req.headers.set('Content-Security-Policy', policy)
  const publicView =
    req.nextUrl.pathname.startsWith('/share/') || req.nextUrl.pathname === '/walkthrough'
  const needGuest = !publicView && !verify(guestCookie, req.cookies.get(guestCookie)?.value)
  const guest = needGuest ? issue(guestCookie) : undefined
  if (guest) req.cookies.set(guestCookie, guest)
  let res = NextResponse.next({ request: req })
  if (
    !publicView &&
    req.cookies.getAll().some((c) => c.name.startsWith('sb-') && c.name.includes('auth-token'))
  ) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll: () => req.cookies.getAll(),
          setAll(changes, headers) {
            changes.forEach(({ name, value }) => req.cookies.set(name, value))
            res = NextResponse.next({ request: req })
            changes.forEach(({ name, value, options }) =>
              res.cookies.set(name, value, { ...options, ...cookieOptions }),
            )
            for (const [key, value] of Object.entries(headers)) res.headers.set(key, value)
          },
        },
      },
    )
    await supabase.auth.getClaims()
  }
  if (guest) res.cookies.set(guestCookie, guest, { ...cookieOptions, maxAge: lifetime })
  res.headers.set('Content-Security-Policy', policy)
  res.headers.set('Cache-Control', 'private, no-store, max-age=0')
  return res
}
export const config = {
  matcher: ['/((?!_next/|pets/|models/|tour/|favicon.ico|icon.svg|robots.txt|opengraph-image).*)'],
}
