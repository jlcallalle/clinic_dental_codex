<script setup lang="ts">
import type { Pipeline } from '~/utils/pipelines'
const props = defineProps<{ pipeline: Pipeline; usedStages: string[]; opportunityCount: number; canRemove: boolean }>()
const emit = defineEmits<{ save: [pipeline: Pipeline]; remove: [id: string] }>()
const clone = (value: Pipeline): Pipeline => JSON.parse(JSON.stringify(value))
const draft = ref(clone(props.pipeline)), stageName = ref(''), error = ref(''), dragging = ref('')
watch(() => props.pipeline, value => { draft.value = clone(value); error.value = '' })
function addStage() {
  const label = stageName.value.trim()
  if (!label) return
  if (draft.value.stages.some(stage => stage.label.toLocaleLowerCase() === label.toLocaleLowerCase())) { error.value = 'Ya existe una etapa con ese nombre.'; return }
  draft.value.stages.push({ id: crypto.randomUUID(), label, color: '#4885ff', kind: 'open', active: true }); stageName.value = ''; error.value = ''
}
function reorder(id: string, offset: number) {
  const index = draft.value.stages.findIndex(stage => stage.id === id), target = index + offset
  if (index < 0 || target < 0 || target >= draft.value.stages.length) return
  const [stage] = draft.value.stages.splice(index, 1); if (stage) draft.value.stages.splice(target, 0, stage)
}
function drop(target: string) {
  const from = draft.value.stages.findIndex(stage => stage.id === dragging.value), to = draft.value.stages.findIndex(stage => stage.id === target)
  if (from >= 0 && to >= 0 && from !== to) { const [stage] = draft.value.stages.splice(from, 1); if (stage) draft.value.stages.splice(to, 0, stage) }
  dragging.value = ''
}
function removeStage(id: string) {
  if (id === draft.value.defaultStageId || props.usedStages.includes(id)) { error.value = 'No puedes eliminar la etapa por defecto ni una etapa con oportunidades.'; return }
  draft.value.stages = draft.value.stages.filter(stage => stage.id !== id)
}
function submit() { error.value = ''; emit('save', clone(draft.value)) }
</script>

