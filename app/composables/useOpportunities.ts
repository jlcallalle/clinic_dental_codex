import type { Opportunity } from '~/utils/opportunities'
import { isOpportunityStage } from '~/utils/opportunities'
const key = 'dental-opportunities-v1'
export function useOpportunities() {
  const { pipelines, pipelinesLoaded, refreshPipelines } = usePipelines()
  const stageExists = (item: Opportunity) => pipelines.value.some(pipeline => pipeline.id === (item.pipelineId || 'sales') && isOpportunityStage(item.stage, pipeline.stages))
  const opportunities = useState<Opportunity[]>('commercial-opportunities', () => [])
  const loaded = useState('commercial-opportunities-loaded', () => false)
  const opportunityError = useState('commercial-opportunities-error', () => '')
  function refreshOpportunities() {
    if (!pipelinesLoaded.value && !refreshPipelines()) return false
    try {
      const raw = localStorage.getItem(key)
      const data: unknown = raw ? JSON.parse(raw) : []
      if (!Array.isArray(data) || !data.every(item => item && ['id', 'title', 'clientName', 'leadId', 'responsible', 'createdAt', 'createdDate', 'expectedDate', 'notes'].every(field => typeof item[field] === 'string') && stageExists(item) && Number.isSafeInteger(item.amountCents) && item.amountCents >= 0)) throw new Error('Invalid opportunities')
      opportunities.value = data; loaded.value = true; opportunityError.value = ''; return true
    } catch { opportunityError.value = 'No se pudieron recuperar las oportunidades guardadas en este navegador.'; return false }
  }
  function persist(items: Opportunity[]) {
    try { localStorage.setItem(key, JSON.stringify(items)); opportunities.value = items; opportunityError.value = ''; return true }
    catch { opportunityError.value = 'No se pudieron guardar los cambios. Revisa el almacenamiento del navegador e inténtalo de nuevo.'; return false }
  }
  function saveOpportunity(item: Opportunity, editing = false) {
    if (!loaded.value && !refreshOpportunities()) return false
    if (!stageExists(item)) { opportunityError.value = 'La etapa o el embudo no están disponibles.'; return false }
    const previous = opportunities.value.find(value => value.id === item.id)
    const pipeline = pipelines.value.find(value => value.id === (item.pipelineId || 'sales'))
    if ((!editing || previous?.stage !== item.stage || (previous?.pipelineId || 'sales') !== (item.pipelineId || 'sales')) && (!pipeline?.active || !pipeline.stages.some(stage => stage.id === item.stage && stage.active))) { opportunityError.value = 'Selecciona un embudo y una etapa activos.'; return false }
    const exists = Boolean(previous)
    if (editing && !exists) { opportunityError.value = 'La oportunidad ya no está disponible.'; return false }
    return persist(exists ? opportunities.value.map(value => value.id === item.id ? item : value) : [item, ...opportunities.value])
  }
  function moveOpportunity(id: string, stage: string) {
    const item = opportunities.value.find(value => value.id === id)
    const pipeline = pipelines.value.find(value => value.id === (item?.pipelineId || 'sales'))
    if (!item || !pipeline?.active || !pipeline.stages.some(value => value.id === stage && value.active)) return false
    return saveOpportunity({ ...item, stage }, true)
  }
  onMounted(() => { if (!loaded.value) refreshOpportunities() })
  return { opportunities, loaded, opportunityError, saveOpportunity, moveOpportunity, refreshOpportunities }
}
