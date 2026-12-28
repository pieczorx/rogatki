<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef} from 'vue'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import type {Msg} from '../../shared/i18n/tlumacz.ts'
import type {PlaceInfo} from '../../shared/protocol.ts'
import {actions} from '../state.ts'
import {drogowskaz, prowadz} from './drogowskaz.ts'
import {gdzie} from './garaz.ts'
import Ikona from './Ikona.vue'
import Model from './Model.vue'

/** Najbliższy budynek, w którym kupi się to, czego ktoś szuka. Bez `co` wystarczy jakikolwiek salon. */
const props = defineProps<{
  co?: string
  /** Gdy szuka się czegoś innego niż pojazd */
  tytul?: string
  /** Jeden wiersz do stopki, gdy panel ma ważniejszą treść */
  waski?: boolean
}>()

const miejsce = shallowRef<PlaceInfo | null>(null)
const nigdzie = ref<Msg | null>(null)
const tyk = ref(0)
let zegar = 0

onMounted(async () => {
  zegar = window.setInterval(() => tyk.value++, 1000)
  // Cicho: brak salonu w okolicy to wiadomość do przeczytania tutaj, a nie komunikat o odmowie
  const wynik = await actions.act({t: 'najblizszy-salon', ...(props.co && {what: props.co})})
  if (!wynik.ok) nigdzie.value = wynik.error
  else miejsce.value = wynik.place ?? null
})
onBeforeUnmount(() => clearInterval(zegar))

const droga = computed(() => (void tyk.value, miejsce.value ? gdzie(miejsce.value) : null))
const prowadzi = computed(() => drogowskaz.cel?.id === miejsce.value?.id && miejsce.value !== null)
</script>

<template>
  <section v-if="miejsce || nigdzie" :class="waski ? 'waski' : 'sekcja'">
    <h3 v-if="!waski">{{ tytul ?? tr('Najbliższy salon') }}</h3>
    <div v-if="miejsce && droga" class="karta" :class="{sciete: !waski}">
      <Model v-if="!waski" :budynek="miejsce.type" :szer="112" :wys="88" />
      <div class="co">
        <small v-if="waski">{{ tr('Najbliższy salon') }}</small>
        <b>{{ tr(buildingType(miejsce.type).name) }}</b>
        <span class="droga"><Ikona znak="strzalka" :style="{rotate: `${droga.kat}deg`}" /> {{ droga.napis }}</span>
      </div>
      <button v-if="prowadzi" type="button" class="guzik" @click="drogowskaz.cel = null">
        <Ikona znak="zamknij" /> {{ tr('Zwiń strzałkę') }}
      </button>
      <button v-else type="button" class="guzik pelny" @click="prowadz(miejsce)"><Ikona znak="mapa" /> {{ tr('Prowadź') }}</button>
    </div>
    <p v-else-if="nigdzie">{{ say(nigdzie) }}</p>
  </section>
</template>

<style scoped>
.karta {
  --faza: 12px;
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr);
  align-items: center;
  gap: 6px 14px;
  padding: 8px 12px 10px;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
}

.co {
  display: grid;
  gap: 8px;
  font: 760 24px/1 var(--napis);
}

.droga {
  --ikona: 18px;
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--szary);
  font: 700 20px/1 var(--napis);
}

.sekcja .guzik {
  grid-column: 1 / -1;
}

.waski .karta {
  grid-template-columns: minmax(0, 1fr) auto;
  padding: 0;
  background: none;
  box-shadow: none;
}

.waski .co {
  gap: 5px;
  font-size: 21px;
}

small {
  color: var(--szary);
  font: 640 17px/1 var(--napis);
}

p {
  font-size: 17px;
}
</style>
