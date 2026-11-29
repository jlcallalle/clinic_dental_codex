<script setup lang="ts">
import DentalWorkspace from '~/components/DentalWorkspace.vue'
import { isPageName } from '~/utils/navigation'
definePageMeta({ validate: route => !route.params.page || isPageName(route.params.page) })
</script>
<template><DentalWorkspace /></template>
