<script setup lang="ts">
import { catalogUnits, catalogMoney, catalogUnitLabel, filterCatalog } from '~/utils/catalog'
import type { CatalogItem } from '~/utils/catalog'
const props = defineProps<{ creating: boolean }>()
const route = useRoute(), router = useRouter()
const { catalog, catalogLoaded, catalogError, refreshCatalog, saveCatalogItem, setCatalogActive } = useCatalog()
const nameFilter = ref(''), skuFilter = ref(''), typeFilter = ref(''), statusFilter = ref(''), page = ref(1), pageSize = ref(10)
const message = useState('catalog-message', () => '')
const formError = ref('')
const filtered = computed(() => filterCatalog(catalog.value, nameFilter.value, skuFilter.value, typeFilter.value, statusFilter.value))
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)))
const rows = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
const from = computed(() => filtered.value.length ? (page.value - 1) * pageSize.value + 1 : 0)
const to = computed(() => Math.min(page.value * pageSize.value, filtered.value.length))
watch([nameFilter, skuFilter, typeFilter, statusFilter, pageSize], () => { page.value = 1 })
watch(pageCount, value => { page.value = Math.min(page.value, value) })
const hasFilters = computed(() => nameFilter.value || skuFilter.value || typeFilter.value || statusFilter.value)
function clearFilters() { nameFilter.value = ''; skuFilter.value = ''; typeFilter.value = ''; statusFilter.value = '' }
const editId = computed(() => typeof route.query.edit === 'string' ? route.query.edit : '')
const editItem = computed(() => catalog.value.find(item => item.id === editId.value))
const missingEdit = computed(() => props.creating && catalogLoaded.value && Boolean(editId.value) && !editItem.value)
const emptyForm = () => ({ name: '', sku: '', type: 'service' as CatalogItem['type'], unit: 'U', price: '0', tax: '18', currency: 'PEN' as CatalogItem['currency'], active: true, description: '' })
const form = reactive(emptyForm())
watch([() => props.creating, () => route.query.edit, catalogLoaded], () => {
  if (!props.creating) return
  message.value = ''; formError.value = ''
  const item = editItem.value
  Object.assign(form, item ? { name: item.name, sku: item.sku, type: item.type, unit: item.unit, price: String(item.priceCents / 100), tax: String(item.taxBasisPoints / 100), currency: item.currency, active: item.active, description: item.description } : emptyForm())
}, { immediate: true })
function save() {
  formError.value = ''
  if (!form.name.trim() || !form.sku.trim()) { formError.value = 'Completa el nombre y el SKU.'; return }
  if (form.price === '' || form.tax === '' || !Number.isFinite(Number(form.price)) || !Number.isFinite(Number(form.tax))) { formError.value = 'Completa el precio y el impuesto con valores válidos.'; return }
  if (editId.value && !editItem.value) { formError.value = 'El registro ya no está disponible.'; return }
  const item: CatalogItem = { id: editId.value || crypto.randomUUID(), name: form.name, sku: form.sku, type: form.type, unit: form.unit, priceCents: Math.round(Number(form.price) * 100), taxBasisPoints: Math.round(Number(form.tax) * 100), currency: form.currency, active: form.active, description: form.description }
  if (saveCatalogItem(item, Boolean(editId.value))) { message.value = editId.value ? 'Registro actualizado correctamente' : 'Registro creado correctamente'; router.push('/master-data/products-services') }
}
function toggleItem(item: CatalogItem) { if (setCatalogActive(item.id, !item.active)) message.value = item.active ? 'Registro desactivado' : 'Registro activado' }
function refresh() { message.value = ''; if (refreshCatalog()) message.value = 'Catálogo actualizado' }
const editPath = (id: string) => ({ path: '/master-data/products-services/new', query: { edit: id } })
</script>

