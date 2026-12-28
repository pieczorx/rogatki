<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {PODKLADY} from '../../shared/tramwaj.ts'
import {torowisko, ui, useTool} from '../state.ts'
import Klawisz from './Klawisz.vue'

/** Wszystko, co buduje się do tramwaju, pod jednym narzędziem: tory, pętla i przystanek */
const co = computed(() => (ui.tool?.kind === 'stacja' ? 'stacja' : torowisko.petla ? 'petla' : 'tor'))
const podklad = computed(() => tr(PODKLADY[torowisko.podklad]!.name).toLowerCase())

function wybierz(what: 'tor' | 'petla' | 'stacja'): void {
  torowisko.petla = what === 'petla'
  useTool({kind: what === 'stacja' ? 'stacja' : 'tor', layer: 'tram'})
}
</script>

<template>
  <div class="opcje">
    <div role="group" :aria-label="tr('Co stawiasz')">
      <button type="button" :aria-pressed="co === 'tor'" @click="wybierz('tor')">{{ tr('Tory') }}</button>
      <button type="button" :aria-pressed="co === 'petla'" @click="wybierz('petla')">{{ tr('Pętla') }}</button>
      <button type="button" :aria-pressed="co === 'stacja'" @click="wybierz('stacja')">{{ tr('Przystanek') }}</button>
    </div>
    <div v-if="co !== 'stacja'" role="group" :aria-label="tr('Jak kłaść tory')">
      <button v-if="co === 'tor'" type="button" class="drugi" @click="torowisko.para = !torowisko.para">
        {{ torowisko.para ? tr('Dwa tory') : tr('Jeden tor') }}
        <Klawisz k="R" pad="R3" />
      </button>
      <button
        type="button"
        class="drugi"
        :title="tr('Poza jezdnią. Na ulicy szyny leżą w asfalcie.')"
        @click="torowisko.podklad = (torowisko.podklad + 1) % PODKLADY.length"
      >
        {{ tr('Poza ulicą: {co}', {co: podklad}) }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.opcje,
.opcje div {
  display: flex;
  flex-wrap: wrap;
  gap: 5px 14px;
  margin-top: 3px;
}

.opcje div {
  gap: 5px;
  margin: 0;
}

button {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 4px 14px;
  border: 0;
  border-radius: 7px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.16);
  color: #fff;
  font: 720 19px/1 var(--napis);
}

.drugi {
  background: none;
  box-shadow: inset 0 0 0 1.5px rgb(255 255 255 / 0.35);
}

[aria-pressed='true'] {
  background: var(--zolty);
  color: var(--druk);
}

/* Na telefonie dostaje cały wiersz pod opisem, bo obok krzyżyka robiły się z tego cztery */
.ciasno .opcje {
  flex: 1 0 100%;
  gap: 5px;
}

.ciasno button {
  padding: 4px 9px;
  font-size: 17px;
}
</style>
