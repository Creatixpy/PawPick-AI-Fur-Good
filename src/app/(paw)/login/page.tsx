import { pageTitle } from '@/lib/locale'
import { Auth } from '@/components/Auth'
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return <Auth mode="login" invalidLink={(await searchParams).error === 'expired'} />
}

export const generateMetadata = pageTitle('Log in', 'Entrar', 'Log masuk')
