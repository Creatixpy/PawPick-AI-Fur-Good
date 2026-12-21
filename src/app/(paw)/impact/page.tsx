import { pageTitle } from '@/lib/locale'
import { Impact } from '@/components/Impact'
export default function Page() {
  return <Impact />
}

export const generateMetadata = pageTitle('My impact', 'Meu impacto', 'Impak saya')
