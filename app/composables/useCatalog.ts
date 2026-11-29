import { validateCatalogItem } from '~/utils/catalog'
import type { CatalogItem } from '~/utils/catalog'
export function useCatalog() {
  const catalog = useState<CatalogItem[]>('master-catalog', () => [])
  const catalogLoaded = useState('master-catalog-loaded', () => false)
  const catalogError = useState('master-catalog-error', () => '')
  function refreshCatalog() {
    try {
      const raw = localStorage.getItem('dental-products-services-v1')
      const items: unknown = raw ? JSON.parse(raw) : []
      if (!Array.isArray(items) || !items.every(item => item && ['id', 'name', 'sku', 'description'].every(field => typeof item[field] === 'string') && typeof item.active === 'boolean' && !validateCatalogItem(item, items)) || new Set(items.map(item => item.id)).size !== items.length) throw new Error('Invalid catalog')
      catalog.value = items; catalogLoaded.value = true; catalogError.value = ''; return true
    } catch { catalogError.value = 'No se pudo recuperar el catálogo guardado en este navegador.'; return false }
  }
  function saveCatalogItem(item: CatalogItem, editing = false) {
    if (!catalogLoaded.value && !refreshCatalog()) return false
    const error = validateCatalogItem(item, catalog.value)
    if (error) { catalogError.value = error; return false }
    const exists = catalog.value.some(value => value.id === item.id)
    if (editing && !exists) { catalogError.value = 'El registro ya no está disponible.'; return false }
    const clean = { ...item, name: item.name.trim(), sku: item.sku.trim().toUpperCase(), description: item.description.trim() }
    const next = exists ? catalog.value.map(value => value.id === clean.id ? clean : value) : [...catalog.value, clean]
    try { localStorage.setItem('dental-products-services-v1', JSON.stringify(next)); catalog.value = next; catalogError.value = ''; return true }
    catch { catalogError.value = 'No se pudo guardar el catálogo. Revisa el almacenamiento del navegador e inténtalo de nuevo.'; return false }
  }
  function setCatalogActive(id: string, active: boolean) { const item = catalog.value.find(value => value.id === id); return item ? saveCatalogItem({ ...item, active }, true) : false }
  onMounted(() => { if (!catalogLoaded.value) refreshCatalog() })
  return { catalog, catalogLoaded, catalogError, refreshCatalog, saveCatalogItem, setCatalogActive }
}
