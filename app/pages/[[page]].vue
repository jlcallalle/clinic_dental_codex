<script setup lang="ts">
import { fullName, dateLabel, localDate } from '~/composables/useDental'
import type { Patient, Appointment, Finding } from '~/composables/useDental'
import { isPageName, pagePath } from '~/utils/navigation'
definePageMeta({ alias: ['/patients/new'], validate: route => route.path === '/patients/new' || !route.params.page || isPageName(route.params.page) })
const { db, today, storageError } = useDental()
const route = useRoute(), router = useRouter()
const page = computed(() => route.path === '/patients/new' ? 'patient-new' : String(route.params.page || 'home'))
const navigate = (value: string) => router.push(pagePath(value))
const activePatient = computed(() => db.value.patients.find(p => p.id === String(route.query.patient || 'demo')) || db.value.patients[0])
const patientFindings = computed(() => db.value.findings.filter(f => f.patient === activePatient.value?.id))
const collapsed = ref(false), dark = ref(false), dashboard = ref('Clínica'), date = ref(today), period = ref('Día'), group = ref('Por profesional')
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
const hours = Array.from({ length: 13 }, (_, i) => String(i + 7).padStart(2, '0') + ':00')
</script>
<template>
  <div class="shell" :class="{ collapsed, dark }">
    <aside id="sidebar"><div class="brand">❮✚</div><div class="profile"><div class="avatar"/><strong>PROFESIONAL DEMO a</strong><small>Cuenta de demostración</small></div><nav>
      <template v-for="item in navItems" :key="item.page"><button :class="{ selected: page === item.page }" @click="navigate(item.page)"><span class="symbol">{{ item.icon }}</span>{{ item.label }}<span v-if="item.page !== 'home'" class="chev">›</span></button><template v-if="item.page === 'patients' && page !== 'home'"><button v-for="sub in clinicalItems" :key="sub.page" class="sub" :class="{ selected: page === sub.page || ['dental', 'patient-new'].includes(page) && sub.page === 'patients' }" @click="navigate(sub.page)"><span class="symbol">{{ sub.icon }}</span>{{ sub.label }}</button></template></template>
    </nav><div class="wordmark">❮ Clinik<span>OS</span></div></aside>
    <main><div class="toolbar"><button aria-label="Alternar menú" @click="collapsed = !collapsed">☰</button><span/><span>🇪🇸</span><button aria-label="Cambiar tema" @click="dark = !dark">☾</button><button aria-label="Pantalla completa" @click="fullscreen">⛶</button><span class="local">Vue · Nuxt · Local</span></div>
      <template v-if="page === 'home'">
        <header class="page-head"><div><h1>Buenos días Codex </h1><p class="muted">{{ dateLabel(today) }}</p></div><div class="actions"><button @click="navigate('patients')">♿ Pacientes</button><button @click="editPatient()">✚ Nuevo paciente</button><button @click="navigate('agenda')">▦ Agenda clínica</button><button class="primary" @click="navigate('finance')">⇄ Movimiento</button></div></header>
        <section class="content"><div class="tabs"><button v-for="tab in ['Clínica','Finanzas','Comercial']" :key="tab" :class="{ current: dashboard === tab }" @click="dashboard = tab">{{ tab }}</button></div><div class="section-heading"><div><h2>Actividad {{ dashboard === 'Clínica' ? 'clínica' : dashboard.toLowerCase() }} de hoy</h2><p class="muted">Indicadores según tus permisos y alcance en la compañía activa.</p></div><button @click="notify('Datos locales actualizados')">⟳ Actualizar</button></div><div class="meta"><span>Compañía activa</span><span>Jornada del {{ today }}</span><span>Datos de ejemplo · almacenamiento local</span></div><div class="cards"><button v-for="(label, i) in dashboard === 'Clínica' ? metrics : ['Ingresos registrados','Egresos registrados','Saldo disponible']" :key="label" class="card" @click="navigate(dashboard === 'Clínica' ? i === 3 ? 'agenda' : 'patients' : 'finance')"><span class="card-icon">{{ ['♿','⇥','⇤','▣','♧','☑','⊠','♙','⚠','♧','✚'][i] }}</span><span class="card-label">{{ label }}</span><strong>{{ dashboard === 'Clínica' && i === 3 ? db.appointments.filter(a => a.date === today).length : 0 }}</strong><small>{{ i === 0 ? 'Episodios abiertos' : i === 8 || i === 9 ? 'Pendientes acumulados hasta hoy' : 'Jornada de hoy' }}</small></button></div><div class="actions footer-actions"><button @click="navigate('agenda')">Agenda</button><button @click="navigate('dispatch')">Despacho de visitas</button><button @click="navigate('reports')">Reportes operativos</button></div></section>
      </template>
      <template v-else-if="page === 'patient-new'">
        <header class="page-head patient-form-header">
          <button class="patient-back" aria-label="Volver a pacientes" @click="navigate('patients')">←</button>
          <div><h1>Nuevo paciente</h1><p class="muted">La ficha clínica es independiente de la ficha comercial de facturación.</p></div>
        </header>
        <section class="content patient-form-content">
          <form class="panel patient-registration" @submit.prevent="savePatient">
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
        <header class="page-head"><div><h1>Pacientes</h1><p class="muted">Personas atendidas por la clínica. El expediente clínico es independiente de la ficha comercial de facturación.</p></div><button class="primary" @click="editPatient()">✚ Nuevo paciente</button></header>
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
      <template v-else><header class="page-head"><div><h1>{{ moduleTitle }}</h1><p class="muted">Módulo pendiente de definir con capturas y reglas de funcionamiento.</p></div></header><section class="content"><div class="panel"><h2>Primera versión local</h2><p>Están disponibles Inicio, Pacientes, Agenda y Odontología.</p><div class="actions footer-actions"><button @click="navigate('patients')">Pacientes</button><button @click="navigate('agenda')">Agenda</button></div></div></section></template>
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

