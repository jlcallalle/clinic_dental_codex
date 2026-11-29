<script setup lang="ts">
import { isOpportunityStage as isStage, opportunityMoney, summarizeOpportunities, filterOpportunities } from '~/utils/opportunities'
import type { Opportunity, OpportunityStage } from '~/utils/opportunities'
const props = defineProps<{ creating: boolean; today: string }>()
const route = useRoute(), router = useRouter()
const { opportunities, loaded, opportunityError, saveOpportunity, moveOpportunity } = useOpportunities()
const { leads, storageError: leadsError } = useLeads()
const { pipelines, pipelinesLoaded } = usePipelines()
const selectedPipelineId = useState('opportunities-pipeline', () => 'sales')
watch(pipelines, values => { if (!values.some(value => value.id === selectedPipelineId.value)) selectedPipelineId.value = (values.find(value => value.active) || values[0])!.id }, { immediate: true })
const activePipeline = computed(() => {
  const existing = props.creating && typeof route.query.edit === 'string' ? opportunities.value.find(item => item.id === route.query.edit) : undefined
  const id = props.creating ? existing ? existing.pipelineId || 'sales' : typeof route.query.pipeline === 'string' ? route.query.pipeline : selectedPipelineId.value : selectedPipelineId.value
  return pipelines.value.find(item => item.id === id) || pipelines.value.find(item => item.active) || pipelines.value[0]!
})
const opportunityStages = computed(() => activePipeline.value.stages)
const isOpportunityStage = (value: unknown) => isStage(value, opportunityStages.value)
const pipelineOpportunities = computed(() => opportunities.value.filter(item => (item.pipelineId || 'sales') === activePipeline.value.id))
const view = useState<'board' | 'list'>('opportunities-view', () => 'board')
const showLost = useState('opportunities-show-lost', () => false)
const responsible = ref(''), creationDate = ref(''), period = ref(''), newest = ref(true)
const message = useState('opportunity-saved-message', () => '')
const formError = ref(''), dragOver = ref('')
const filtered = computed(() => filterOpportunities(pipelineOpportunities.value, responsible.value, creationDate.value, period.value, newest.value, props.today))
const summary = computed(() => summarizeOpportunities(filtered.value, opportunityStages.value))
const responsibleOptions = computed(() => [...new Set(pipelineOpportunities.value.map(item => item.responsible).filter(Boolean))].sort((a, b) => a.localeCompare(b)))
const visibleStages = computed(() => opportunityStages.value.filter(stage => (stage.active || pipelineOpportunities.value.some(item => item.stage === stage.id)) && (showLost.value || stage.kind !== 'lost')))
const inStage = (stage: OpportunityStage) => filtered.value.filter(item => item.stage === stage)
const editingId = computed(() => typeof route.query.edit === 'string' ? route.query.edit : '')
const editingItem = computed(() => opportunities.value.find(item => item.id === editingId.value))
const missingEdit = computed(() => props.creating && loaded.value && Boolean(editingId.value) && !editingItem.value)
const emptyForm = () => ({ title: '', clientName: '', leadId: '', responsible: activePipeline.value.assignment === 'fixed' ? activePipeline.value.defaultResponsible : '', amount: '0', stage: activePipeline.value.defaultStageId as OpportunityStage, expectedDate: '', notes: '' })
const form = reactive(emptyForm())
watch([() => props.creating, () => route.query.edit, () => route.query.stage, () => route.query.pipeline, loaded, pipelinesLoaded], () => {
  if (!props.creating) return
  message.value = ''; formError.value = ''
  if (editingId.value && !loaded.value) return
  const item = editingItem.value
  Object.assign(form, item ? { title: item.title, clientName: item.clientName, leadId: item.leadId, responsible: item.responsible, amount: String(item.amountCents / 100), stage: item.stage, expectedDate: item.expectedDate, notes: item.notes } : { ...emptyForm(), stage: typeof route.query.stage === 'string' && opportunityStages.value.some(stage => stage.id === route.query.stage && stage.active) ? route.query.stage : activePipeline.value.defaultStageId })
}, { immediate: true })
watch(() => form.leadId, id => { const lead = leads.value.find(value => value.id === id); if (lead && !editingId.value) { form.clientName = [lead.name, lead.surname].filter(Boolean).join(' '); if (!form.responsible) form.responsible = lead.responsible || '' } })
function submit() {
  formError.value = ''
  if (!form.title.trim() || !form.clientName.trim()) { formError.value = 'Completa el título y el nombre del cliente.'; return }
  const amount = Number(form.amount)
  const cents = Math.round(amount * 100)
  if (form.amount === '' || !Number.isFinite(amount) || amount < 0 || !Number.isSafeInteger(cents)) { formError.value = 'Ingresa un importe válido, mayor o igual a cero.'; return }
  if (!activePipeline.value.active && !editingId.value) { formError.value = 'Selecciona un embudo activo para crear oportunidades.'; return }
  if (!isOpportunityStage(form.stage)) { formError.value = 'Selecciona una etapa válida.'; return }
  if (form.leadId && !leads.value.some(lead => lead.id === form.leadId)) { formError.value = 'Selecciona un lead disponible.'; return }
  const current = editingItem.value
  if (editingId.value && !current) { formError.value = 'La oportunidad ya no está disponible.'; return }
  const item: Opportunity = { pipelineId: activePipeline.value.id, id: current?.id || crypto.randomUUID(), title: form.title.trim(), clientName: form.clientName.trim(), leadId: form.leadId, responsible: form.responsible.trim() || (activePipeline.value.assignment === 'fixed' ? activePipeline.value.defaultResponsible : ''), amountCents: cents, stage: form.stage, createdAt: current?.createdAt || new Date().toISOString(), createdDate: current?.createdDate || props.today, expectedDate: form.expectedDate, notes: form.notes.trim() }
  if (saveOpportunity(item, Boolean(editingId.value))) { message.value = editingId.value ? 'Oportunidad actualizada' : 'Oportunidad creada'; router.push('/commercial/opportunities') }
}
function changeStage(item: Opportunity, event: Event) {
  const select = event.target as HTMLSelectElement
  if (moveOpportunity(item.id, select.value)) message.value = 'Etapa actualizada'
  else select.value = item.stage
}
function beginDrag(event: DragEvent, id: string) { event.dataTransfer?.setData('text/plain', id); if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move' }
function dropCard(event: DragEvent, stage: OpportunityStage) { dragOver.value = ''; const id = event.dataTransfer?.getData('text/plain'); if (id && moveOpportunity(id, stage)) message.value = 'Etapa actualizada' }
watch([selectedPipelineId, pipelinesLoaded], () => { newest.value = activePipeline.value.newestFirst; responsible.value = '' }, { immediate: true })
const newOpportunityPath = computed(() => ({ path: '/commercial/opportunities/new', query: { pipeline: activePipeline.value.id } }))
const firstContactOverdue = (item: Opportunity) => activePipeline.value.firstContactHours > 0 && item.stage === activePipeline.value.defaultStageId && Date.now() - new Date(item.createdAt).getTime() > activePipeline.value.firstContactHours * 3600000
const editPath = (id: string) => ({ path: '/commercial/opportunities/new', query: { edit: id } })
const dateLabel = (date: string) => date ? date.split('-').reverse().join('/') : '—'
</script>

<template>
  <template v-if="creating">
    <header class="page-head opportunities-header"><div><h1>{{ editingId ? 'Editar oportunidad' : 'Nueva oportunidad' }}</h1><p class="muted">Registra el negocio y define su siguiente paso comercial.</p></div><NuxtLink to="/commercial/opportunities" class="op-back">← Volver al tablero</NuxtLink></header>
    <section class="content opportunities-content">
      <section v-if="missingEdit" class="panel"><h2>Oportunidad no disponible</h2><p>Vuelve al tablero y selecciona una oportunidad existente.</p><NuxtLink to="/commercial/opportunities">Volver a Oportunidades</NuxtLink></section>
      <form v-else class="panel opportunity-form" @submit.prevent="submit">
        <h2>Datos de la oportunidad</h2><p class="muted">Embudo: {{ activePipeline.name }}</p>
        <p v-if="leadsError" class="form-error" role="alert">{{ leadsError }}</p>
        <div class="op-form-grid">
          <label class="op-wide">Título de la oportunidad*<input v-model="form.title" required maxlength="160" placeholder="Ej. plan de tratamiento odontológico"></label>
          <label>Lead vinculado<select v-model="form.leadId"><option value="">Sin lead vinculado</option><option v-for="lead in leads" :key="lead.id" :value="lead.id">{{ lead.name }} {{ lead.surname }}{{ lead.company ? ` · ${lead.company}` : '' }}</option></select></label>
          <label>Cliente o contacto*<input v-model="form.clientName" required maxlength="160" autocomplete="name"></label>
          <label>Valor estimado (S/)*<input v-model="form.amount" required type="number" min="0" step="0.01" inputmode="decimal"></label>
          <label>Etapa<select v-model="form.stage"><option v-for="stage in opportunityStages" :key="stage.id" :value="stage.id" :disabled="!stage.active">{{ stage.label }}{{ stage.active ? '' : ' (inactiva)' }}</option></select></label>
          <label>Responsable<input v-model="form.responsible" maxlength="120"></label>
          <label>Fecha estimada de cierre<input v-model="form.expectedDate" type="date"></label>
          <label class="op-wide">Notas<textarea v-model="form.notes" rows="4" maxlength="3000" placeholder="Necesidades del cliente y próximos pasos"></textarea></label>
        </div>
        <p v-if="formError || opportunityError" class="form-error" role="alert">{{ formError || opportunityError }}</p>
        <div class="actions"><NuxtLink to="/commercial/opportunities" class="op-outline">Cancelar</NuxtLink><button class="primary" type="submit">{{ editingId ? 'Guardar cambios' : 'Crear oportunidad' }}</button></div>
      </form>
    </section>
  </template>
  <template v-else>
    <header class="page-head opportunities-header"><div><h1>Oportunidades</h1><p class="muted">Crea, avanza y cierra tus negocios sin salir del tablero.</p></div>
      <div class="op-header-actions">
        <div class="op-view-toggle" role="group" aria-label="Vista de oportunidades"><button :aria-pressed="view === 'board'" :class="{ selected: view === 'board' }" aria-label="Vista tablero" title="Vista tablero" @click="view = 'board'"><i class="bx bx-bar-chart-alt-2" aria-hidden="true"/></button><button :aria-pressed="view === 'list'" :class="{ selected: view === 'list' }" aria-label="Vista lista" title="Vista lista" @click="view = 'list'"><i class="bx bx-list-ul" aria-hidden="true"/></button></div>
        <NuxtLink :to="newOpportunityPath" class="op-primary"><span aria-hidden="true">＋</span> Nueva oportunidad</NuxtLink><NuxtLink to="/commercial/leads" class="op-outline"><i class="bx bx-list-ul" aria-hidden="true"/> Ver leads</NuxtLink>
        <details class="op-settings"><summary aria-label="Configurar tablero" title="Configurar tablero"><i class="bx bx-cog" aria-hidden="true"/></summary><div><strong>Tablero</strong><label><input v-model="showLost" type="checkbox"> Mostrar Cerrado Perdido</label><NuxtLink to="/commercial/pipelines">Ver embudos y etapas</NuxtLink></div></details>
      </div>
    </header>
    <div class="op-filters">
      <label v-if="pipelines.length > 1" class="op-owner"><span>Embudo</span><select v-model="selectedPipelineId" aria-label="Seleccionar embudo"><option v-for="pipeline in pipelines" :key="pipeline.id" :value="pipeline.id">{{ pipeline.name }}{{ pipeline.active ? '' : ' (inactivo)' }}</option></select></label>
      <label class="op-owner"><span>Responsable</span><select v-model="responsible" aria-label="Filtrar por responsable"><option value="">Todos</option><option value="__unassigned__">Sin asignar</option><option v-for="name in responsibleOptions" :key="name">{{ name }}</option></select></label>
      <label class="op-created"><span>Fecha de creación</span><input v-model="creationDate" type="date" aria-label="Fecha de creación"></label>
      <select v-model="period" class="op-period" aria-label="Períodos"><option value="">Períodos: todos</option><option value="today">Hoy</option><option value="week">Últimos 7 días</option><option value="month">Este mes</option></select>
      <button class="op-sort" @click="newest = !newest">{{ newest ? '↓ Más nuevas primero' : '↑ Más antiguas primero' }}</button><button v-if="responsible || creationDate || period" class="op-reset" @click="responsible = ''; creationDate = ''; period = ''">Limpiar filtros</button>
    </div>
    <section class="content opportunities-content">
      <p v-if="opportunityError" class="form-error op-feedback" role="alert">{{ opportunityError }}</p><p v-if="message" class="op-feedback op-success" role="status">{{ message }}</p>
<p v-if="!activePipeline.active" class="op-feedback">Este embudo está inactivo. Conserva su historial; selecciona uno activo para crear o mover oportunidades.</p>
      <div class="op-metrics">
        <div class="op-metric"><small>Abiertas</small><strong>{{ summary.open }}</strong></div><div class="op-metric"><small>Valor en juego</small><strong class="op-green">{{ opportunityMoney(summary.openValue) }}</strong></div><div class="op-metric"><small>Ganadas</small><strong class="op-green">{{ summary.won }}</strong><small>{{ opportunityMoney(summary.wonValue) }}</small></div><div class="op-metric"><small>Perdidas</small><strong class="op-red">{{ summary.lost }}</strong></div>
      </div>
      <div v-if="view === 'board'" class="op-board" role="region" aria-label="Tablero de oportunidades, desplaza horizontalmente para ver las etapas" tabindex="0">
        <section v-for="stage in visibleStages" :key="stage.id" class="op-column" :class="{ 'op-drop-target': dragOver === stage.id }" :style="{ '--stage-color': stage.color }" :aria-label="`Etapa ${stage.label}`" @dragover.prevent="dragOver = stage.id" @dragleave.self="dragOver = ''" @drop.prevent="dropCard($event, stage.id)">
          <div class="op-column-header"><h2>{{ stage.label }}</h2><span class="op-count">{{ inStage(stage.id).length }}</span><NuxtLink :to="{ path: '/commercial/opportunities/new', query: { stage: stage.id, pipeline: activePipeline.id } }" :aria-label="`Nueva oportunidad en ${stage.label}`" v-if="activePipeline.active && stage.active" class="op-column-add">＋</NuxtLink></div>
          <div class="op-column-content"><p v-if="!inStage(stage.id).length" class="op-column-empty">Sin oportunidades</p>
            <article v-for="item in inStage(stage.id)" :key="item.id" class="op-card" :draggable="activePipeline.active" @dragstart="beginDrag($event, item.id)" @dragend="dragOver = ''">
              <NuxtLink :to="editPath(item.id)" class="op-card-title">{{ item.title }}</NuxtLink><p class="op-client">{{ item.clientName }}</p><span v-if="firstContactOverdue(item)" class="op-overdue">Primer contacto vencido</span><strong class="op-card-value">{{ opportunityMoney(item.amountCents) }}</strong><p class="op-responsible"><i class="bx bx-user" aria-hidden="true"/> {{ item.responsible || 'Sin asignar' }}</p><small v-if="item.expectedDate">Cierre: {{ dateLabel(item.expectedDate) }}</small>
              <select :disabled="!activePipeline.active" :value="item.stage" :aria-label="`Etapa de ${item.title}`" @change="changeStage(item, $event)"><option v-for="target in opportunityStages" :key="target.id" :value="target.id" :disabled="!target.active">{{ target.label }}{{ target.active ? '' : ' (inactiva)' }}</option></select>
            </article>
          </div>
        </section>
      </div>
      <div v-else class="op-list-wrap" role="region" aria-label="Lista de oportunidades" tabindex="0"><table class="op-list"><thead><tr><th>Oportunidad</th><th>Cliente</th><th>Responsable</th><th>Valor</th><th>Etapa</th><th>Creación</th><th>Cierre estimado</th></tr></thead><tbody><tr v-for="item in filtered" :key="item.id"><td><NuxtLink :to="editPath(item.id)">{{ item.title }}</NuxtLink></td><td>{{ item.clientName }}</td><td>{{ item.responsible || 'Sin asignar' }}</td><td>{{ opportunityMoney(item.amountCents) }}</td><td><select :disabled="!activePipeline.active" :value="item.stage" :aria-label="`Etapa de ${item.title}`" @change="changeStage(item, $event)"><option v-for="stage in opportunityStages" :key="stage.id" :value="stage.id" :disabled="!stage.active">{{ stage.label }}{{ stage.active ? '' : ' (inactiva)' }}</option></select></td><td>{{ dateLabel(item.createdDate) }}</td><td>{{ dateLabel(item.expectedDate) }}</td></tr><tr v-if="!filtered.length"><td colspan="7" class="op-list-empty">No hay oportunidades para mostrar.</td></tr></tbody></table></div>
    </section>
  </template>
</template>

<style scoped src="~/assets/css/opportunities.css"></style>
