import { NextResponse, type NextRequest } from 'next/server'
import { authentication } from '@/lib/server'
import { demoCookie } from '@/lib/session'
export async function GET(req: NextRequest) {
  const qs = req.nextUrl.searchParams
  const code = qs.get('code')
  const ok = code && !(await (await authentication()).auth.exchangeCodeForSession(code)).error
  const path = ok ? (qs.get('flow') === 'recovery' ? '/password' : '/impact') : '/login?error=expired'
  const res = NextResponse.redirect(new URL(path, req.url))
  if (ok) res.cookies.delete(demoCookie)
  return res
}
