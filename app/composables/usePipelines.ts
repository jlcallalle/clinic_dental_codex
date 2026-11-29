import { createPipeline, pipelineValidation } from '~/utils/pipelines'
import type { Pipeline } from '~/utils/pipelines'
export function usePipelines() {
  const pipelines = useState<Pipeline[]>('commercial-pipelines', () => [createPipeline('sales', 'Ventas')])
  const pipelinesLoaded = useState('commercial-pipelines-loaded', () => false)
  const pipelineError = useState('commercial-pipelines-error', () => '')
  function refreshPipelines() {
    try {
      const raw = localStorage.getItem('dental-pipelines-v1')
      const data: unknown = raw ? JSON.parse(raw) : [createPipeline('sales', 'Ventas')]
      if (!Array.isArray(data) || !data.length || !data.every(item => item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.active === 'boolean' && typeof item.defaultResponsible === 'string' && typeof item.newestFirst === 'boolean' && ['fixed', 'unassigned'].includes(item.assignment) && Array.isArray(item.stages) && item.stages.every((stage: unknown) => stage && typeof stage === 'object' && 'id' in stage && typeof stage.id === 'string' && 'active' in stage && typeof stage.active === 'boolean') && !pipelineValidation(item)) || !data.some(item => item.active) || new Set(data.map(item => item.id)).size !== data.length) throw new Error('Invalid pipelines')
      pipelines.value = data; pipelinesLoaded.value = true; pipelineError.value = ''; return true
    } catch { pipelineError.value = 'No se pudieron recuperar los embudos guardados. Los cambios no se guardarán hasta recuperar la configuración.'; return false }
  }
  function persistPipelines(items: Pipeline[]) {
    try { localStorage.setItem('dental-pipelines-v1', JSON.stringify(items)); pipelines.value = items; pipelineError.value = ''; return true }
    catch { pipelineError.value = 'No se pudo guardar la configuración de embudos en este navegador.'; return false }
  }
  function savePipeline(item: Pipeline, usedStages: string[] = []) {
    if (!pipelinesLoaded.value && !refreshPipelines()) return false
    const error = pipelineValidation(item, usedStages)
    if (error) { pipelineError.value = error; return false }
    if (pipelines.value.some(value => value.id !== item.id && value.name.trim().toLocaleLowerCase() === item.name.trim().toLocaleLowerCase())) { pipelineError.value = 'Ya existe un embudo con ese nombre.'; return false }
    const cleaned = { ...item, name: item.name.trim(), defaultResponsible: item.defaultResponsible.trim(), stages: item.stages.map(stage => ({ ...stage, label: stage.label.trim() })) }
    const next = pipelines.value.some(value => value.id === item.id) ? pipelines.value.map(value => value.id === item.id ? cleaned : value) : [...pipelines.value, cleaned]
    if (!next.some(value => value.active)) { pipelineError.value = 'Debe quedar al menos un embudo activo.'; return false }
    return persistPipelines(next)
  }
  function removePipeline(id: string, opportunityCount: number) {
    if (opportunityCount) { pipelineError.value = 'Este embudo contiene oportunidades. Puedes desactivarlo para conservar su historial.'; return false }
    const next = pipelines.value.filter(item => item.id !== id)
    if (!next.length || !next.some(item => item.active)) { pipelineError.value = 'Debe quedar al menos un embudo activo.'; return false }
    return persistPipelines(next)
  }
  onMounted(() => { if (!pipelinesLoaded.value) refreshPipelines() })
  return { pipelines, pipelinesLoaded, pipelineError, refreshPipelines, savePipeline, removePipeline }
}
