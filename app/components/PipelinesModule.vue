<script setup lang="ts">
import PipelineEditor from '~/components/PipelineEditor.vue'
import { createPipeline } from '~/utils/pipelines'
import type { Pipeline } from '~/utils/pipelines'
const { pipelines, pipelineError, savePipeline, removePipeline } = usePipelines()
const { opportunities, opportunityError, loaded } = useOpportunities()
const name = ref(''), message = ref('')
const used = (id: string) => opportunities.value.filter(item => (item.pipelineId || 'sales') === id)
function create() { if (!name.value.trim()) return; if (savePipeline(createPipeline(crypto.randomUUID(), name.value.trim()))) { name.value = ''; message.value = 'Embudo creado correctamente' } }
function save(pipeline: Pipeline) { if (!loaded.value) { message.value = ''; return } if (savePipeline(pipeline, used(pipeline.id).map(item => item.stage))) message.value = 'Configuración guardada. El tablero ya utiliza estas etapas.'; else message.value = '' }
function remove(id: string) { if (!loaded.value) return; if (removePipeline(id, used(id).length)) message.value = 'Embudo eliminado'; else message.value = '' }
</script>
<template>
  <header class="page-head pipelines-header"><div><h1>Embudos (pipelines)</h1><p class="muted">Crea y ordena los pipelines y sus etapas. Arrastra las etapas para reordenarlas.</p></div><NuxtLink to="/commercial/opportunities" class="pipeline-back"><i class="bx bx-bar-chart-alt-2" aria-hidden="true"/> Volver al tablero</NuxtLink></header>
  <section class="content pipelines-content">
    <p v-if="pipelineError || opportunityError" class="form-error pipeline-feedback" role="alert">{{ pipelineError || opportunityError }}</p><p v-if="message" class="pipeline-feedback pipeline-success" role="status">{{ message }}</p>
    <form class="panel pipeline-create" @submit.prevent="create"><input v-model="name" maxlength="100" required placeholder="Nombre del nuevo pipeline" aria-label="Nombre del nuevo pipeline"><button type="submit" :disabled="!name.trim()">＋ Crear pipeline</button></form>
    <PipelineEditor v-for="pipeline in pipelines" :key="pipeline.id" :pipeline="pipeline" :used-stages="used(pipeline.id).map(item => item.stage)" :opportunity-count="used(pipeline.id).length" :can-remove="loaded && !used(pipeline.id).length && pipelines.length > 1 && pipelines.some(item => item.id !== pipeline.id && item.active)" @save="save" @remove="remove" />
  </section>
</template>
<style src="~/assets/css/pipelines.css"></style>
