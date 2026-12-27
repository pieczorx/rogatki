<script setup lang="ts">
import {computed} from 'vue'
import type {Look} from '../../shared/characters.ts'
import {composeAnimal} from '../art/compose.ts'
import type {Face} from '../art/types.ts'

const props = defineProps<{look: Look; mina?: Face; /** Sama głowa z czapką */ portret?: boolean}>()

const svg = computed(() => composeAnimal(props.look, props.mina ?? 'idle'))
</script>

<template>
  <svg class="postac" :viewBox="portret ? '35 -95 330 330' : '0 -130 400 610'" aria-hidden="true" v-html="svg" />
</template>

<style scoped>
.postac {
  flex: none;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
