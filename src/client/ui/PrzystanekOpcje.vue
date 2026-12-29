<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import {openPanel, ui} from '../state.ts'
import Ikona from './Ikona.vue'

/** Jeden przycisk do katalogu, taki sam dla kolei, tramwaju i autobusu */
const katalog = (): void => openPanel({kind: 'przystanki', ...(ui.tool?.kind === 'stacja' && {layer: ui.tool.layer})})
</script>

<template>
  <button type="button" class="rodzaj" @click="katalog">{{ tr('Inny rodzaj') }} <Ikona znak="dalej" /></button>
</template>

<style scoped>
.rodzaj {
  --ikona: 14px;
  display: flex;
  align-items: center;
  align-self: start;
  justify-self: start;
  gap: 8px;
  min-height: 44px;
  padding: 4px 14px;
  border: 0;
  border-radius: 7px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.16);
  color: #fff;
  font: 720 19px/1 var(--napis);
  pointer-events: auto;
}

.rodzaj:hover {
  background: rgb(255 255 255 / 0.26);
}

.ciasno .rodzaj {
  flex: 1 0 100%;
  order: 1;
  justify-content: center;
  font-size: 17px;
}
</style>
