<script setup lang="ts">
import {computed} from 'vue'
import {coDaje} from '../../shared/co-daje.ts'
import {say} from '../../shared/i18n/tlumacz.ts'
import Ikona from './Ikona.vue'

/** Kto płaci za budynek i co jeszcze z niego jest: te same zdania na półce i w panelu budynku */
const props = defineProps<{
  typ: string
  /** Na półce obok stoi cena i materiały, więc wchodzi tylko najważniejszy skutek */
  krotko?: boolean
  /** Panel mówi już to samo dokładniej albo drzwi są zamknięte */
  bez?: readonly string[]
  szare?: boolean
}>()

const ZNAKI: Readonly<Record<string, string>> = {
  leczenie: 'plus',
  nauka: 'gwiazda',
  sprzatanie: 'tory',
  ochrona: 'klodka',
  mapa: 'mapa',
  maszynisci: 'maszynista',
  kurier: 'towary',
  pogoda: 'burza',
  swiatlo: 'zarowka',
  czynsz: 'dom',
  kraina: 'sklep',
  zajezdnia: 'autobus',
  serwis: 'auto',
  stocznia: 'kotwica',
  nabrzeze: 'kotwica',
  zakupy: 'sklep',
  goscie: 'osoba',
  premia: 'towary'
}
const skutki = computed(() => {
  const all = coDaje(props.typ).skutki.filter(s => !props.bez?.includes(s.id))
  return props.krotko ? all.slice(0, 1) : all
})
</script>

<template>
  <div class="co-daje">
    <p>{{ say(coDaje(typ).placi) }}</p>
    <ul v-if="skutki.length" :class="{szare}">
      <li v-for="s in skutki" :key="s.id"><Ikona :znak="ZNAKI[s.id] ?? 'cel'" /><span>{{ say(s.text) }}</span></li>
    </ul>
  </div>
</template>

<style scoped>
.co-daje {
  display: grid;
  gap: 6px;
  font-weight: 560;
  line-height: 1.28;
}

ul {
  --ikona: 17px;
  display: grid;
  gap: 5px;
  color: var(--granat);
  font-weight: 600;
}

li {
  display: flex;
  gap: 8px;
}

li .ikona {
  margin-top: 1px;
}

.szare {
  color: var(--szary);
}
</style>
