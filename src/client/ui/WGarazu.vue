<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import type {GarazInfo} from '../../shared/garaz.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Layer} from '../../shared/rail.ts'
import {act, serverNow, ui} from '../state.ts'
import Ikona from './Ikona.vue'
import {mojeMiejsce, nazwaCelu, znaneStacje} from './pamiec.ts'
import {kwota, zdanie} from './slowa.ts'

/** Pojazd zdjęty z mapy: dlaczego, dokąd wiezie go laweta i wybór przystanku, na który ma go dowieźć */
const props = defineProps<{id: number; garaz: GarazInfo; layer: Layer; stops: readonly number[]; start?: boolean}>()

/** Tyle przystanków widać od razu, a resztę po kliknięciu */
const NA_START = 6

const teraz = ref(serverNow())
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (teraz.value = serverNow()), 500)))
onBeforeUnmount(() => clearInterval(zegar))
const zostalo = computed(() => Math.max(1, Math.ceil(((props.garaz.bedzie ?? 0) - teraz.value) / 1000)))

const wybiera = ref(false)
const wszystkie = ref(false)
/** Najpierw przystanki z kursu, bo stamtąd pojazd od razu wraca do pracy, potem własne, a na końcu reszta, od najbliższych */
const przystanki = computed(() => {
  const tu = mojeMiejsce()
  const kurs = new Set(props.stops)
  const waga = (s: {id: number; owner: number}): number => (kurs.has(s.id) ? 0 : s.owner === ui.me?.id ? 1 : 2)
  return [...znaneStacje().values()]
    .filter(s => s.layer === props.layer && s.id !== props.garaz.dokad)
    .toSorted((a, b) => waga(a) - waga(b) || Math.hypot(a.x - tu.x, a.y - tu.y) - Math.hypot(b.x - tu.x, b.y - tu.y))
})
const widoczne = computed(() => (wszystkie.value ? przystanki.value : przystanki.value.slice(0, NA_START)))

async function dowiez(station: number): Promise<void> {
  if (await act({t: 'przywolaj', train: props.id, station})) wybiera.value = false
}
</script>

<template>
  <div class="garaz sciete" role="status">
    <p class="gdzie">
      <Ikona :znak="garaz.dokad === undefined ? 'garaz' : 'laweta'" />
      <span v-if="garaz.dokad === undefined">{{ zdanie(garaz.powod) }}</span>
      <span v-else-if="garaz.nowy">
        {{ garaz.czeka ? tr('Nowy. Wyjedzie, gdy tylko zwolni się miejsce.') : tr('Nowy. Wyjedzie na linię za {n} s.', {n: zostalo}) }}
      </span>
      <span v-else-if="garaz.czeka">
        {{ tr('Laweta stoi przy przystanku {stacja} i czeka, aż zwolni się miejsce.', {stacja: nazwaCelu(garaz.dokad)}) }}
      </span>
      <span v-else>
        {{ tr('Laweta wiezie go na przystanek {stacja}. Jeszcze {n} s.', {stacja: nazwaCelu(garaz.dokad), n: zostalo}) }}
      </span>
    </p>
    <div class="rzad">
      <button
        type="button"
        class="guzik"
        :class="{pelny: garaz.dokad === undefined && !wybiera}"
        :data-start="start || undefined"
        :aria-expanded="wybiera"
        @click="wybiera = !wybiera"
      >
        <Ikona :znak="wybiera ? 'zamknij' : 'laweta'" />
        {{ wybiera ? tr('Zwiń przystanki') : garaz.dokad === undefined ? tr('Dowieź na stację…') : tr('Zmień przystanek…') }}
      </button>
      <span v-if="garaz.dokad === undefined" class="cicho">
        {{ garaz.cena ? tr('Dowóz za {cena}', {cena: kwota(garaz.cena)}) : tr('Dowóz za darmo') }}
      </span>
    </div>
    <template v-if="wybiera">
      <p v-if="!przystanki.length">{{ tr('Laweta potrzebuje przystanku, a żadnego pasującego nie znasz.') }}</p>
      <div v-else class="rzad">
        <button v-for="s in widoczne" :key="s.id" type="button" class="guzik" @click="dowiez(s.id)">
          <Ikona v-if="stops.includes(s.id)" znak="gwiazda" /> {{ s.name }}
        </button>
        <button v-if="widoczne.length < przystanki.length" type="button" class="guzik" @click="wszystkie = true">
          {{ tr('Pokaż jeszcze {n}', {n: przystanki.length - widoczne.length}) }}
        </button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.garaz {
  --faza: 10px;
  display: grid;
  gap: 10px;
  padding: 11px 14px 13px;
  background: #dfe8f5;
}

.gdzie {
  --ikona: 26px;
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--druk);
  font: 700 21px/1.08 var(--napis);
}

.gdzie .ikona {
  color: var(--granat);
}

.rzad {
  align-items: center;
}

.guzik {
  --ikona: 20px;
}
</style>
