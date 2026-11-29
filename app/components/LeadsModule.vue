<script setup lang="ts">
import { leadColumns, leadGenders, leadDocumentTypes, leadStatuses, filterLeads } from '~/utils/leads'
import type { Lead } from '~/utils/leads'
const props = defineProps<{ creating: boolean; today: string }>()
const { leads, storageError, refresh, addLead } = useLeads()
const router = useRouter()
const { opportunities } = useOpportunities()
const linkedLeads = computed(() => leads.value.map(lead => ({ ...lead, opportunities: opportunities.value.filter(item => item.leadId === lead.id).length })))
const query = ref(''), from = ref(''), to = ref(''), pageNumber = ref(1), pageSize = ref(10)
const filters = reactive<Partial<Record<keyof Lead, string>>>({})
const refreshMessage = ref(''), formError = ref('')
const savedMessage = useState('lead-saved-message', () => '')
const dateError = computed(() => from.value && to.value && from.value > to.value ? 'La fecha Desde debe ser anterior o igual a Hasta.' : '')
const filtered = computed(() => dateError.value ? [] : filterLeads(linkedLeads.value, query.value, filters, from.value, to.value))
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)))
const rows = computed(() => filtered.value.slice((pageNumber.value - 1) * pageSize.value, pageNumber.value * pageSize.value))
const start = computed(() => filtered.value.length ? (pageNumber.value - 1) * pageSize.value + 1 : 0)
const end = computed(() => Math.min(pageNumber.value * pageSize.value, filtered.value.length))
const hasFilters = computed(() => Boolean(query.value || from.value || to.value || Object.values(filters).some(Boolean)))
watch([query, from, to, pageSize, filters], () => { pageNumber.value = 1; refreshMessage.value = '' }, { deep: true })
watch(totalPages, value => { pageNumber.value = Math.min(pageNumber.value, value) })
function resetFilters() { query.value = ''; from.value = ''; to.value = ''; Object.keys(filters).forEach(key => delete filters[key as keyof Lead]) }
function refreshList() { savedMessage.value = ''; if (refresh()) refreshMessage.value = 'Listado actualizado' }
const emptyForm = () => ({ name: '', surname: '', company: '', gender: 'No registrado', documentType: 'DNI', identification: '', status: 'Nuevo', phone: '', email: '', channel: '', entryPoint: '', responsible: '' })
const form = reactive(emptyForm())
watch(() => props.creating, value => { if (value) { Object.assign(form, emptyForm()); formError.value = ''; savedMessage.value = '' } }, { immediate: true })
function registerLead() {
  formError.value = ''
  const data = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()])) as typeof form
  if (!data.name) { formError.value = 'Ingresa el nombre del lead.'; return }
  if (data.identification && leads.value.some(lead => lead.documentType === data.documentType && lead.identification === data.identification)) { formError.value = 'Ya existe un lead con ese tipo y número de documento.'; return }
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) { formError.value = 'Ingresa un correo válido.'; return }
  if (addLead({ ...data, id: crypto.randomUUID(), registeredAt: props.today, score: 0, opportunities: 0 })) {
    savedMessage.value = 'Lead registrado correctamente'
    router.push('/commercial/leads')
  }
}
const placeholders: Partial<Record<keyof Lead, string>> = { identification: 'Buscar por N°', documentType: 'Buscar por tipo', entryPoint: 'Buscar por punto', responsible: 'Buscar responsable' }
const formatDate = (value: string) => value ? value.split('-').reverse().join('/') : '—'
</script>

