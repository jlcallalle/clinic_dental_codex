<script setup lang="ts">
import DentalWorkspace from '~/components/DentalWorkspace.vue'
import { commercialSections } from '~/utils/commercial'
definePageMeta({ validate: route => commercialSections.some(section => section.id === route.params.section) })
</script>
<template><DentalWorkspace /></template>
