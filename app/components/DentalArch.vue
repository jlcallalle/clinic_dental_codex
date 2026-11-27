<script setup lang="ts">
import type { Finding } from '~/composables/useDental'
import { findingColors } from '~/composables/useDental'
const props = defineProps<{ lower?: boolean; dentition: string; view: string; selected: number; findings: Finding[] }>()
const emit = defineEmits<{ select: [number] }>()
const numbers = computed(() => {
  if (props.dentition === 'Temporal') return props.lower ? [85,84,83,82,81,71,72,73,74,75] : [55,54,53,52,51,61,62,63,64,65]
  const permanent = props.lower ? [48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38] : [18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28]
  return props.dentition === 'Mixta' ? permanent.map((n, i) => i > 4 && i < 11 ? n + 40 : n) : permanent
})
const teeth = computed(() => numbers.value.map((n, i) => {
  const angle = Math.PI - i * Math.PI / (numbers.value.length - 1)
  const record = props.findings.filter(f => f.tooth === n).at(-1)
  return { n, x: props.view === 'Clásica' ? 35 + i * 430 / (numbers.value.length - 1) : 250 + 165 * Math.cos(angle), y: props.view === 'Clásica' ? 175 : props.lower ? 85 + 195 * Math.sin(angle) : 265 - 195 * Math.sin(angle), rx: i < 4 || i > 11 ? 20 : 16, color: record ? findingColors[record.condition] : '' }
}))
const gradientId = computed(() => `enamel-${props.lower ? 'lower' : 'upper'}`)
</script>
<template>
  <div class="arch"><svg viewBox="0 0 500 335" role="group" :aria-label="`Arcada ${lower ? 'inferior' : 'superior'}`">
    <defs><radialGradient :id="gradientId"><stop stop-color="#fffef5"/><stop offset=".75" stop-color="#faf7e7"/><stop offset="1" stop-color="#d9c99e"/></radialGradient></defs>
    <text x="250" y="22" text-anchor="middle" fill="#bc4f59" font-size="11" letter-spacing="1.5">ARCADA {{ lower ? 'INFERIOR' : 'SUPERIOR' }}</text>
    <path :d="lower ? 'M80 80 C95 340 405 340 420 80' : 'M80 275 C100 -5 400 -5 420 275'" fill="none" stroke="#df898e" stroke-width="78" stroke-linecap="round"/>
    <path :d="lower ? 'M80 80 C95 340 405 340 420 80' : 'M80 275 C100 -5 400 -5 420 275'" fill="none" stroke="#f5b3b4" stroke-width="66" stroke-linecap="round"/>
    <g v-for="t in teeth" :key="t.n" role="button" tabindex="0" :aria-label="`Pieza ${t.n}`" :aria-pressed="selected === t.n" class="tooth" :class="{ selected: selected === t.n }" @click="emit('select', t.n)" @keydown.enter.prevent="emit('select', t.n)" @keydown.space.prevent="emit('select', t.n)">
      <text :x="t.x" :y="lower ? t.y + 30 : t.y - 25" font-size="11" fill="#914849" text-anchor="middle">{{ t.n }}</text>
      <ellipse :cx="t.x" :cy="t.y" :rx="t.rx" ry="16" :fill="`url(#${gradientId})`" stroke="#ccb987"/>
      <path :d="`M${t.x-10} ${t.y}h20 M${t.x} ${t.y-10}v20`" stroke="#b7a17c"/>
      <circle v-if="t.color" :cx="t.x + 9" :cy="t.y - 8" r="5" :fill="t.color" stroke="white"/>
    </g>
  </svg></div>
</template>
