import { pageTitle } from '@/lib/locale'
import { Auth } from '@/components/Auth'
export default function Page() {
  return <Auth mode="password" />
}

export const generateMetadata = pageTitle('New password', 'Nova senha', 'Kata laluan baharu')
