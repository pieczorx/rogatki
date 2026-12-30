<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {PODKLADY} from '../../shared/tramwaj.ts'
import {torowisko, ui, useTool} from '../state.ts'
import Klawisz from './Klawisz.vue'
import Laczenie from './Laczenie.vue'
import Przejscie from './Przejscie.vue'
import PrzystanekOpcje from './PrzystanekOpcje.vue'

/** Wszystko, co buduje się do tramwaju, pod jednym narzędziem */
const RZECZY = [
  ['tor', tr('Tory')],
  ['petla', tr('Pętla')],
  ['stacja', tr('Przystanek')],
  ['zajezdnia', tr('Zajezdnia')]
] as const
type Rzecz = (typeof RZECZY)[number][0]
const co = computed<Rzecz>(() => (ui.tool?.kind === 'stacja' ? 'stacja' : (torowisko.gotowe ?? 'tor')))
const podklad = computed(() => tr(PODKLADY[torowisko.podklad]!.name).toLowerCase())

function wybierz(what: Rzecz): void {
  torowisko.gotowe = what === 'petla' || what === 'zajezdnia' ? what : null
  useTool({kind: what === 'stacja' ? 'stacja' : 'tor', layer: 'tram'})
}
</script>

<template>
  <div class="opcje">
    <!-- Pad i strzałki zaczynają chodzenie po interfejsie właśnie tutaj -->
    <div role="group" :aria-label="tr('Co stawiasz')" data-start>
      <button v-for="[id, nazwa] in RZECZY" :key="id" type="button" :aria-pressed="co === id" @click="wybierz(id)">{{ nazwa }}</button>
    </div>
    <PrzystanekOpcje v-if="co === 'stacja'" />
    <div v-if="co === 'tor' || co === 'petla'" role="group" :aria-label="tr('Jak kłaść tory')">
      <button v-if="co === 'tor'" type="button" class="drugi" @click="torowisko.para = !torowisko.para">
        {{ torowisko.para ? tr('Dwa tory') : tr('Jeden tor') }}
        <Klawisz k="R" pad="R3" />
      </button>
      <button v-if="co === 'tor'" type="button" class="drugi" :aria-pressed="torowisko.obok" @click="torowisko.obok = !torowisko.obok">
        {{ tr('Obok ulicy') }}
      </button>
      <Laczenie v-if="co === 'tor'" />
      <button
        type="button"
        class="drugi"
        :title="tr('Poza jezdnią. Na ulicy szyny leżą w asfalcie.')"
        @click="torowisko.podklad = (torowisko.podklad + 1) % PODKLADY.length"
      >
        {{ tr('Poza ulicą: {co}', {co: podklad}) }}
      </button>
    </div>
    <Przejscie v-if="co === 'tor'" />
  </div>
</template>

<style scoped src="./opcje.css"></style>