<template>
  <template v-if="creating">
    <header class="page-head catalog-header"><div><h1>{{ editId ? 'Editar producto o servicio' : 'Nuevo producto o servicio' }}</h1><p class="muted">Define los datos, precio y unidad del catálogo.</p></div><NuxtLink to="/master-data/products-services" class="catalog-back">← Volver al catálogo</NuxtLink></header>
    <section class="content catalog-content">
      <section v-if="missingEdit" class="panel"><h2>Registro no disponible</h2><p>Vuelve al catálogo y selecciona un producto o servicio existente.</p></section>
      <form v-else class="panel catalog-form" @submit.prevent="save">
        <h2>Datos del producto o servicio</h2>
        <div class="catalog-form-grid">
          <label class="catalog-wide">Nombre*<input v-model="form.name" required maxlength="180" placeholder="Ej. Consulta odontológica"></label>
          <label>SKU*<input v-model="form.sku" required maxlength="50" placeholder="Ej. DD-CONS" autocomplete="off"></label>
          <label>Tipo<select v-model="form.type"><option value="service">Servicio</option><option value="product">Producto</option></select></label>
          <label>Unidad de medida<select v-model="form.unit"><option v-for="unit in catalogUnits" :key="unit.code" :value="unit.code">{{ unit.code }} - {{ unit.label }}</option></select></label>
          <label>Moneda<select v-model="form.currency"><option value="PEN">PEN · Sol peruano</option><option value="USD">USD · Dólar estadounidense</option></select></label>
          <label>Precio*<input v-model="form.price" required type="number" min="0" step="0.01" inputmode="decimal"></label>
          <label>Impuesto (%)*<input v-model="form.tax" required type="number" min="0" max="100" step="0.01" inputmode="decimal"></label>
          <label class="catalog-wide">Descripción<textarea v-model="form.description" rows="3" maxlength="2000" placeholder="Descripción opcional"></textarea></label>
          <label class="catalog-active"><input v-model="form.active" type="checkbox"> Activo</label>
        </div>
        <p v-if="formError || catalogError" class="form-error" role="alert">{{ formError || catalogError }}</p>
        <div class="actions"><NuxtLink to="/master-data/products-services" class="catalog-secondary">Cancelar</NuxtLink><button class="primary" type="submit">Guardar {{ form.type === 'service' ? 'servicio' : 'producto' }}</button></div>
      </form>
    </section>
  </template>
  <template v-else>
    <header class="page-head catalog-header"><div><h1>Productos y servicios</h1><p class="muted">Catálogo de productos y servicios de la clínica.</p></div><NuxtLink to="/master-data/products-services/new" class="catalog-primary"><span aria-hidden="true">＋</span> Nuevo producto o servicio</NuxtLink></header>
    <section class="content catalog-content">
      <p v-if="catalogError" class="form-error catalog-feedback" role="alert">{{ catalogError }}</p><p v-if="message" class="catalog-feedback catalog-success" role="status">{{ message }}</p>
      <div class="catalog-toolbar"><div class="catalog-quick-filters"><label>Tipo<select v-model="typeFilter" aria-label="Filtrar por tipo"><option value="">Todos</option><option value="service">Servicios</option><option value="product">Productos</option></select></label><label>Estado<select v-model="statusFilter" aria-label="Filtrar por estado"><option value="">Todos</option><option value="active">Activos</option><option value="inactive">Inactivos</option></select></label><button v-if="hasFilters" class="catalog-clear" @click="clearFilters">Limpiar filtros</button></div><button class="catalog-refresh" aria-label="Actualizar catálogo" title="Actualizar catálogo" @click="refresh">⟳</button></div>
      <div class="catalog-table-shell"><div class="catalog-scroll" role="region" tabindex="0" aria-label="Catálogo de productos y servicios, desplaza horizontalmente para ver las columnas">
        <table class="catalog-table"><caption class="catalog-sr-only">Catálogo de productos y servicios</caption><thead><tr><th scope="col">Nombre</th><th scope="col">SKU</th><th scope="col">Tipo</th><th scope="col">Unidad</th><th scope="col">Precio</th><th scope="col">Impuesto</th><th scope="col">Moneda</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead><tbody>
          <tr class="catalog-column-filters"><td><input v-model="nameFilter" aria-label="Buscar por nombre" placeholder="Buscar por Nombre"></td><td><input v-model="skuFilter" aria-label="Buscar por SKU" placeholder="Buscar por SKU"></td><td colspan="7"/></tr>
          <tr v-for="item in rows" :key="item.id"><td><NuxtLink :to="editPath(item.id)" :title="item.name" class="catalog-name-link">{{ item.name }}</NuxtLink></td><td>{{ item.sku }}</td><td>{{ item.type === 'service' ? 'Servicio' : 'Producto' }}</td><td>{{ catalogUnitLabel(item.unit) }}</td><td class="catalog-numeric">{{ catalogMoney(item.priceCents, item.currency) }}</td><td class="catalog-numeric">{{ (item.taxBasisPoints / 100).toFixed(2) }}%</td><td>{{ item.currency }}</td><td><span class="catalog-status" :class="{ inactive: !item.active }">{{ item.active ? 'Activo' : 'Inactivo' }}</span></td><td><details class="catalog-actions" @keydown.esc="($event.currentTarget as HTMLDetailsElement).open = false"><summary :aria-label="`Acciones de ${item.name}`" title="Acciones">⋮</summary><div><NuxtLink :to="editPath(item.id)">Editar</NuxtLink><button type="button" @click="toggleItem(item); ($event.currentTarget as HTMLElement).closest('details')?.removeAttribute('open')">{{ item.active ? 'Desactivar' : 'Activar' }}</button></div></details></td></tr>
        </tbody></table>
        <div v-if="!rows.length" class="catalog-empty" role="status"><i class="bx bx-wrench" aria-hidden="true"/><strong>No hay productos o servicios para mostrar</strong><p>{{ hasFilters ? 'Ajusta los filtros o intenta con otra búsqueda.' : 'Agrega tu primer producto o servicio al catálogo.' }}</p></div>
      </div></div>
      <div class="catalog-pagination"><label>Elementos por página:<select v-model.number="pageSize" aria-label="Elementos por página"><option :value="10">10</option><option :value="25">25</option><option :value="50">50</option></select></label><span aria-live="polite">{{ filtered.length ? `${from}–${to}` : '0' }} de {{ filtered.length }}</span><div><button aria-label="Primera página" :disabled="page === 1" @click="page = 1">|‹</button><button aria-label="Página anterior" :disabled="page === 1" @click="page--">‹</button><button aria-label="Página siguiente" :disabled="page >= pageCount" @click="page++">›</button><button aria-label="Última página" :disabled="page >= pageCount" @click="page = pageCount">›|</button></div></div>
    </section>
  </template>
</template>
<style scoped src="~/assets/css/catalog.css"></style>
