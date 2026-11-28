export const pageNames = ['home', 'patients', 'agenda', 'dental', 'commercial', 'finance', 'hr', 'admin', 'critical', 'coding', 'reports', 'dispatch'] as const

export function isPageName(value: unknown): value is typeof pageNames[number] {
  return typeof value === 'string' && pageNames.some(page => page === value)
}

export const pagePath = (page: string) => page === 'home' ? '/' : `/${page}`
