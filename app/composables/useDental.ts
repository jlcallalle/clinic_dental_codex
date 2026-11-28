export interface Patient { id: string; name: string; surname: string; document: string; birth: string; phone: string; hc: string; documentType?: string; sex?: string; status?: string; allergyStatus?: string; email?: string; address?: string; payer?: string; payerName?: string; payerDocument?: string }
export interface Appointment { id: string; patient: string; date: string; time: string; reason: string; professional: string }
export interface Finding { id: string; patient: string; tooth: number; condition: string; surfaces: string[]; notes: string; mode: string; date: string; procedure?: string; professional?: string; status?: 'Planificado' }
export interface DentalData { patients: Patient[]; appointments: Appointment[]; findings: Finding[]; rooms: string[] }
export const localDate = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'America/Lima' })
export const dateLabel = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
export const fullName = (p?: Patient) => p ? `${p.surname} ${p.name}` : 'Sin paciente'
export const findingColors: Record<string, string> = { Caries: '#794b27', Restauración: '#9eaabd', Corona: '#e6bc50', Endodoncia: '#ed1647', Implante: '#8e99a6', Ausente: '#ec7180', 'No erupcionada': '#ccc' }
export function useDental() {
  const today = localDate()
  const db = useState<DentalData>('dental-data', () => ({
    patients: [{ id: 'demo', name: 'Ana', surname: 'Demo', document: '00000000', birth: '1990-01-01', phone: '900000000', hc: 'HC-2026-0001' }],
    appointments: [{ id: 'demo', patient: 'demo', date: today, time: '10:00', reason: 'Consulta', professional: 'PROFESIONAL DEMO' }], findings: [], rooms: [],
  }))
  const storageError = useState('dental-storage-error', () => '')
  onMounted(() => {
    try { const saved = localStorage.getItem('dental-local-v1'); if (saved) { const data = JSON.parse(saved); if (['patients', 'appointments', 'findings', 'rooms'].every(k => Array.isArray(data[k]))) db.value = data } }
    catch { storageError.value = 'No se pudieron recuperar los datos guardados.' }
  })
  watch(db, value => { try { localStorage.setItem('dental-local-v1', JSON.stringify(value)) } catch { storageError.value = 'No se pudieron guardar los cambios en este navegador.' } }, { deep: true })
  return { db, today, storageError }
}
