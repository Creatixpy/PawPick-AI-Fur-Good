import { pageTitle } from '@/lib/locale'
import { Workspace } from '@/components/Workspace'
export default function Page() {
  return <Workspace />
}

export const generateMetadata = pageTitle('Workspace', 'Painel', 'Ruang kerja')
