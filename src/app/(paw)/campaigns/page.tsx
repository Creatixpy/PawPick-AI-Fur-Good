import { pageTitle } from '@/lib/locale'
import { Campaigns } from '@/components/Campaigns'
export default function Browse() {
  return <Campaigns />
}

export const generateMetadata = pageTitle('Campaigns', 'Campanhas', 'Kempen')
