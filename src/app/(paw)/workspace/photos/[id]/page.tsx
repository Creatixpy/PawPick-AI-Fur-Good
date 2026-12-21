import { pageTitle } from '@/lib/locale'
import { Workspace } from '@/components/Workspace'

export default async function PhotoInsights({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <Workspace photoId={id} />
}

export const generateMetadata = pageTitle('Photo insights', 'Análise das fotos', 'Analisis foto')
