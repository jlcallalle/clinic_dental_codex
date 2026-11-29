export interface Lead {
  id: string; registeredAt: string; name: string; surname: string; company: string; gender: string;
  documentType: string; identification: string; status: string; score: number; opportunities: number;
  phone: string; email: string; channel: string; entryPoint: string; responsible: string;
}
export const leadColumns = [
  { key: 'registeredAt', label: 'Registro', filter: 'date' },
  { key: 'name', label: 'Nombre', filter: 'text' },
  { key: 'surname', label: 'Apellido', filter: 'text' },
  { key: 'company', label: 'Empresa', filter: 'text' },
  { key: 'gender', label: 'Género', filter: 'gender' },
  { key: 'documentType', label: 'Tipo doc.', filter: 'document' },
  { key: 'identification', label: 'N° identificación', filter: 'text' },
  { key: 'status', label: 'Estado', filter: 'text' },
  { key: 'score', label: 'Score', filter: 'none' },
  { key: 'opportunities', label: 'Oportunidades', filter: 'none' },
  { key: 'phone', label: 'Teléfono', filter: 'text' },
  { key: 'email', label: 'Correo', filter: 'text' },
  { key: 'channel', label: 'Canal', filter: 'text' },
  { key: 'entryPoint', label: 'Punto de entrada', filter: 'text' },
  { key: 'responsible', label: 'Responsable', filter: 'text' },
] as const
export const leadGenders = ['No registrado', 'Femenino', 'Masculino', 'Otro']
export const leadDocumentTypes = ['DNI', 'Carné de extranjería', 'Pasaporte', 'RUC', 'Otro']
export const leadStatuses = ['Nuevo', 'Contactado', 'Calificado', 'No interesado']
export const normalizeLeadText = (value: unknown) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
export function filterLeads(leads: Lead[], query: string, filters: Partial<Record<keyof Lead, string>>, from: string, to: string) {
  const search = normalizeLeadText(query)
  return leads.filter(lead => (!from || lead.registeredAt >= from) && (!to || lead.registeredAt <= to)
    && (!search || leadColumns.some(column => normalizeLeadText(lead[column.key]).includes(search)))
    && Object.entries(filters).every(([key, value]) => !value || (key === 'gender' || key === 'documentType'
      ? lead[key as keyof Lead] === value
      : normalizeLeadText(lead[key as keyof Lead]).includes(normalizeLeadText(value)))))
}
