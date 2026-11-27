# Codex Dental — Vue y Nuxt

Reconstrucción local con Nuxt 4, Vue 3 y TypeScript. Incluye inicio, pacientes, agenda y odontograma con componentes Vue y estado reactivo.

## Ejecutar

En D:\CODEX\codex-dental:

```powershell
npm install
npm run dev
```

Abre http://localhost:4173. npm start también inicia el entorno de desarrollo.

```powershell
npm run typecheck
npm run build
npm run preview
```

## Estructura

- app/app.vue: interfaz, navegación Vue Router y formularios Vue.
- app/components/DentalChart.vue: piezas, superficies y registro de hallazgos.
- app/components/DentalArch.vue: arcadas SVG interactivas con volumen simulado.
- app/composables/useDental.ts: tipos, estado compartido y persistencia local.
- app/assets/css/main.css: estilos basados en las capturas.

Conserva los datos anteriores de localStorage bajo la clave dental-local-v1 si se abre en el mismo navegador y origen http://localhost:4173. No conecta con producción. Es un prototipo sin autenticación ni base de datos de servidor; no usar todavía para historias clínicas reales. Facturación y módulos sin capturas quedan pendientes. La vista 3D es una ilustración, no un modelo tridimensional.
