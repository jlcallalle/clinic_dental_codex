import type { Lead } from '~/utils/leads'
const storageKey = 'dental-leads-v1'
export function useLeads() {
  const leads = useState<Lead[]>('commercial-leads', () => [])
  const storageError = useState('commercial-leads-error', () => '')
  const loaded = useState('commercial-leads-loaded', () => false)
  function refresh() {
    try {
      const raw = localStorage.getItem(storageKey)
      const saved: unknown = raw ? JSON.parse(raw) : []
      if (!Array.isArray(saved) || !saved.every(value => value && typeof value.id === 'string' && typeof value.name === 'string' && typeof value.registeredAt === 'string')) throw new Error('Invalid leads')
      leads.value = saved
      storageError.value = ''; loaded.value = true
      return true
    } catch { storageError.value = 'No se pudo recuperar el listado de leads guardado en este navegador.'; return false }
  }
  function addLead(lead: Lead) {
    if (!loaded.value && !refresh()) return false
    try {
      const next = [lead, ...leads.value]
      localStorage.setItem(storageKey, JSON.stringify(next))
      leads.value = next; storageError.value = ''
      return true
    } catch { storageError.value = 'No se pudo guardar el lead. Revisa el almacenamiento del navegador e inténtalo de nuevo.'; return false }
  }
  onMounted(() => { if (!loaded.value) refresh() })
  return { leads, storageError, refresh, addLead }
}
