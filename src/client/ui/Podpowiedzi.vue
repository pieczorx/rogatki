<script setup lang="ts">
import {computed} from 'vue'
import {ui} from '../state.ts'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'

/** Co można zrobić tu, gdzie stoję. Pierwsze jest duże i ma klawisz, reszta to boczne tory. */
const props = defineProps<{/** Te mają już własny przycisk obok, więc tu wystarczą tylko jako pierwsze */ bez?: readonly string[]}>()

const lista = computed(() =>
  ui.prompts
    .map((p, i) => ({p, w: i === ui.pick}))
    .filter(({p, w}, i) => i === 0 || w || !props.bez?.includes(p.id))
    .slice(0, 4)
)
</script>

<template>
  <div v-if="lista.length" class="podpowiedzi" role="group" aria-label="Co można tu zrobić">
    <button v-for="({p, w}, i) in lista" :key="p.id" type="button" :class="{glowna: w}" :title="p.text" @click="p.run()">
      <Ikona :znak="p.icon" />
      <span>{{ p.text }}</span>
      <Klawisz v-if="w" k="E" pad="krzyzyk" />
      <Klawisz v-else-if="lista[i - 1]?.w" k="Tab" pad="↓" />
    </button>
  </div>
</template>

<style scoped>
.podpowiedzi {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
}

/* Zawsze jeden wiersz: łamane nazwy zasłaniały świat, a pełną nazwę i tak widać na tablicy stacji */
.podpowiedzi button > span:not(.klawisz) {
  overflow: hidden;
  padding: 3px 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

button {
  --ikona: 22px;
  display: flex;
  align-items: center;
  gap: 9px;
  flex: 0 1 auto;
  min-width: 0;
  max-width: 300px;
  min-height: 46px;
  padding: 6px 15px;
  border: 0;
  border-radius: 6px;
  background: var(--biel);
  color: var(--granat);
  box-shadow: var(--cien);
  font: 700 20px/1 var(--napis);
  text-align: left;
}

button:hover {
  background: #fff;
}

.glowna {
  --ikona: 30px;
  flex-shrink: 0.3;
  max-width: 460px;
  min-height: 60px;
  padding: 8px 20px;
  border-radius: 0;
  background: var(--zolty);
  color: var(--druk);
  font-size: 27px;
  font-weight: 780;
}

.glowna:hover {
  background: #ffd83a;
}

button:active {
  translate: 0 2px;
}

.ciasno .podpowiedzi {
  flex-direction: column-reverse;
  align-items: flex-end;
  gap: 7px;
}

.ciasno button {
  max-width: 70vw;
  font-size: 19px;
}

.ciasno .glowna {
  min-height: 64px;
  font-size: 24px;
}

.lezy .podpowiedzi {
  flex-flow: row-reverse wrap-reverse;
  justify-content: flex-start;
  align-items: flex-end;
  max-width: 440px;
}

.lezy button {
  max-width: 340px;
}
</style>
