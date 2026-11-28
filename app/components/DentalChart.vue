<script setup lang="ts">
import type { Patient, Finding } from '~/composables/useDental'
import { findingColors } from '~/composables/useDental'
const props = defineProps<{ patient: Patient; findings: Finding[] }>()
const emit = defineEmits<{ record: [Omit<Finding, 'id' | 'date' | 'patient'>]; notify: [string] }>()
const tooth = ref(11), condition = ref('Caries'), surfaces = ref(['Pieza completa']), mode = ref('Hallazgo'), notes = ref(''), dentition = ref('Permanente'), view = ref('3D')
const procedure = ref(''), professional = ref(''), treatmentNotes = ref('')
const procedures = ['Restauración con resina', 'Endodoncia', 'Corona', 'Exodoncia', 'Sellante', 'Profilaxis', 'Implante']
const isTreatment = computed(() => mode.value === 'Tratamiento')
const canRegister = computed(() => surfaces.value.length > 0 && (!isTreatment.value || procedure.value.trim().length > 0))
const toothSequence = computed(() => dentition.value === 'Temporal'
  ? [55,54,53,52,51,61,62,63,64,65,85,84,83,82,81,71,72,73,74,75]
  : [18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28,48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38].map((n, i) => dentition.value === 'Mixta' && (i % 16) > 4 && (i % 16) < 11 ? n + 40 : n))
const nextTooth = computed(() => toothSequence.value[(toothSequence.value.indexOf(tooth.value) + 1) % toothSequence.value.length]!)
const records = computed(() => props.findings.filter(f => f.tooth === tooth.value))
watch(dentition, value => { tooth.value = value === 'Temporal' ? 51 : 11 })
function toggleSurface(s: string) { if (s === 'Pieza completa') surfaces.value = [s]; else { surfaces.value = surfaces.value.filter(v => v !== 'Pieza completa'); surfaces.value = surfaces.value.includes(s) ? surfaces.value.filter(v => v !== s) : [...surfaces.value, s] } }
function register(next = false) {
  if (!surfaces.value.length) return emit('notify', 'Selecciona al menos una superficie')
  if (isTreatment.value && !procedure.value.trim()) return emit('notify', 'Indica el procedimiento del tratamiento')
  emit('record', {
    tooth: tooth.value,
    condition: isTreatment.value ? procedure.value.trim() : condition.value,
    surfaces: [...surfaces.value],
    notes: isTreatment.value ? treatmentNotes.value : notes.value,
    mode: mode.value,
    ...(isTreatment.value ? { procedure: procedure.value.trim(), professional: professional.value, status: 'Planificado' as const } : {}),
  })
  if (isTreatment.value) treatmentNotes.value = ''; else notes.value = ''
  if (next) tooth.value = nextTooth.value
}
</script>
<template>
  <div class="dental-layout"><div class="panel"><div class="panel-top"><div><h2>Odontograma</h2><small>Hallazgos vigentes y registro por superficies</small></div><div class="actions"><div class="segments"><button v-for="v in ['Clásica','3D']" :key="v" :class="{ active: view === v }" @click="view = v">{{ v }}</button></div><div class="segments"><button v-for="v in ['Permanente','Temporal','Mixta']" :key="v" :class="{ active: dentition === v }" @click="dentition = v">{{ v }}</button></div></div></div>
    <div class="arches"><DentalArch :dentition="dentition" :view="view" :selected="tooth" :findings="findings" @select="tooth = $event"/><DentalArch lower :dentition="dentition" :view="view" :selected="tooth" :findings="findings" @select="tooth = $event"/></div>
    <div class="legend"><span v-for="(color, label) in findingColors" :key="label"><i :style="{ background: color }"/>{{ label }}</span></div>
  </div><div class="panel tooth-detail"><h2>Pieza {{ tooth }}</h2><small>Registro por pieza y superficie</small><div class="tooth-preview"><div><b>◒</b><small>OCLUSAL</small></div><div><b>♧</b><small>VESTIBULAR</small></div></div><div class="segments"><button v-for="v in ['Hallazgo','Tratamiento']" :key="v" :class="{ active: mode === v }" @click="mode = v">{{ v }}</button></div>
    <div class="surfaces"><button v-for="s in ['V','D','I','M','L/P']" :key="s" :class="{ active: surfaces.includes(s) }" @click="toggleSurface(s)">{{ s }}</button></div><button :class="{ active: surfaces.includes('Pieza completa') }" @click="toggleSurface('Pieza completa')">Pieza completa</button><p class="muted" style="margin-top:12px">Toca las caras afectadas; puedes marcar varias.</p>
    <div class="left dental-form">
      <template v-if="isTreatment">
        <label>Procedimiento<input v-model="procedure" type="text" autocomplete="off" required></label>
        <div class="chips procedure-chips"><button v-for="item in procedures" :key="item" :class="{ 'procedure-selected': procedure === item }" :aria-pressed="procedure === item" @click="procedure = item">{{ item }}</button></div>
        <label>Profesional responsable<select v-model="professional"><option value="">Sin asignar</option><option value="PROFESIONAL DEMO">PROFESIONAL DEMO</option></select></label>
        <label class="treatment-indication">Indicación del tratamiento<textarea v-model="treatmentNotes"/></label>
        <p class="muted treatment-summary">{{ procedure.trim() || 'Procedimiento sin indicar' }} · pieza {{ tooth }} · {{ surfaces.join(', ') || 'Sin superficie seleccionada' }}</p>
      </template>
      <template v-else>
        <p class="muted">¿Qué encontraste?</p><div class="chips"><button v-for="(_, label) in findingColors" :key="label" :class="{ active: condition === label }" @click="condition = String(label)">{{ label }}</button></div><label>Observaciones (opcional)<textarea v-model="notes"/></label>
      </template>
      <div class="actions footer-actions treatment-actions"><button class="primary" :disabled="!canRegister" @click="register()">{{ isTreatment ? 'Planificar' : 'Registrar' }}</button><button :disabled="!canRegister" @click="register(true)">Guardar y seguir · {{ nextTooth }}</button></div>
      <hr><h2>En esta pieza</h2><div v-for="f in records" :key="f.id" class="record"><strong>{{ f.procedure || f.condition }}</strong> · {{ f.mode }}<br>{{ f.surfaces.join(', ') }}<template v-if="f.mode === 'Tratamiento'"><p>Profesional: {{ f.professional || 'Sin asignar' }}</p><small>{{ f.status || 'Planificado' }}</small></template><p>{{ f.notes }}</p><small>{{ f.date }}</small></div><p v-if="!records.length" class="muted">Sin hallazgos vigentes ni tratamientos para esta pieza.</p>
    </div>
  </div></div>
</template>
<style scoped>
.dental-form{margin-top:18px}.dental-form label{display:grid;gap:7px}.dental-form input,.dental-form select{width:100%;min-height:50px}.procedure-chips{margin:24px 0 14px;gap:6px}.procedure-chips button{padding:4px 10px;font-size:11px;line-height:1.2}.procedure-selected{background:#eeebff;border-color:#5040ed;color:#5040ed}.treatment-indication{margin-top:30px}.treatment-summary{margin-top:26px;font-size:11px}.treatment-actions{flex-wrap:nowrap;gap:8px}.treatment-actions button{padding:10px 14px}.treatment-actions button:last-child{flex:1}button:disabled{cursor:not-allowed;opacity:.45}
</style>
