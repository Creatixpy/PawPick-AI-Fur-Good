import { pageTitle } from '@/lib/locale'
import { Report } from '@/components/Report'
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ animal?: string | string[] }>
}) {
  const { animal } = await searchParams
  return <Report focus={typeof animal === 'string' ? animal : undefined} />
}

export const generateMetadata = pageTitle('Funding report', 'Relatório de arrecadação', 'Laporan dana')
