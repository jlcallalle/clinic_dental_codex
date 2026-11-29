export const catalogUnits = [{ code: 'U', label: 'UNIDAD' }, { code: 'H', label: 'HORA' }, { code: 'SES', label: 'SESIÓN' }, { code: 'PAQ', label: 'PAQUETE' }] as const
export interface CatalogItem { id: string; name: string; sku: string; type: 'product' | 'service'; unit: string; priceCents: number; taxBasisPoints: number; currency: 'PEN' | 'USD'; active: boolean; description: string }
export const normalizeCatalogText = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
export const catalogMoney = (value: number, currency: string) => new Intl.NumberFormat('es-PE', { style: 'currency', currency, minimumFractionDigits: 2 }).format(value / 100)
export const catalogUnitLabel = (unit: string) => `${unit} - ${catalogUnits.find(value => value.code === unit)?.label || unit}`
export function validateCatalogItem(item: CatalogItem, items: CatalogItem[]): string {
  if (!item.name.trim() || !item.sku.trim()) return 'Completa el nombre y el SKU.'
  if (items.some(value => value.id !== item.id && value.sku.trim().toUpperCase() === item.sku.trim().toUpperCase())) return 'Ya existe un producto o servicio con ese SKU.'
  if (!['product', 'service'].includes(item.type) || !['PEN', 'USD'].includes(item.currency) || !catalogUnits.some(unit => unit.code === item.unit)) return 'Selecciona un tipo, unidad y moneda válidos.'
  if (!Number.isSafeInteger(item.priceCents) || item.priceCents < 0) return 'Ingresa un precio válido, mayor o igual a cero.'
  if (!Number.isInteger(item.taxBasisPoints) || item.taxBasisPoints < 0 || item.taxBasisPoints > 10000) return 'El impuesto debe estar entre 0 y 100%.'
  return ''
}
export function filterCatalog(items: CatalogItem[], name: string, sku: string, type: string, status: string) {
  return items.filter(item => normalizeCatalogText(item.name).includes(normalizeCatalogText(name)) && normalizeCatalogText(item.sku).includes(normalizeCatalogText(sku)) && (!type || item.type === type) && (!status || item.active === (status === 'active'))).sort((a, b) => a.name.localeCompare(b.name, 'es'))
}
