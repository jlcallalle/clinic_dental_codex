import { isPageName, pagePath } from '~/utils/navigation'

export default defineNuxtRouteMiddleware(to => {
  if (to.path === '/commercial') return navigateTo({ path: '/commercial/my-day', query: to.query, hash: to.hash }, { replace: true, redirectCode: 301 })
  const legacyPage = to.query.page
  if (isPageName(legacyPage)) {
    const { page, ...query } = to.query
    return navigateTo({ path: pagePath(legacyPage), query, hash: to.hash }, { replace: true, redirectCode: 301 })
  }
  if (to.path === '/home' || (to.path !== '/' && to.path.endsWith('/'))) {
    return navigateTo({ path: to.path === '/home' ? '/' : to.path.replace(/\/+$/, ''), query: to.query, hash: to.hash }, { replace: true, redirectCode: 301 })
  }
})