<template>
  <form class="panel pipeline-editor" @submit.prevent="submit">
    <div class="pipeline-title-row"><label class="pipeline-name"><span>Nombre del pipeline</span><input v-model="draft.name" required maxlength="100" :aria-label="`Nombre del embudo ${pipeline.name}`"></label><label class="pipeline-active"><input v-model="draft.active" type="checkbox"> Activo</label><button type="button" class="pipeline-danger" :disabled="!canRemove" :aria-label="`Eliminar embudo ${pipeline.name}`" :title="canRemove ? 'Eliminar embudo sin oportunidades' : opportunityCount ? 'Este embudo contiene oportunidades; puedes desactivarlo.' : 'Debe conservarse al menos un embudo activo.'" @click="emit('remove', pipeline.id)"><i class="bx bx-trash" aria-hidden="true"/></button></div>
    <div class="pipeline-settings-grid">
      <label>Responsable por defecto<input v-model="draft.defaultResponsible" maxlength="120" placeholder="Sin responsable por defecto"></label>
      <label>Escalar al equipo tras<select v-model.number="draft.escalationDays"><option :value="1">1 día</option><option :value="2">2 días</option><option :value="3">3 días</option><option :value="5">5 días</option><option :value="7">7 días</option><option :value="14">14 días</option><option :value="30">30 días</option></select></label>
      <p class="pipeline-help">Este plazo se guarda como configuración. Los avisos automáticos al equipo aún no están habilitados.</p>
      <label>Orden del tablero<select v-model="draft.newestFirst"><option :value="true">Más nuevas primero</option><option :value="false">Más antiguas primero</option></select></label>
      <label>Reparto de oportunidades nuevas<select v-model="draft.assignment"><option value="fixed">Fijo: al responsable por defecto</option><option value="unassigned">Sin asignación automática</option></select></label>
      <p class="pipeline-help">El responsable y el orden se aplican al crear oportunidades y abrir el tablero de este embudo.</p>
    </div>
    <div class="pipeline-contact"><div><strong>Plazo de primer contacto</strong><p>Destaca en el tablero las oportunidades que superan el plazo en la etapa inicial.</p></div><label class="pipeline-contact-toggle"><input type="checkbox" :checked="draft.firstContactHours > 0" @change="draft.firstContactHours = ($event.target as HTMLInputElement).checked ? 24 : 0">{{ draft.firstContactHours ? 'Encendido' : 'Apagado' }}</label><label v-if="draft.firstContactHours" class="pipeline-hours">Horas<input v-model.number="draft.firstContactHours" type="number" min="1" max="720" required></label></div>
    <div class="pipeline-stage-legend"><span>Etapas</span><span class="pipeline-star">★</span> Por defecto <span class="pipeline-won">●</span> Ganado <span class="pipeline-lost">●</span> Perdido</div>
    <div class="pipeline-stage-list" role="list" :aria-label="`Etapas de ${pipeline.name}`">
      <div v-for="(stage, index) in draft.stages" :key="stage.id" class="pipeline-stage-row" role="listitem" :class="{ 'pipeline-stage-dragging': dragging === stage.id }" @dragover.prevent @drop.prevent="drop(stage.id)">
        <button type="button" class="pipeline-grip" draggable="true" :aria-label="`Arrastrar etapa ${stage.label}`" title="Arrastrar para reordenar" @dragstart="dragging = stage.id; $event.dataTransfer?.setData('text/plain', stage.id)" @dragend="dragging = ''">⠿</button>
        <input v-model="stage.color" type="color" :aria-label="`Color de ${stage.label}`" class="pipeline-stage-color">
        <input v-model="stage.label" required maxlength="80" :aria-label="`Nombre de etapa ${index + 1} de ${pipeline.name}`" class="pipeline-stage-name">
        <div class="pipeline-stage-actions">
          <button type="button" class="pipeline-default-button" :class="{ 'pipeline-star': draft.defaultStageId === stage.id }" :disabled="!stage.active || stage.kind !== 'open'" :aria-label="`Etapa por defecto: ${stage.label}`" :aria-pressed="draft.defaultStageId === stage.id" title="Establecer como etapa por defecto" @click="draft.defaultStageId = stage.id">{{ draft.defaultStageId === stage.id ? '★' : '☆' }}</button>
          <select v-model="stage.kind" :aria-label="`Tipo de ${stage.label}`"><option value="open">Abierta</option><option value="won">Ganada</option><option value="lost">Perdida</option></select>
          <label class="pipeline-stage-active"><input v-model="stage.active" type="checkbox" :disabled="draft.defaultStageId === stage.id" :aria-label="`Etapa activa: ${stage.label}`"> Activa</label>
          <button type="button" :disabled="index === 0" :aria-label="`Subir ${stage.label}`" title="Subir etapa" @click="reorder(stage.id, -1)">↑</button><button type="button" :disabled="index === draft.stages.length - 1" :aria-label="`Bajar ${stage.label}`" title="Bajar etapa" @click="reorder(stage.id, 1)">↓</button>
          <button type="button" class="pipeline-danger" :disabled="draft.defaultStageId === stage.id || usedStages.includes(stage.id)" :aria-label="`Eliminar etapa ${stage.label}`" :title="usedStages.includes(stage.id) ? 'La etapa contiene oportunidades' : 'Eliminar etapa'" @click="removeStage(stage.id)">×</button>
        </div>
      </div>
    </div>
    <div class="pipeline-add-stage"><input v-model="stageName" placeholder="Nueva etapa (ej. Contactado)" :aria-label="`Nueva etapa de ${pipeline.name}`" maxlength="80" @keydown.enter.prevent="addStage"><button type="button" :disabled="!stageName.trim()" @click="addStage">＋ Agregar etapa</button></div>
    <p v-if="error" class="form-error" role="alert">{{ error }}</p>
    <div class="pipeline-save-row"><small>{{ opportunityCount }} oportunidad(es) en este embudo</small><button type="button" @click="draft = clone(pipeline); error = ''">Descartar cambios</button><button class="primary" type="submit">Guardar cambios</button></div>
  </form>
</template>
