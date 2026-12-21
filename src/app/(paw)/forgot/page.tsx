import { pageTitle } from '@/lib/locale'
import { Auth } from '@/components/Auth'
export default function Page() {
  return <Auth mode="forgot" />
}

export const generateMetadata = pageTitle(
  'Reset password',
  'Redefinir senha',
  'Tetapkan semula kata laluan',
)
