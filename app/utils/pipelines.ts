import { opportunityStages } from '~/utils/opportunities'
export interface PipelineStage { id: string; label: string; color: string; active: boolean; kind: 'open' | 'won' | 'lost' }
export interface Pipeline { id: string; name: string; active: boolean; defaultResponsible: string; escalationDays: number; newestFirst: boolean; assignment: 'fixed' | 'unassigned'; firstContactHours: number; defaultStageId: string; stages: PipelineStage[] }
export function createPipeline(id: string, name: string): Pipeline {
  return { id, name, active: true, defaultResponsible: '', escalationDays: 3, newestFirst: true, assignment: 'fixed', firstContactHours: 0, defaultStageId: 'new', stages: opportunityStages.map(stage => ({ ...stage, active: true, kind: stage.id === 'won' ? 'won' : stage.id === 'lost' ? 'lost' : 'open' })) }
}
export function pipelineValidation(pipeline: Pipeline, usedStages: string[] = []): string {
  if (!pipeline.name.trim()) return 'Ingresa el nombre del embudo.'
  if (!pipeline.stages.length) return 'Agrega al menos una etapa.'
  if (new Set(pipeline.stages.map(stage => stage.id)).size !== pipeline.stages.length) return 'Las etapas deben tener identificadores distintos.'
  if (new Set(pipeline.stages.map(stage => stage.label.trim().toLocaleLowerCase())).size !== pipeline.stages.length) return 'Los nombres de las etapas no se pueden repetir.'
  if (pipeline.stages.some(stage => !stage.label.trim() || !/^#[0-9a-f]{6}$/i.test(stage.color) || !['open', 'won', 'lost'].includes(stage.kind))) return 'Revisa el nombre, color y tipo de cada etapa.'
  if (!pipeline.stages.some(stage => stage.id === pipeline.defaultStageId && stage.active && stage.kind === 'open')) return 'La etapa por defecto debe estar activa y ser de tipo Abierta.'
  if (usedStages.some(id => !pipeline.stages.some(stage => stage.id === id))) return 'No puedes eliminar una etapa que contiene oportunidades. Muévelas primero a otra etapa.'
  if (!Number.isInteger(pipeline.escalationDays) || pipeline.escalationDays < 1 || pipeline.escalationDays > 30) return 'El plazo de seguimiento debe estar entre 1 y 30 días.'
  if (!Number.isInteger(pipeline.firstContactHours) || pipeline.firstContactHours < 0 || pipeline.firstContactHours > 720) return 'El primer contacto debe estar entre 0 y 720 horas.'
  return ''
}
