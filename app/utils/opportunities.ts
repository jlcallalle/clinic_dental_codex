export const opportunityStages = [
  { id: 'new', label: 'Nuevo Lead', color: '#4885ff' },
  { id: 'contacted', label: 'Contactado', color: '#f59e0b' },
  { id: 'qualified', label: 'Calificado', color: '#9461ff' },
  { id: 'proposal', label: 'Propuesta', color: '#06b6d4' },
  { id: 'negotiation', label: 'Negociación', color: '#ff4f64' },
  { id: 'won', label: 'Cerrado Ganado', color: '#10b981' },
  { id: 'lost', label: 'Cerrado Perdido', color: '#eb5163' },
] as const
export type OpportunityStage = string
export interface Opportunity { pipelineId?: string; id: string; title: string; clientName: string; leadId: string; responsible: string; amountCents: number; stage: OpportunityStage; createdAt: string; createdDate: string; expectedDate: string; notes: string }
export const isOpportunityStage = (value: unknown, stages: ReadonlyArray<{ id: string }> = opportunityStages): value is OpportunityStage => typeof value === 'string' && stages.some(stage => stage.id === value)
export const opportunityMoney = (cents: number) => new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(cents / 100)
export function summarizeOpportunities(items: Opportunity[], stages: ReadonlyArray<{ id: string; kind?: string }> = opportunityStages) {
  const kind = (id: string) => stages.find(stage => stage.id === id)?.kind || (id === 'won' ? 'won' : id === 'lost' ? 'lost' : 'open')
  const open = items.filter(item => kind(item.stage) === 'open')
  const won = items.filter(item => kind(item.stage) === 'won')
  return { open: open.length, openValue: open.reduce((sum, item) => sum + item.amountCents, 0), won: won.length, wonValue: won.reduce((sum, item) => sum + item.amountCents, 0), lost: items.filter(item => kind(item.stage) === 'lost').length }
}
export function filterOpportunities(items: Opportunity[], responsible: string, date: string, period: string, newest: boolean, today: string) {
  const weekStart = new Date(today + 'T12:00:00Z'); weekStart.setUTCDate(weekStart.getUTCDate() - 6)
  return items.filter(item => (!responsible || (responsible === '__unassigned__' ? !item.responsible : item.responsible === responsible))
    && (!date || item.createdDate === date)
    && (period === 'today' ? item.createdDate === today : period === 'week' ? item.createdDate >= weekStart.toISOString().slice(0, 10) && item.createdDate <= today : period === 'month' ? item.createdDate.slice(0, 7) === today.slice(0, 7) : true))
    .sort((a, b) => newest ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt))
}
