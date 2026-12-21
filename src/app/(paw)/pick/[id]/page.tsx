import { pageTitle } from '@/lib/locale'
import { Pick } from '@/components/Pick'
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <Pick key={id} focus={id} />
}

export const generateMetadata = pageTitle('Pick a photo', 'Escolher uma foto', 'Pilih foto')
