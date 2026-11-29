# Codex Dental — Vue y Nuxt

Ubicación principal: `D:\CODEX\codex-dental`. Los cambios y las verificaciones del proyecto se realizan en esta carpeta.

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

## Detalle técnico

| Tecnología | Uso en la aplicación |
| --- | --- |
| Vue 3 | Interfaz, componentes `.vue`, formularios y estado reactivo mediante Composition API. |
| Nuxt 4 | Estructura de la aplicación, importaciones automáticas, configuración, desarrollo y compilación. |
| TypeScript | Tipos para pacientes, citas y hallazgos, y lógica de los componentes y composables. |
| Vue Router 4 | Navegación por rutas como `/patients`, `/agenda` y `/dental`, con redirección de los enlaces antiguos con `?page=`. |
| CSS | Estilos globales, diseño adaptable y temas de la interfaz. |
| SVG | Representación interactiva de las arcadas y piezas del odontograma. La vista con volumen es una ilustración, no un modelo 3D real. |
| localStorage | Persistencia temporal del prototipo en el navegador; se reemplazará por la persistencia centralizada en Supabase. |
| Node.js y npm | Ejecución de Nuxt y gestión de dependencias y comandos del proyecto. |
| Vite | Servidor de desarrollo, actualización automática al guardar y procesamiento de los recursos del cliente. |
| Nitro | Servidor de Nuxt y tecnología prevista para los endpoints `/api`. El servidor ya está integrado; los endpoints de negocio están pendientes. |
| Supabase (PostgreSQL) | Base de datos prevista para pacientes, citas, consultorios, hallazgos odontológicos y otros registros. Integración pendiente. |
| vue-tsc | Comprobación de tipos de TypeScript y componentes Vue. |

### Arquitectura y almacenamiento

La aplicación está configurada con `ssr: false`: la interfaz se renderiza en el navegador. El estado compartido se gestiona con `useState` de Nuxt y se sincroniza con localStorage mediante reactividad Vue.

Los datos se guardan bajo la clave `dental-local-v1`. Pertenecen al navegador y al origen utilizado; abrir otro perfil, navegador, host o puerto puede mostrar un conjunto de datos diferente. Borrar el almacenamiento del sitio elimina los registros locales.

Actualmente no existen una API de negocio propia, una base de datos de servidor, autenticación ni conexión con el sistema de producción. La aplicación es un prototipo local; facturación y los módulos sin capturas siguen pendientes.

### Arquitectura prevista: Nitro y Supabase

El proyecto utilizará esta separación de responsabilidades:

```text
Interfaz Vue 3 + Nuxt 4
        |
        | solicitudes /api
        v
Servidor Nitro
        |
        | acceso a datos autorizado
        v
Supabase (PostgreSQL)
```

- **Interfaz:** captura y consulta de pacientes, citas y registros odontológicos mediante componentes Vue.
- **Nitro:** implementación de endpoints en `server/api/`, validación de las solicitudes y comprobación de la identidad y los permisos antes de acceder a los registros.
- **Supabase (PostgreSQL):** almacenamiento centralizado de pacientes, citas, consultorios, hallazgos y otros registros, con relaciones y restricciones de integridad.
- **Configuración:** credenciales mediante variables de entorno. Las claves privilegiadas permanecerán en el servidor y fuera del repositorio y del código del navegador.

La integración deberá incluir autenticación y autorización, políticas de acceso a los datos y migraciones SQL versionadas. Los registros de localStorage no se importarán automáticamente: su eventual migración requerirá validar los datos y evitar duplicados.

**Estado actual:** Nitro ya forma parte del servidor de Nuxt. Los endpoints `/api`, la conexión a Supabase y el esquema PostgreSQL todavía no están implementados. Hasta completar esa integración, el prototipo mantiene su persistencia en localStorage.

### Dependencias y versiones

Las familias principales son Nuxt 4, Vue 3, Vue Router 4 y TypeScript 5. Los rangos de versiones están definidos en `package.json` y las versiones exactas resueltas se registran en `package-lock.json`. Para instalar las versiones del archivo de bloqueo en un entorno nuevo, utiliza `npm ci`.

### Comandos de trabajo

| Comando | Función |
| --- | --- |
| `npm run dev` | Inicia Nuxt en modo desarrollo en `http://localhost:4173`, con actualización automática de los cambios guardados. |
| `npm start` | Ejecuta el mismo modo desarrollo configurado para este proyecto. |
| `npm run typecheck` | Comprueba los tipos de la aplicación. |
| `npm run build` | Genera la versión compilada en `.output`. |
| `npm run preview` | Sirve la versión compilada en el puerto 4173; requiere ejecutar antes `npm run build`. |

El servidor de desarrollo y la vista previa usan el mismo puerto: ejecuta uno a la vez. Para ver las ediciones al guardar, usa el modo desarrollo y modifica los archivos de `D:\CODEX\codex-dental`. La vista previa compilada necesita una nueva compilación para reflejar los cambios.

## Estructura

