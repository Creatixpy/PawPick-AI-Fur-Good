import { pageTitle } from '@/lib/locale'
import { Campaigns } from '@/components/Campaigns'
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <Campaigns key={id} shelter id={id} />
}

export const generateMetadata = pageTitle('Shelter', 'Abrigo', 'Pusat perlindungan')
