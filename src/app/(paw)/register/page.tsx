import { pageTitle } from '@/lib/locale'
import { Auth } from '@/components/Auth'
export default function Page() {
  return <Auth mode="register" />
}

export const generateMetadata = pageTitle('Create an account', 'Criar uma conta', 'Cipta akaun')
