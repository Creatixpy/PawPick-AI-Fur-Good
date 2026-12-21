import { pageTitle } from '@/lib/locale'
import { Campaigns } from '@/components/Campaigns'
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <Campaigns key={id} id={id} />
}

export const generateMetadata = pageTitle(
  'Rescue campaign',
  'Campanha de resgate',
  'Kempen penyelamatan',
)
