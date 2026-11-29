<script setup lang="ts">
import CommercialModule from '~/components/CommercialModule.vue'
import LeadsModule from '~/components/LeadsModule.vue'
import OpportunitiesModule from '~/components/OpportunitiesModule.vue'
import PipelinesModule from '~/components/PipelinesModule.vue'
import ProductsServicesModule from '~/components/ProductsServicesModule.vue'
import { fullName, dateLabel, localDate } from '~/composables/useDental'
import type { Patient, Appointment, Finding } from '~/composables/useDental'
import { pagePath } from '~/utils/navigation'
import { commercialSections, commercialPath } from '~/utils/commercial'
const { db, today, storageError } = useDental()
const route = useRoute(), router = useRouter()
const page = computed(() => route.path.startsWith('/master-data/') ? 'master-data' : route.path === '/patients/new' ? 'patient-new' : route.path.startsWith('/commercial/') ? 'commercial' : String(route.params.page || 'home'))
const commercialSection = computed(() => commercialSections.find(section => commercialPath(section.id) === route.path || route.path.startsWith(commercialPath(section.id) + '/')) || commercialSections[0])
const masterDataMenu = useState('dental-master-data-menu', () => false)
watch(() => route.path, path => { if (path.startsWith('/master-data/')) masterDataMenu.value = true }, { immediate: true })
const commercialMenu = useState('dental-commercial-menu', () => false)
watch(() => route.path, path => { if (path === '/commercial' || path.startsWith('/commercial/')) commercialMenu.value = true }, { immediate: true })
const navigate = (value: string) => router.push(pagePath(value))
const activePatient = computed(() => db.value.patients.find(p => p.id === String(route.query.patient || 'demo')) || db.value.patients[0])
const patientFindings = computed(() => db.value.findings.filter(f => f.patient === activePatient.value?.id))
const mobileMenu = ref(false), patientsMenu = ref(true), agendaMenu = ref(true), isMobile = ref(false)
function updateViewport() { isMobile.value = window.innerWidth < 992; if (!isMobile.value) mobileMenu.value = false }
onMounted(() => { updateViewport(); window.addEventListener('resize', updateViewport) })
onBeforeUnmount(() => window.removeEventListener('resize', updateViewport))
function toggleMenu() { if (isMobile.value) mobileMenu.value = !mobileMenu.value; else collapsed.value = !collapsed.value }
watch(() => route.fullPath, () => { mobileMenu.value = false })
const collapsed = useState('dental-sidebar-collapsed', () => false), dark = useState('dental-dark-mode', () => false), dashboard = ref('Clínica'), date = ref(today), period = ref('Día'), group = ref('Por profesional')
const toast = ref(''), error = ref(''), modalKind = ref(''), infoTitle = ref(''), infoText = ref(''), dialog = ref<HTMLDialogElement>()
let toastTimer: ReturnType<typeof setTimeout>
onBeforeUnmount(() => clearTimeout(toastTimer))
function notify(text: string) { toast.value = text; clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.value = '', 3500) }
watch(storageError, value => { if (value) notify(value) })
const emptyPatientForm = () => ({ id: '', name: '', surname: '', document: '', birth: '', phone: '', documentType: 'dni', sex: '', status: 'Activo', allergyStatus: 'Por verificar', email: '', address: '', payer: 'self', payerName: '', payerDocument: '' })
const patientForm = reactive(emptyPatientForm())
watch(page, value => { if (value === 'patient-new') { Object.assign(patientForm, emptyPatientForm()); error.value = '' } })
const appointmentForm = reactive({ id: '', patient: '', date: today, time: '10:00', reason: 'Consulta' })
const roomName = ref('')
async function openModal(kind: string) { error.value = ''; modalKind.value = kind; await nextTick(); dialog.value?.showModal() }
function closeModal() { dialog.value?.close(); modalKind.value = '' }
function editPatient(p?: Patient) { if (!p) return router.push('/patients/new'); Object.assign(patientForm, emptyPatientForm(), p); openModal('patient') }
function editAppointment(a?: Appointment) { if (!db.value.patients.length) return notify('Primero registra un paciente'); Object.assign(appointmentForm, { id: '', patient: db.value.patients[0]!.id, date: date.value, time: '10:00', reason: 'Consulta' }, a || {}); openModal('appointment') }
function savePatient() {
  if (db.value.patients.some(p => (p.documentType || 'dni') === patientForm.documentType && p.document === patientForm.document.trim() && p.id !== patientForm.id)) { error.value = 'Ya existe un paciente con ese documento'; return }
  const data = { ...patientForm, name: patientForm.name.trim(), surname: patientForm.surname.trim(), document: patientForm.document.trim() }
  if (!data.name || !data.surname || !data.document) { error.value = 'Completa nombres, apellidos y documento'; return }
  if (data.birth && data.birth > today) { error.value = 'La fecha de nacimiento no puede ser futura'; return }
  if (data.payer === 'other' && !data.payerName.trim()) { error.value = 'Indica quién paga la atención'; return }
  data.email = data.email.trim(); data.address = data.address.trim(); data.payerName = data.payer === 'other' ? data.payerName.trim() : ''; data.payerDocument = data.payer === 'other' ? data.payerDocument.trim() : ''
  const existing = db.value.patients.find(p => p.id === data.id)
  if (existing) Object.assign(existing, data)
  else db.value.patients.push({ ...data, id: crypto.randomUUID(), hc: `HC-${new Date().getFullYear()}-${String(db.value.patients.length + 1).padStart(4, '0')}` })
  closeModal(); navigate('patients'); notify('Paciente guardado')
}
function saveAppointment() {
  const data = { ...appointmentForm }, minutes = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3))
  if (db.value.appointments.some(a => a.id !== data.id && a.date === data.date && Math.abs(minutes(a.time) - minutes(data.time)) < 60)) { error.value = 'Ya hay una cita de una hora que se superpone con este horario'; return }
  const existing = db.value.appointments.find(a => a.id === data.id)
  if (existing) Object.assign(existing, data); else db.value.appointments.push({ ...data, id: crypto.randomUUID(), professional: 'PROFESIONAL DEMO' })
  date.value = data.date; closeModal(); navigate('agenda'); notify('Cita guardada')
}
function addRoom() { if (!roomName.value.trim()) return; db.value.rooms.push(roomName.value.trim()); roomName.value = ''; closeModal(); notify('Consultorio guardado') }
function recordFinding(f: Omit<Finding, 'id' | 'date' | 'patient'>) { if (!activePatient.value) return; db.value.findings.push({ ...f, id: crypto.randomUUID(), date: new Date().toLocaleString('es-PE'), patient: activePatient.value.id }); notify('Registro guardado en este navegador') }
function info(title: string, text: string) { infoTitle.value = title; infoText.value = text; openModal('info') }
function shiftDate(offset: number) { const d = new Date(date.value + 'T12:00:00'); d.setDate(d.getDate() + offset); date.value = localDate(d) }
function printChart() { window.print() }
async function fullscreen() { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen() } catch { notify('Pantalla completa no disponible') } }
const filters = reactive({ name: '', hc: '', document: '', phone: '', status: '' })
const filteredPatients = computed(() => db.value.patients.filter(p => Object.entries(filters).every(([key, value]) => String(key === 'name' ? fullName(p) : key === 'status' ? p.status || 'Activo' : p[key as keyof Patient]).toLowerCase().includes(value.toLowerCase()))))
const dayAppointments = computed(() => db.value.appointments.filter(a => a.date === date.value))
const weekDays = computed(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(date.value + 'T12:00:00'); d.setDate(d.getDate() + i); return localDate(d) }))
const navItems = [{ icon:'⌂',label:'Inicio',page:'home' },{ icon:'♡',label:'Clínica',page:'patients' },{ icon:'▥',label:'Comercial y CRM',page:'commercial' },{ icon:'▣',label:'Finanzas',page:'finance' },{ icon:'▤',label:'Recursos humanos',page:'hr' },{ icon:'⚙',label:'Administración',page:'admin' }]
const clinicalItems = [{icon:'♡',label:'Pacientes',page:'patients'},{icon:'▦',label:'Agenda',page:'agenda'},{icon:'⚠',label:'Resultados críticos',page:'critical'},{icon:'▤',label:'Pendientes de codificar',page:'coding'},{icon:'▥',label:'Reportes clínicos',page:'reports'}]
const metrics = ['Pacientes en atención','Ingresos de hoy','Altas de hoy','Citas de hoy','Visitas de hoy','Visitas finalizadas','Visitas no atendidas','Visitas sin asignar','Resultados críticos sin acuse','Alertas pendientes','Administraciones no realizadas hoy']
const moduleTitle = computed(() => [...navItems,...clinicalItems,{page:'dispatch',label:'Despacho de visitas'}].find(n => n.page === page.value)?.label || 'Clínica')
const treatmentCount = computed(() => patientFindings.value.filter(f => f.mode === 'Tratamiento').length)
const todayAppointments = computed(() => db.value.appointments.filter(a => a.date === today))
const scheduledPatients = computed(() => new Set(todayAppointments.value.map(a => a.patient)).size)
const upcomingBirthdays = computed(() => db.value.patients.filter(p => p.birth && p.birth.slice(5, 7) === today.slice(5, 7) && p.birth.slice(8) >= today.slice(8)).sort((a, b) => a.birth.slice(8).localeCompare(b.birth.slice(8))).slice(0, 4))
const pageTitle = computed(() => page.value === 'master-data' ? 'Productos y servicios' : page.value === 'commercial' ? commercialSection.value.label : page.value === 'home' ? 'Dashboard' : page.value === 'patients' ? 'Pacientes' : page.value === 'agenda' ? 'Agenda' : page.value === 'patient-new' ? 'Nuevo paciente' : page.value === 'dental' ? 'Odontología' : moduleTitle.value)
const menuIcons: Record<string, string> = { commercial: 'briefcase', finance: 'wallet', hr: 'group', admin: 'cog', critical: 'error-circle', coding: 'file', reports: 'bar-chart-alt-2' }
const initials = (p?: Patient) => p ? `${p.name.charAt(0)}${p.surname.charAt(0)}`.toUpperCase() : '—'
const hours = Array.from({ length: 13 }, (_, i) => String(i + 7).padStart(2, '0') + ':00')
</script>
<template>
  <div class="shell" :class="{ collapsed, dark, 'mobile-menu-open': mobileMenu }">
    <button v-if="mobileMenu" class="sidebar-overlay" aria-label="Cerrar menú lateral" @click="mobileMenu = false" />
    <aside id="sidebar" aria-label="Navegación principal" :inert="isMobile && !mobileMenu">
      <NuxtLink to="/" class="brand" aria-label="ClinikOS · Inicio"><span class="brand-mark">C<span>+</span></span><span class="brand-name">Clinik<span>OS</span></span></NuxtLink>
      <nav>
        <p class="menu-label">Menú</p>
        <NuxtLink to="/" class="nav-link" :class="{ selected: page === 'home' }" title="Inicio"><i class="bx bx-home-circle" aria-hidden="true"/><span>Dashboard</span></NuxtLink>
        <button class="nav-link nav-group" :class="{ selected: ['patients', 'patient-new', 'dental'].includes(page) }" :aria-expanded="patientsMenu" aria-controls="patients-menu" title="Pacientes" @click="patientsMenu = !patientsMenu"><i class="bx bx-user" aria-hidden="true"/><span>Pacientes</span><i class="bx bx-chevron-down nav-chevron" :class="{ open: patientsMenu }" aria-hidden="true"/></button>
        <div v-show="patientsMenu" id="patients-menu" class="nav-submenu">
          <NuxtLink to="/patients" :class="{ selected: ['patients', 'dental'].includes(page) }" title="Listado de pacientes"><i class="bx bx-list-ul" aria-hidden="true"/><span>Listado de pacientes</span></NuxtLink>
          <NuxtLink to="/patients/new" :class="{ selected: page === 'patient-new' }" title="Nuevo paciente"><i class="bx bx-user-plus" aria-hidden="true"/><span>Nuevo paciente</span></NuxtLink>
        </div>
        <button class="nav-link nav-group" :class="{ selected: page === 'agenda' }" :aria-expanded="agendaMenu" aria-controls="agenda-menu" title="Agenda" @click="agendaMenu = !agendaMenu"><i class="bx bx-calendar" aria-hidden="true"/><span>Agenda</span><i class="bx bx-chevron-down nav-chevron" :class="{ open: agendaMenu }" aria-hidden="true"/></button>
        <div v-show="agendaMenu" id="agenda-menu" class="nav-submenu">
          <NuxtLink to="/agenda" :class="{ selected: page === 'agenda' }" title="Calendario"><i class="bx bx-calendar" aria-hidden="true"/><span>Calendario</span></NuxtLink>
          <button title="Nueva cita" @click="mobileMenu = false; editAppointment()"><i class="bx bx-calendar-plus" aria-hidden="true"/><span>Nueva cita</span></button>
        </div>
        <p class="menu-label">Clínica</p>
        <NuxtLink v-for="item in clinicalItems.slice(2)" :key="item.page" :to="pagePath(item.page)" class="nav-link" :class="{ selected: page === item.page }" :title="item.label"><i class="bx" :class="`bx-${menuIcons[item.page]}`" aria-hidden="true"/><span>{{ item.label }}</span></NuxtLink>
        <p class="menu-label">Gestión</p>
        <button class="nav-link nav-group" :class="{ selected: page === 'commercial' }" :aria-expanded="commercialMenu" aria-controls="commercial-menu" title="Comercial y CRM" @click="commercialMenu = !commercialMenu"><i class="bx bx-bar-chart-alt-2" aria-hidden="true"/><span>Comercial y CRM</span><i class="bx bx-chevron-down nav-chevron" :class="{ open: commercialMenu }" aria-hidden="true"/></button>
        <div v-show="commercialMenu" id="commercial-menu" class="nav-submenu commercial-submenu">
          <NuxtLink v-for="section in commercialSections" :key="section.id" :to="commercialPath(section.id)" :class="{ selected: page === 'commercial' && commercialSection.id === section.id }" :aria-current="page === 'commercial' && commercialSection.id === section.id ? 'page' : undefined" :title="section.label"><i class="bx" :class="`bx-${section.icon}`" aria-hidden="true"/><span>{{ section.label }}</span><i v-if="section.id === 'marketing'" class="bx bx-chevron-right marketing-chevron" aria-hidden="true"/></NuxtLink>
        </div>
        <NuxtLink v-for="item in navItems.slice(3)" :key="item.page" :to="pagePath(item.page)" class="nav-link" :class="{ selected: page === item.page }" :title="item.label"><i class="bx" :class="`bx-${menuIcons[item.page]}`" aria-hidden="true"/><span>{{ item.label }}</span></NuxtLink>
        <button class="nav-link nav-group" :class="{ selected: page === 'master-data' }" :aria-expanded="masterDataMenu" aria-controls="master-data-menu" title="Datos maestros" @click="masterDataMenu = !masterDataMenu"><i class="bx bx-data" aria-hidden="true"/><span>Datos maestros</span><i class="bx bx-chevron-down nav-chevron" :class="{ open: masterDataMenu }" aria-hidden="true"/></button>
        <div v-show="masterDataMenu" id="master-data-menu" class="nav-submenu"><NuxtLink to="/master-data/products-services" :class="{ selected: page === 'master-data' }" :aria-current="page === 'master-data' ? 'page' : undefined" title="Productos y servicios"><i class="bx bx-wrench" aria-hidden="true"/><span>Productos y servicios</span></NuxtLink></div>
      </nav>
    </aside>
    <main>
      <div class="toolbar">
        <button aria-label="Alternar menú" :aria-expanded="isMobile ? mobileMenu : !collapsed" aria-controls="sidebar" @click="toggleMenu"><i class="bx bx-menu" aria-hidden="true"/></button>
        <span class="toolbar-spacer"/>
        <button aria-label="Cambiar tema" @click="dark = !dark"><i class="bx" :class="dark ? 'bx-sun' : 'bx-moon'" aria-hidden="true"/></button>
        <button class="fullscreen-toggle" aria-label="Pantalla completa" @click="fullscreen"><i class="bx bx-fullscreen" aria-hidden="true"/></button>
        <details class="user-menu" @keydown.esc="($event.currentTarget as HTMLDetailsElement).open = false">
          <summary aria-label="Menú de usuario"><img src="/theme-mininal/images/usuario.png" alt="" width="36" height="36"><span>Profesional demo</span><i class="bx bx-chevron-down" aria-hidden="true"/></summary>
          <div class="user-menu-panel"><strong>PROFESIONAL DEMO a</strong><small>Cuenta de demostración</small><button @click="info('Perfil', 'Cuenta de demostración. Los datos se guardan en este navegador.'); ($event.currentTarget as HTMLElement).closest('details')?.removeAttribute('open')"><i class="bx bx-user" aria-hidden="true"/> Ver perfil</button></div>
        </details>
      </div>
      <div class="page-breadcrumb"><span>{{ pageTitle }}</span><span>ClinikOS <i class="bx bx-chevron-right" aria-hidden="true"/> {{ pageTitle }}</span></div>
      <template v-if="page === 'home'">
        <div class="home-dashboard">
          <header class="home-welcome"><h1>Buenos días Codex <span aria-hidden="true">👋</span></h1><p>{{ dateLabel(today) }}</p></header>
          <div class="summary-grid">
            <button class="summary-card" @click="navigate('agenda')"><span class="summary-icon mint"><i class="bx bx-calendar" aria-hidden="true"/></span><span><strong>{{ todayAppointments.length }}</strong><small>Citas del día</small></span></button>
            <button class="summary-card" @click="navigate('agenda')"><span class="summary-icon peach"><i class="bx bx-time-five" aria-hidden="true"/></span><span><strong>{{ todayAppointments.length }} h</strong><small>Tiempo programado</small></span></button>
            <button class="summary-card" @click="navigate('patients')"><span class="summary-icon coral"><i class="bx bx-group" aria-hidden="true"/></span><span><strong>{{ scheduledPatients }}</strong><small>Pacientes agendados</small></span></button>
          </div>
          <div class="dashboard-grid">
            <section class="panel daily-agenda">
              <div class="panel-top"><div><h2><i class="bx bx-calendar accent-icon" aria-hidden="true"/> {{ date === today ? 'Agenda de hoy' : 'Agenda del día' }}</h2><p class="muted">{{ dateLabel(date) }} · {{ dayAppointments.length }} cita(s)</p></div><div class="actions"><div class="day-navigation"><button aria-label="Día anterior" @click="shiftDate(-1)"><i class="bx bx-chevron-left" aria-hidden="true"/></button><button @click="date = today">Hoy</button><button aria-label="Día siguiente" @click="shiftDate(1)"><i class="bx bx-chevron-right" aria-hidden="true"/></button></div><button class="mint-button" @click="editAppointment()"><i class="bx bx-plus" aria-hidden="true"/> Nueva cita</button></div></div>
              <div v-if="dayAppointments.length" class="today-list">
                <article v-for="a in [...dayAppointments].sort((a, b) => a.time.localeCompare(b.time))" :key="a.id" class="today-item">
                  <span class="patient-avatar">{{ initials(db.patients.find(p => p.id === a.patient)) }}</span>
                  <div class="today-patient"><NuxtLink :to="{ path: '/dental', query: { patient: a.patient } }">{{ fullName(db.patients.find(p => p.id === a.patient)) }}</NuxtLink><small><i class="bx bx-time-five" aria-hidden="true"/> {{ a.time }} · 1 hora</small></div>
                  <span class="reason-tag">{{ a.reason }}</span><button class="icon-button" :aria-label="`Editar cita de ${fullName(db.patients.find(p => p.id === a.patient))}`" @click="editAppointment(a)"><i class="bx bx-chevron-right" aria-hidden="true"/></button>
                </article>
              </div>
              <div v-else class="dashboard-empty"><i class="bx bx-calendar" aria-hidden="true"/><h3>Sin citas para este día</h3><p>Organiza la atención de tus pacientes desde aquí.</p><button @click="editAppointment()">Agendar una cita</button></div>
              <NuxtLink to="/agenda" class="panel-footer-link">Ver agenda completa <i class="bx bx-right-arrow-alt" aria-hidden="true"/></NuxtLink>
            </section>
            <div class="dashboard-side">
              <section class="panel"><h2>Acciones rápidas</h2><div class="quick-grid"><NuxtLink to="/patients/new" class="quick-action mint"><i class="bx bx-user-plus" aria-hidden="true"/>Nuevo paciente</NuxtLink><button class="quick-action peach" @click="editAppointment()"><i class="bx bx-calendar-plus" aria-hidden="true"/>Nueva cita</button><NuxtLink to="/agenda" class="quick-action lavender"><i class="bx bx-calendar" aria-hidden="true"/>Agenda</NuxtLink><NuxtLink to="/patients" class="quick-action blue"><i class="bx bx-group" aria-hidden="true"/>Pacientes</NuxtLink></div></section>
              <section class="panel birthday-panel"><div class="panel-top"><h2><i class="bx bx-gift accent-icon" aria-hidden="true"/> Cumpleaños del mes</h2><span class="count-pill">{{ upcomingBirthdays.length }}</span></div><div v-for="p in upcomingBirthdays" :key="p.id" class="birthday-item"><i class="bx bx-gift" aria-hidden="true"/><div><strong>{{ fullName(p) }}</strong><small>{{ p.birth.slice(8) }}/{{ p.birth.slice(5, 7) }}</small></div></div><p v-if="!upcomingBirthdays.length" class="muted">No hay próximos cumpleaños registrados este mes.</p></section>
            </div>
          </div>
          <details class="dashboard-indicators"><summary>Indicadores y actividad de la clínica <i class="bx bx-chevron-down" aria-hidden="true"/></summary>
        <section class="content"><div class="tabs"><button v-for="tab in ['Clínica','Finanzas','Comercial']" :key="tab" :class="{ current: dashboard === tab }" @click="dashboard = tab">{{ tab }}</button></div><div class="section-heading"><div><h2>Actividad {{ dashboard === 'Clínica' ? 'clínica' : dashboard.toLowerCase() }} de hoy</h2><p class="muted">Indicadores según tus permisos y alcance en la compañía activa.</p></div><button @click="notify('Datos locales actualizados')">⟳ Actualizar</button></div><div class="meta"><span>Compañía activa</span><span>Jornada del {{ today }}</span><span>Datos de ejemplo · almacenamiento local</span></div><div class="cards"><button v-for="(label, i) in dashboard === 'Clínica' ? metrics : ['Ingresos registrados','Egresos registrados','Saldo disponible']" :key="label" class="card" @click="navigate(dashboard === 'Clínica' ? i === 3 ? 'agenda' : 'patients' : 'finance')"><span class="card-icon">{{ ['♿','⇥','⇤','▣','♧','☑','⊠','♙','⚠','♧','✚'][i] }}</span><span class="card-label">{{ label }}</span><strong>{{ dashboard === 'Clínica' && i === 3 ? db.appointments.filter(a => a.date === today).length : 0 }}</strong><small>{{ i === 0 ? 'Episodios abiertos' : i === 8 || i === 9 ? 'Pendientes acumulados hasta hoy' : 'Jornada de hoy' }}</small></button></div><div class="actions footer-actions"><button @click="navigate('agenda')">Agenda</button><button @click="navigate('dispatch')">Despacho de visitas</button><button @click="navigate('reports')">Reportes operativos</button></div></section>
          </details>
        </div>
      </template>
      <template v-else-if="page === 'patient-new'">
        <header class="page-head patient-form-header">
          <button class="patient-back" aria-label="Volver a pacientes" @click="navigate('patients')">←</button>
          <div><h1>Nuevo paciente</h1><p class="muted">La ficha clínica es independiente de la ficha comercial de facturación.</p></div>
        </header>
        <section class="content patient-form-content">
          <form class="panel patient-registration" @submit.prevent="savePatient"><h2 class="form-section-title">Datos del paciente</h2>
            <div class="patient-fields">
              <label>Tipo de documento*<select v-model="patientForm.documentType" required><option value="dni">Documento Nacional de Identidad</option><option value="ce">Carné de extranjería</option><option value="passport">Pasaporte</option><option value="other">Otro documento</option></select></label>
              <label>Número de documento*<input v-model="patientForm.document" required maxlength="20" autocomplete="off"></label>
              <label>Apellidos*<input v-model="patientForm.surname" required autocomplete="family-name"></label>
              <label>Nombres*<input v-model="patientForm.name" required autocomplete="given-name"></label>
              <label>Fecha de nacimiento<input v-model="patientForm.birth" type="date" :max="today" autocomplete="bday" aria-describedby="birth-help"><small id="birth-help">De ella sale la edad que se usa al prescribir. Si no se conoce, déjala vacía: no la calcules a partir de la edad.</small></label>
              <label>Sexo<select v-model="patientForm.sex" aria-describedby="sex-help"><option value="">No registrado</option><option>Femenino</option><option>Masculino</option><option>Otro</option></select><small id="sex-help">Opcional. Sale en el informe de alta y en la epicrisis.</small></label>
              <label>Estado*<select v-model="patientForm.status" required><option>Activo</option><option>Inactivo</option></select></label>
              <label>Estado de alergias*<select v-model="patientForm.allergyStatus" required aria-describedby="allergy-help"><option>Por verificar</option><option>Sin alergias conocidas</option><option>Con alergias conocidas</option></select><small id="allergy-help">Verificación, no el listado: las alergias concretas se registran en «Alergias».</small></label>
              <label>Teléfono<input v-model="patientForm.phone" type="tel" autocomplete="tel"></label>
              <label>Correo<input v-model="patientForm.email" type="email" autocomplete="email"></label>
              <label class="patient-field-wide">Domicilio de atención<input v-model="patientForm.address" autocomplete="street-address"></label>
            </div>
            <fieldset class="patient-payer">
              <legend>¿Quién paga la atención?</legend>
              <p class="muted">A esa persona se le emiten las boletas o facturas. Se puede cambiar después desde la ficha.</p>
              <label><input v-model="patientForm.payer" type="radio" name="payer" value="self">El propio paciente</label>
              <label><input v-model="patientForm.payer" type="radio" name="payer" value="other">Otra persona (padre, madre, familiar, empresa...)</label>
              <label><input v-model="patientForm.payer" type="radio" name="payer" value="later">Lo defino después</label>
              <div v-if="patientForm.payer === 'other'" class="patient-fields payer-details">
                <label>Nombre o razón social*<input v-model="patientForm.payerName" required></label>
                <label>Documento del pagador<input v-model="patientForm.payerDocument" maxlength="20"></label>
              </div>
              <small v-if="patientForm.payer === 'self'">Los comprobantes saldrán a su nombre y con su documento. No hace falta registrarlo aparte como cliente.</small>
              <small v-else-if="patientForm.payer === 'later'">Puedes completar los datos del pagador después.</small>
            </fieldset>
            <p v-if="error" class="form-error" role="alert">{{ error }}</p>
            <div class="actions"><button type="button" @click="navigate('patients')">Cancelar</button><button class="primary" type="submit">Registrar</button></div>
          </form>
        </section>
      </template>
      <template v-else-if="page === 'patients'">
        <header class="page-head"><div><h1>Pacientes <span class="count-pill">{{ db.patients.length }}</span></h1><p class="muted">Personas atendidas por la clínica. El expediente clínico es independiente de la ficha comercial de facturación.</p></div><button class="primary" @click="editPatient()">✚ Nuevo paciente</button></header>
        <section class="content"><div style="text-align:right"><button aria-label="Actualizar pacientes" @click="notify('Datos locales actualizados')">⟳</button></div><div class="table-wrap"><table><thead><tr><th v-for="h in ['Paciente','N° HC','Documento','Nacimiento','Teléfono','Estado','A cargo','Acciones']" :key="h">{{ h.toUpperCase() }}</th></tr></thead><tbody><tr class="filters"><td><input v-model="filters.name" aria-label="Buscar por paciente" placeholder="Buscar por Paciente"></td><td><input v-model="filters.hc" aria-label="Buscar por historia clínica" placeholder="Buscar por N° HC"></td><td><input v-model="filters.document" aria-label="Buscar por documento" placeholder="Buscar por Documento"></td><td/><td><input v-model="filters.phone" aria-label="Buscar por teléfono" placeholder="Buscar por Teléfono"></td><td><input v-model="filters.status" aria-label="Buscar por estado" placeholder="Buscar por Estado"></td><td/><td/></tr><tr v-for="p in filteredPatients" :key="p.id"><td><NuxtLink :to="{ path: '/dental', query: { patient: p.id } }">{{ p.name }}, {{ p.surname }}</NuxtLink></td><td>{{ p.hc }}</td><td>{{ p.documentType || 'dni' }} {{ p.document }}</td><td>{{ p.birth }}</td><td>{{ p.phone }}</td><td><span class="badge" :class="{ inactive: p.status === 'Inactivo' }">● {{ p.status || 'Activo' }}</span></td><td>Sin enfermería asignada</td><td><button :aria-label="`Editar ${fullName(p)}`" @click="editPatient(p)">⋮</button></td></tr><tr v-if="!filteredPatients.length"><td colspan="8" class="empty">No se encontraron pacientes.</td></tr></tbody></table></div><div class="pagination">{{ filteredPatients.length }} paciente(s)</div></section>
      </template>
      <template v-else-if="page === 'agenda'">
        <header class="page-head"><div><h1>Agenda</h1><p class="muted">{{ dateLabel(date) }}<br>{{ dayAppointments.length }} cita(s) · {{ dayAppointments.length }} h ocupadas</p></div><div class="actions"><button @click="openModal('rooms')">▥ Consultorios</button><button class="primary" @click="editAppointment()">✚ Agendar</button></div></header>
        <div class="calendar-controls"><button aria-label="Día anterior" @click="shiftDate(-1)">‹</button><button @click="date = today">Hoy</button><button aria-label="Día siguiente" @click="shiftDate(1)">›</button><input v-model="date" type="date" required aria-label="Día de agenda"><div class="segments"><button v-for="v in ['Día','Semana']" :key="v" :class="{ active: period === v }" @click="period = v">{{ v }}</button></div><div class="segments"><button v-for="v in ['Por consultorio','Por profesional','Por especialidad']" :key="v" :class="{ active: group === v }" @click="group = v">{{ v }}</button></div></div>
        <section class="content" style="padding:26px 24px"><div class="notice"><span>{{ db.rooms.length ? `Consultorios: ${db.rooms.join(', ')}` : 'Configura los consultorios de la clínica para ver el día con una columna por consultorio.' }}</span><button @click="openModal('rooms')">Configurar consultorios</button></div><div v-if="period === 'Semana'" class="panel"><div v-for="day in weekDays" :key="day" class="record"><h2>{{ dateLabel(day) }}</h2><p v-for="a in db.appointments.filter(a => a.date === day)" :key="a.id">{{ a.time }} · {{ fullName(db.patients.find(p => p.id === a.patient)) }} · {{ a.reason }}</p><small v-if="!db.appointments.some(a => a.date === day)">Sin citas programadas</small></div></div><div v-else class="calendar"><div class="cal-heading">{{ group === 'Por profesional' ? 'PROFESIONAL DEMO' : group === 'Por especialidad' ? 'Odontología' : db.rooms[0] || 'Consultorio sin asignar' }}<br><small>Odontología</small></div><div v-for="hour in hours" :key="hour" class="hour"><time>{{ hour }}</time><button v-for="a in dayAppointments.filter(a => a.time.slice(0,2) === hour.slice(0,2))" :key="a.id" class="appointment" @click="editAppointment(a)">{{ a.time }} {{ fullName(db.patients.find(p => p.id === a.patient)) }}<br>{{ a.reason }}</button></div></div></section>
      </template>
      <template v-else-if="page === 'dental' && activePatient">
        <header class="page-head"><div><h1>{{ fullName(activePatient) }}</h1><p class="muted">Odontología · HC {{ activePatient.hc }} · dni {{ activePatient.document }}</p></div><div class="actions"><button class="primary" @click="notify('Consulta local iniciada')">▶ Iniciar consulta</button><button @click="info('Plan de tratamiento', treatmentCount ? patientFindings.filter(f => f.mode === 'Tratamiento').map(f => `Pieza ${f.tooth}: ${f.condition}`).join('\n') : 'Registra tratamientos para preparar el plan. Tarifas aún no configuradas.')">▤ Cotizar plan ({{ treatmentCount }})</button><button @click="printChart">▣ Imprimir odontograma</button></div></header><div class="patient-tabs"><div class="tabs"><button @click="editPatient(activePatient)">Ficha</button><button @click="info('Historia clínica', `${patientFindings.length} registro(s) odontológicos locales.`)">Historia clínica</button><button @click="info('Cuenta', 'Sin movimientos en esta versión local.')">Cuenta</button><button class="current">Odontología</button></div></div><section class="content"><DentalChart :key="activePatient.id" :patient="activePatient" :findings="patientFindings" @record="recordFinding" @notify="notify"/></section>
      </template>
      <template v-else-if="page === 'master-data'">
        <ProductsServicesModule :creating="route.path === '/master-data/products-services/new'" />
      </template>
      <template v-else-if="page === 'commercial'">
        <LeadsModule v-if="commercialSection.id === 'leads'" :creating="route.path === '/commercial/leads/new'" :today="today" />
        <OpportunitiesModule v-else-if="commercialSection.id === 'opportunities'" :creating="route.path === '/commercial/opportunities/new'" :today="today" />
        <PipelinesModule v-else-if="commercialSection.id === 'pipelines'" />
        <CommercialModule v-else :section="commercialSection" :today="today" />
      </template>
      <template v-else><header class="page-head"><div><h1>{{ moduleTitle }}</h1><p class="muted">Módulo pendiente de definir con capturas y reglas de funcionamiento.</p></div></header><section class="content"><div class="panel"><h2>Primera versión local</h2><p>Están disponibles Inicio, Pacientes, Agenda y Odontología.</p><div class="actions footer-actions"><button @click="navigate('patients')">Pacientes</button><button @click="navigate('agenda')">Agenda</button></div></div></section></template>
      <footer class="app-footer"><span>{{ today.slice(0, 4) }} © ClinikOS</span><span>Panel administrativo</span></footer>
    </main>
    <dialog ref="dialog" @cancel="modalKind = ''">
      <form v-if="modalKind === 'patient'" @submit.prevent="savePatient"><h2>{{ patientForm.id ? 'Editar' : 'Nuevo' }} paciente</h2><label>Nombres<input v-model="patientForm.name" required></label><label>Apellidos<input v-model="patientForm.surname" required></label><label>Documento<input v-model="patientForm.document" required maxlength="20"></label><label>Fecha de nacimiento<input v-model="patientForm.birth" type="date"></label><label>Teléfono<input v-model="patientForm.phone" type="tel"></label><p v-if="error" class="form-error" role="alert">{{ error }}</p><div class="actions"><button type="button" @click="closeModal">Cancelar</button><button class="primary">Guardar paciente</button></div></form>
      <form v-else-if="modalKind === 'appointment'" @submit.prevent="saveAppointment"><h2>{{ appointmentForm.id ? 'Editar cita' : 'Agendar cita' }}</h2><label>Paciente<select v-model="appointmentForm.patient" required><option v-for="p in db.patients" :key="p.id" :value="p.id">{{ fullName(p) }}</option></select></label><label>Fecha<input v-model="appointmentForm.date" type="date" required></label><label>Hora<input v-model="appointmentForm.time" type="time" min="07:00" max="19:00" required></label><label>Motivo<input v-model="appointmentForm.reason" required></label><p v-if="error" class="form-error" role="alert">{{ error }}</p><div class="actions"><button type="button" @click="closeModal">Cancelar</button><button class="primary">Guardar cita</button></div></form>
      <form v-else-if="modalKind === 'rooms'" @submit.prevent="addRoom"><h2>Consultorios</h2><p>{{ db.rooms.join(', ') || 'No hay consultorios registrados.' }}</p><label>Nuevo consultorio<input v-model="roomName" required placeholder="Consultorio 1"></label><div class="actions"><button type="button" @click="closeModal">Cerrar</button><button class="primary">Agregar</button></div></form>
      <template v-else><h2>{{ infoTitle }}</h2><p class="empty" style="white-space:pre-line">{{ infoText }}</p><button @click="closeModal">Cerrar</button></template>
    </dialog>
    <div v-if="toast" id="toast" role="status" style="display:block">{{ toast }}</div>
  </div>
</template>

