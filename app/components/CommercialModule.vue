<script setup lang="ts">
import { commercialSections, commercialPath } from '~/utils/commercial'
import type { CommercialSection } from '~/utils/commercial'
import { dateLabel } from '~/composables/useDental'
const props = defineProps<{ section: CommercialSection; today: string }>()
const shortcuts = computed(() => commercialSections.filter(section => ['leads', 'opportunities', 'quotes'].includes(section.id) && section.id !== props.section.id))
</script>

<template>
  <header class="page-head commercial-header">
    <div><h1><i class="bx" :class="`bx-${section.icon}`" aria-hidden="true"/>{{ section.label }}</h1><p class="muted">{{ section.description }}</p></div>
    <p v-if="section.id === 'my-day'" class="muted commercial-date">{{ dateLabel(today) }}</p>
  </header>
  <section class="content">
    <div class="commercial-overview">
      <section class="panel commercial-intro">
        <span class="summary-icon mint"><i class="bx" :class="`bx-${section.icon}`" aria-hidden="true"/></span>
        <div><h2>{{ section.id === 'my-day' ? 'Tu espacio de trabajo comercial' : section.label }}</h2><p>{{ section.detail }}</p><p class="commercial-setup-note">Esta sección tiene su navegación y estructura inicial. Los registros, formularios y procesos comerciales aún no están habilitados.</p></div>
      </section>
      <section class="panel commercial-next"><h2>Accesos rápidos</h2><NuxtLink v-for="item in shortcuts" :key="item.id" :to="commercialPath(item.id)"><i class="bx" :class="`bx-${item.icon}`" aria-hidden="true"/>{{ item.label }}<i class="bx bx-chevron-right" aria-hidden="true"/></NuxtLink></section>
    </div>
    <div class="commercial-section-heading"><h2>Comercial y CRM</h2><p class="muted">Explora las áreas de tu gestión comercial.</p></div>
    <div class="commercial-sections">
      <NuxtLink v-for="item in commercialSections" :key="item.id" :to="commercialPath(item.id)" class="panel commercial-section-card" :aria-current="item.id === section.id ? 'page' : undefined">
        <span class="summary-icon" :class="item.id === 'marketing' ? 'lavender' : item.id === 'quotes' || item.id === 'contracts' ? 'peach' : 'mint'"><i class="bx" :class="`bx-${item.icon}`" aria-hidden="true"/></span><div><h3>{{ item.label }}</h3><p>{{ item.description }}</p></div><i class="bx bx-chevron-right card-arrow" aria-hidden="true"/>
      </NuxtLink>
    </div>
  </section>
</template>