- app/app.vue: entrada de páginas Nuxt.
- app/components/DentalWorkspace.vue: interfaz compartida, navegación y formularios Vue.
- app/pages/[[page]].vue: páginas principales.
- app/pages/patients/new.vue: registro de pacientes en `/patients/new`.
- app/pages/commercial/[section].vue: rutas de las secciones comerciales.
- app/utils/navigation.ts: páginas disponibles y sus rutas.
- app/middleware/legacy-pages.global.ts: redirección de enlaces antiguos con `?page=`.
- app/components/DentalChart.vue: piezas, superficies y registro de hallazgos.
- app/components/DentalArch.vue: arcadas SVG interactivas con volumen simulado.
- app/composables/useDental.ts: tipos, estado compartido y persistencia local.
- app/assets/css/main.css: estilos basados en las capturas.

Conserva los datos anteriores de localStorage bajo la clave dental-local-v1 si se abre en el mismo navegador y origen http://localhost:4173. No conecta con producción. Es un prototipo sin autenticación ni base de datos de servidor; no usar todavía para historias clínicas reales. Facturación y módulos sin capturas quedan pendientes. La vista 3D es una ilustración, no un modelo tridimensional.

El registro de pacientes se abre como página en `/patients/new`, desde Inicio o Pacientes. Incluye datos personales y de contacto, estado de alergias y pagador; al registrar o cancelar vuelve al listado. Los campos adicionales se guardan en el mismo almacenamiento local, conservando la compatibilidad con pacientes anteriores.

## Interfaz theme-mininal

La aplicación adapta el diseño de `theme-mininal` mediante `app/assets/css/theme-mininal.css`: menú lateral plegable, navegación móvil, cabecera de usuario, tarjetas del dashboard, tablas, formularios, agenda y odontograma. Conserva la identidad ClinikOS, las rutas y los datos locales. El dashboard utiliza las citas y los pacientes registrados, sin importar los datos ficticios del tema. Los iconos Boxicons y el avatar se sirven desde `public/theme-mininal/`, sin cargar scripts de la maqueta ni depender de recursos externos.

## Comercial y CRM

Incluye un menú desplegable y páginas iniciales para Mi día comercial (`/commercial/my-day`), Consola de ventas (`/commercial/sales`), Clientes (`/commercial/clients`), Leads (`/commercial/leads`), Oportunidades (`/commercial/opportunities`), Embudos y etapas (`/commercial/pipelines`), Cotizaciones (`/commercial/quotes`), Contratos (`/commercial/contracts`) y Marketing (`/commercial/marketing`). `/commercial` redirige a Mi día comercial. Las páginas ofrecen descripción y navegación entre áreas. Leads incluye listado y registro local; Oportunidades incluye tablero, lista, creación y edición local. Los procesos de negocio de las demás áreas aún no están implementados.

### Leads

`/commercial/leads` incluye búsqueda general, filtros por columna y rango de registro, tabla horizontal, estado vacío y paginación de 10, 25 o 50 registros. `/commercial/leads/new` permite registrar un lead y volver al listado. Los datos se guardan en `dental-leads-v1` del navegador, independientes de las historias clínicas. Se validan el nombre, el formato de correo y los documentos duplicados. Score comienza en cero y su calificación automática no está implementada. La columna Oportunidades cuenta los negocios vinculados al lead.

### Oportunidades

`/commercial/opportunities` ofrece tablero por etapas y lista, filtros por responsable, fecha y período, orden de creación e indicadores de abiertas, valor en juego, ganadas y perdidas. Las seis etapas visibles siguen la referencia; Cerrado Perdido se activa desde Configurar tablero. Cada tarjeta admite cambio de etapa por selector y arrastre. `/commercial/opportunities/new` crea una oportunidad; `?stage=ID` preselecciona la etapa y `?edit=ID` edita un registro existente. Puede vincularse a un lead y se actualiza su contador en Leads. Los importes se guardan en céntimos y los datos en `dental-opportunities-v1` del navegador. Los embudos y sus etapas se configuran en `/commercial/pipelines`. No hay conexión de servidor todavía.

### Embudos y etapas

`/commercial/pipelines` crea y configura embudos con nombres, colores, etapas activas, clasificación abierta/ganada/perdida y una etapa inicial. Las etapas se reordenan por arrastre o botones. Los cambios se aplican al pulsar Guardar cambios y se conservan en `dental-pipelines-v1`. El tablero permite seleccionar un embudo y utiliza su orden, clasificación y responsable por defecto. Las oportunidades anteriores pertenecen al embudo Ventas (`sales`) sin migración destructiva. No se pueden eliminar etapas con oportunidades ni el último embudo activo; los embudos con historial se pueden desactivar. El primer contacto destaca oportunidades vencidas en la etapa inicial; el plazo de escalamiento solo se conserva como configuración y no envía avisos automáticos.

## Datos maestros · Productos y servicios

`/master-data/products-services` muestra el catálogo con filtros por nombre, SKU, tipo y estado, columnas de unidad, precio, impuesto y moneda, paginación y acciones para editar o activar/desactivar. `/master-data/products-services/new` registra un producto o servicio y `?edit=ID` edita uno existente. El catálogo empieza vacío y se guarda en `dental-products-services-v1` del navegador. Los SKU son únicos sin distinguir mayúsculas; los importes se guardan en céntimos y el impuesto en centésimas de punto porcentual. El catálogo todavía no se conecta a cotizaciones, facturación ni inventario.
