<script setup lang="ts">
import {computed} from 'vue'
import Ikona from './Ikona.vue'
import {NARZEDZIA, wez, wybrane, zamkniete} from './narzedzia.ts'

/** Pasek narzędzi. Na telefonie ten sam zestaw jest siatką, która otwiera się przyciskiem. */
const emit = defineEmits<{wybrano: []}>()

const lista = computed(() => NARZEDZIA.map(n => ({n, poziom: zamkniete(n), w: wybrane() === n.id})))
</script>

<template>
  <nav class="narzedzia tablica" aria-label="Narzędzia">
    <button
      v-for="{n, poziom, w} in lista"
      :key="n.id"
      type="button"
      :class="{w, zamkniete: poziom, przerwa: n.id === 'pociagi'}"
      :disabled="poziom !== null"
      :aria-pressed="w"
      :title="poziom ? `${n.nazwa}: od poziomu ${poziom}` : n.nazwa"
      @click="(wez(n), emit('wybrano'))"
    >
      <kbd v-if="n.klawisz && !poziom" aria-hidden="true">{{ n.klawisz }}</kbd>
      <Ikona :znak="n.ikona" />
      <span v-if="poziom" class="poziom"><Ikona znak="klodka" /> poz. {{ poziom }}</span>
      <span v-else>{{ n.nazwa }}</span>
    </button>
  </nav>
</template>

<style scoped>
.narzedzia {
  display: flex;
  gap: 2px;
  padding: 9px 10px;
}

button {
  --ikona: 30px;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  width: 66px;
  height: 62px;
  padding: 5px 2px 6px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #fff;
  font: 650 18px/1 var(--napis);
  transition: background 0.12s;
}

button:hover:not(:disabled) {
  background: var(--granat-j);
}

/* To, co w ręku, wystaje z paska: widać je kątem oka */
button.w,
button.w:hover:not(:disabled) {
  background: var(--zolty);
  color: var(--druk);
  box-shadow:
    0 0 0 3px var(--granat),
    0 -8px 0 3px var(--zolty);
}

button.zamkniete {
  color: #a9b6d0;
}

button.zamkniete > .ikona {
  opacity: 0.6;
}

.poziom {
  --ikona: 13px;
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: 16px;
}

kbd {
  position: absolute;
  top: 3px;
  right: 5px;
  display: none;
  font: 650 15px/1 var(--napis);
  opacity: 0.75;
}

:root[data-wejscie='klawiatura'] kbd {
  display: block;
}

.przerwa {
  margin-left: 15px;
}

.przerwa::before {
  position: absolute;
  top: 8px;
  bottom: 8px;
  left: -10px;
  width: 2px;
  background: rgb(255 255 255 / 0.4);
  content: '';
}

.ciasno .narzedzia {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  padding: 10px;
}

.ciasno button {
  width: auto;
  min-width: 68px;
  height: 64px;
}

.ciasno button.w {
  box-shadow: none;
}

.ciasno .przerwa {
  margin-left: 0;
}

.ciasno .przerwa::before {
  display: none;
}

.lezy .narzedzia {
  grid-template-columns: repeat(6, 1fr);
}
</style>
