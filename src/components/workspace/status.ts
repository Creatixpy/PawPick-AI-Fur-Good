import { type T } from '@/lib/types'

export function statusName(t: T, status: string) {
  const names: Record<string, string> = {
    cover_a: t('Published cover A', 'Publicou a capa A', 'Foto A disiarkan'),
    cover_b: t('Published cover B', 'Publicou a capa B', 'Foto B disiarkan'),
    live: t('Published', 'Publicado', 'Disiarkan'),
    pending: t('Pending review', 'Em análise', 'Menunggu semakan'),
    hidden: t('Hidden', 'Oculto', 'Tersembunyi'),
    paused: t('Paused', 'Pausado', 'Dijeda'),
    suspended: t('Suspended', 'Suspenso', 'Digantung'),
    verified: t('Verified', 'Verificado', 'Disahkan'),
    blocked: t('Blocked', 'Bloqueado', 'Disekat'),
    cleared: t('Cleared', 'Liberado', 'Dibenarkan'),
  }
  return names[status] || status
}
