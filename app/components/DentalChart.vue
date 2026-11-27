<script setup lang="ts">
import type { Patient, Finding } from '~/composables/useDental'
import { findingColors } from '~/composables/useDental'
const props = defineProps<{ patient: Patient; findings: Finding[] }>()
const emit = defineEmits<{ record: [Omit<Finding, 'id' | 'date' | 'patient'>]; notify: [string] }>()
const tooth = ref(11), condition = ref('Caries'), surfaces = ref(['Pieza completa']), mode = ref('Hallazgo'), notes = ref(''), dentition = ref('Permanente'), view = ref('3D')
const records = computed(() => props.findings.filter(f => f.tooth === tooth.value))
watch(dentition, value => { tooth.value = value === 'Temporal' ? 51 : 11 })
function toggleSurface(s: string) { if (s === 'Pieza completa') surfaces.value = [s]; else { surfaces.value = surfaces.value.filter(v => v !== 'Pieza completa'); surfaces.value = surfaces.value.includes(s) ? surfaces.value.filter(v => v !== s) : [...surfaces.value, s] } }
function register(next = false) {
  if (!surfaces.value.length) return emit('notify', 'Selecciona al menos una superficie')
  emit('record', { tooth: tooth.value, condition: condition.value, surfaces: [...surfaces.value], notes: notes.value, mode: mode.value }); notes.value = ''
  if (next) { const upper = dentition.value === 'Temporal' ? [55,54,53,52,51,61,62,63,64,65,85,84,83,82,81,71,72,73,74,75] : [18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28,48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38]; tooth.value = upper[(upper.indexOf(tooth.value) + 1) % upper.length]! }
}
</script>
<template>
  <div class="dental-layout"><div class="panel"><div class="panel-top"><div><h2>Odontograma</h2><small>Hallazgos vigentes y registro por superficies</small></div><div class="actions"><div class="segments"><button v-for="v in ['Clásica','3D']" :key="v" :class="{ active: view === v }" @click="view = v">{{ v }}</button></div><div class="segments"><button v-for="v in ['Permanente','Temporal','Mixta']" :key="v" :class="{ active: dentition === v }" @click="dentition = v">{{ v }}</button></div></div></div>
    <div class="arches"><DentalArch :dentition="dentition" :view="view" :selected="tooth" :findings="findings" @select="tooth = $event"/><DentalArch lower :dentition="dentition" :view="view" :selected="tooth" :findings="findings" @select="tooth = $event"/></div>
    <div class="legend"><span v-for="(color, label) in findingColors" :key="label"><i :style="{ background: color }"/>{{ label }}</span></div>
  </div><div class="panel tooth-detail"><h2>Pieza {{ tooth }}</h2><small>Registro por pieza y superficie</small><div class="tooth-preview"><div><b>◒</b><small>OCLUSAL</small></div><div><b>♧</b><small>VESTIBULAR</small></div></div><div class="segments"><button v-for="v in ['Hallazgo','Tratamiento']" :key="v" :class="{ active: mode === v }" @click="mode = v">{{ v }}</button></div>
    <div class="surfaces"><button v-for="s in ['V','D','I','M','L/P']" :key="s" :class="{ active: surfaces.includes(s) }" @click="toggleSurface(s)">{{ s }}</button></div><button :class="{ active: surfaces.includes('Pieza completa') }" @click="toggleSurface('Pieza completa')">Pieza completa</button><p class="muted" style="margin-top:12px">Toca las caras afectadas; puedes marcar varias.</p>
    <div class="left"><p class="muted" style="margin-top:18px">¿Qué encontraste?</p><div class="chips"><button v-for="(_, label) in findingColors" :key="label" :class="{ active: condition === label }" @click="condition = String(label)">{{ label }}</button></div><label>Observaciones (opcional)<textarea v-model="notes"/></label><div class="actions footer-actions"><button class="primary" @click="register()">Registrar</button><button @click="register(true)">Guardar y seguir</button></div><hr><h2>En esta pieza</h2><div v-for="f in records" :key="f.id" class="record"><strong>{{ f.condition }}</strong> · {{ f.mode }}<br>{{ f.surfaces.join(', ') }}<p>{{ f.notes }}</p><small>{{ f.date }}</small></div><p v-if="!records.length" class="muted">Sin registros en esta pieza.</p></div>
  </div></div>
</template>
