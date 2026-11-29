export default defineNuxtConfig({
  compatibilityDate: '2026-11-27',
  ssr: false,
  devtools: { enabled: false },
  css: ['~/assets/css/main.css', '~/assets/css/theme-mininal.css'],
  app: { head: { title: 'ClinikOS · Local', htmlAttrs: { lang: 'es' }, meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }] } },
})