<template>
  <template v-if="creating">
    <header class="page-head leads-header"><div><h1>Registrar lead</h1><p class="muted">Registra un contacto interesado en los servicios de la clínica.</p></div><NuxtLink to="/commercial/leads" class="lead-back-link">← Volver a Leads</NuxtLink></header>
    <section class="content leads-content">
      <form class="panel lead-registration" @submit.prevent="registerLead">
        <h2>Datos del lead</h2>
        <div class="lead-form-grid">
          <label>Nombre*<input v-model="form.name" required maxlength="100" autocomplete="given-name"></label>
          <label>Apellido<input v-model="form.surname" maxlength="100" autocomplete="family-name"></label>
          <label>Empresa<input v-model="form.company" maxlength="160" autocomplete="organization"></label>
          <label>Género<select v-model="form.gender"><option v-for="value in leadGenders" :key="value">{{ value }}</option></select></label>
          <label>Tipo de documento<select v-model="form.documentType"><option v-for="value in leadDocumentTypes" :key="value">{{ value }}</option></select></label>
          <label>N° identificación<input v-model="form.identification" maxlength="30"></label>
          <label>Estado<select v-model="form.status"><option v-for="value in leadStatuses" :key="value">{{ value }}</option></select></label>
          <label>Teléfono<input v-model="form.phone" type="tel" maxlength="30" autocomplete="tel"></label>
          <label>Correo<input v-model="form.email" type="email" maxlength="160" autocomplete="email"></label>
          <label>Canal<select v-model="form.channel"><option value="">No registrado</option><option>Web</option><option>WhatsApp</option><option>Redes sociales</option><option>Referido</option><option>Otro</option></select></label>
          <label>Punto de entrada<input v-model="form.entryPoint" maxlength="160" placeholder="Ej. formulario web o campaña"></label>
          <label>Responsable<input v-model="form.responsible" maxlength="120"></label>
        </div>
        <p v-if="formError || storageError" class="form-error" role="alert">{{ formError || storageError }}</p>
        <div class="actions"><NuxtLink to="/commercial/leads" class="lead-cancel">Cancelar</NuxtLink><button class="primary" type="submit">Registrar lead</button></div>
      </form>
    </section>
  </template>
  <template v-else>
    <header class="page-head leads-header"><div><h1>Leads</h1><p class="muted">Lista de leads captados por marketing.</p></div><NuxtLink to="/commercial/leads/new" class="lead-register-button"><span aria-hidden="true">＋</span> Registrar lead</NuxtLink></header>
    <section class="content leads-content">
      <p v-if="storageError" class="form-error lead-feedback" role="alert">{{ storageError }}</p>
      <p v-if="savedMessage || refreshMessage" class="lead-feedback lead-success" role="status">{{ savedMessage || refreshMessage }}</p>
      <div class="leads-toolbar">
        <label class="leads-search"><span class="lead-search-icon" aria-hidden="true">⌕</span><input v-model="query" type="search" placeholder="Buscar..." aria-label="Buscar leads"></label>
        <div class="leads-toolbar-actions"><button v-if="hasFilters" class="lead-reset" @click="resetFilters">Limpiar filtros</button><button class="lead-refresh" aria-label="Actualizar leads" title="Actualizar leads" @click="refreshList">⟳</button></div>
      </div>
      <p v-if="dateError" class="form-error lead-feedback" role="alert">{{ dateError }}</p>
      <div class="leads-table-shell">
        <div class="leads-scroll" role="region" aria-label="Listado de leads, desplaza horizontalmente para ver todas las columnas" tabindex="0">
          <table class="leads-table">
            <caption class="lead-visually-hidden">Leads captados por marketing con filtros por columna</caption>
            <thead><tr><th v-for="column in leadColumns" :key="column.key" scope="col">{{ column.label }}</th></tr></thead>
            <tbody>
              <tr class="lead-column-filters">
                <td v-for="column in leadColumns" :key="column.key">
                  <div v-if="column.filter === 'date'" class="lead-date-filter"><label><span>Desde</span><input v-model="from" type="date" aria-label="Registro desde" title="Registro desde" :max="to || undefined"></label><label><span>Hasta</span><input v-model="to" type="date" aria-label="Registro hasta" title="Registro hasta" :min="from || undefined"></label></div>
                  <select v-else-if="column.filter === 'gender' || column.filter === 'document'" v-model="filters[column.key]" :aria-label="`Filtrar por ${column.label}`"><option :value="undefined">{{ column.filter === 'gender' ? 'Buscar por género' : 'Buscar por tipo' }}</option><option v-for="value in column.filter === 'gender' ? leadGenders : leadDocumentTypes" :key="value">{{ value }}</option></select>
                  <input v-else-if="column.filter === 'text'" v-model="filters[column.key]" :placeholder="placeholders[column.key] || `Buscar por ${column.label.toLowerCase()}`" :aria-label="`Filtrar por ${column.label}`">
                </td>
              </tr>
              <tr v-for="lead in rows" :key="lead.id" class="lead-data-row"><td v-for="column in leadColumns" :key="column.key"><span v-if="column.key === 'status'" class="lead-status" :class="{ 'lead-status-muted': lead.status === 'No interesado' }">{{ lead.status }}</span><span v-else-if="column.key === 'registeredAt'">{{ formatDate(lead.registeredAt) }}</span><span v-else>{{ lead[column.key] === '' || lead[column.key] == null ? '—' : lead[column.key] }}</span></td></tr>
            </tbody>
          </table>
          <div v-if="!rows.length" class="leads-empty" role="status"><span class="lead-empty-icon" aria-hidden="true">▣</span><strong>No hay datos para mostrar</strong><p>Ajusta los filtros o intenta con otra búsqueda.</p></div>
        </div>
      </div>
      <div class="leads-pagination">
        <label>Elementos por página:<select v-model.number="pageSize" aria-label="Elementos por página"><option :value="10">10</option><option :value="25">25</option><option :value="50">50</option></select></label>
        <span aria-live="polite">{{ filtered.length ? `${start}–${end}` : '0' }} de {{ filtered.length }}</span>
        <div class="lead-page-buttons"><button aria-label="Primera página" :disabled="pageNumber === 1" @click="pageNumber = 1">|‹</button><button aria-label="Página anterior" :disabled="pageNumber === 1" @click="pageNumber--">‹</button><button aria-label="Página siguiente" :disabled="pageNumber >= totalPages" @click="pageNumber++">›</button><button aria-label="Última página" :disabled="pageNumber >= totalPages" @click="pageNumber = totalPages">›|</button></div>
      </div>
    </section>
  </template>
</template>

<style scoped src="~/assets/css/leads.css"></style>
