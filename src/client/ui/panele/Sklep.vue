<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import type {Vehicle} from '../../../shared/catalog/types.ts'
import {VEHICLE_LIST, vehicle} from '../../../shared/catalog/vehicles.ts'
import type {TrainInfo} from '../../../shared/protocol.ts'
import {ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {mojePociagi, stacjaPociagu} from '../pamiec.ts'
import {sklepik} from '../sklepik.ts'
import {kwota} from '../slowa.ts'
import {uklad} from '../uklad.ts'
import Okaz from './Okaz.vue'

const props = defineProps<{station: number}>()

const stacja = computed(() => world.stations.get(props.station))
const tramwaje = computed(() => stacja.value?.layer === 'tram')

type Dzial = 'zespol' | 'lokomotywa' | 'wagon' | 'towarowy'
const DZIALY: readonly (readonly [Dzial, string])[] = [
  ['zespol', 'Składy'],
  ['lokomotywa', 'Lokomotywy'],
  ['wagon', 'Wagony'],
  ['towarowy', 'Towarowe']
]
const FIRMY: readonly (readonly [string, string])[] = [
  ['polregio', 'Polregio'],
  ['regionalne', 'Regionalne'],
  ['intercity', 'Dalekobieżne'],
  ['muzeum', 'Muzeum'],
  ['towarowe', 'Towarowe'],
  ['', 'Wynalazki']
]

const dzial = ref<Dzial>(sklepik.pociag === null ? 'zespol' : 'wagon')
const grupa = ref<string | null>(null)
const poziom = computed(() => ui.me?.level ?? 1)

const zDzialu = computed(() => VEHICLE_LIST.filter(v => (tramwaje.value ? v.class === 'tramwaj' : v.class === dzial.value)))
const klucz = (v: Vehicle): string => (tramwaje.value ? (v.city ?? 'Inne') : (v.operator ?? ''))

/** Polregio i Łódź mają w tej grze pierwszeństwo. Dalej Polska, a zagranica na końcu. */
const grupy = computed(() => {
  const sa = new Set(zDzialu.value.map(klucz))
  if (!tramwaje.value) return FIRMY.filter(([id]) => sa.has(id)).map(([id, nazwa]) => ({id, nazwa}))
  const kraj = new Map(zDzialu.value.map(v => [klucz(v), v.country ?? 'PL']))
  return [...sa]
    .sort((a, b) => Number(b === 'Łódź') - Number(a === 'Łódź') || Number(kraj.get(b) === 'PL') - Number(kraj.get(a) === 'PL'))
    .map(id => ({id, nazwa: id}))
})
const lista = computed(() => {
  const kolej = new Map(grupy.value.map((g, i) => [g.id, i]))
  return zDzialu.value
    .filter(v => grupa.value === null || klucz(v) === grupa.value)
    .toSorted((a, b) => (kolej.get(klucz(a)) ?? 99) - (kolej.get(klucz(b)) ?? 99) || a.level - b.level || a.price - b.price)
})
const naglowek = (i: number): string | null => {
  const v = lista.value[i]!
  const nowa = grupa.value === null && (i === 0 || klucz(lista.value[i - 1]!) !== klucz(v))
  return nowa ? (grupy.value.find(g => g.id === klucz(v))?.nazwa ?? null) : null
}

const wybrany = ref<Vehicle | null>(null)
/** Zaczynamy od czegoś, co można mieć od razu: najdroższe z tych, na które wystarcza poziom i pieniądze */
function dobierz(): void {
  const naSprzedaz = lista.value.filter(v => v.price > 0)
  const otwarte = naSprzedaz.filter(v => v.level <= poziom.value).toSorted((a, b) => a.price - b.price)
  // Bez pieniędzy pokazujemy najtańszy cel do uzbierania, a nie zamknięty na kłódkę
  wybrany.value = otwarte.findLast(v => v.price <= (ui.me?.money ?? 0)) ?? otwarte[0] ?? naSprzedaz[0] ?? lista.value[0] ?? null
}

const rolka = ref<HTMLElement>()
async function przewin(): Promise<void> {
  await nextTick()
  const pudlo = rolka.value?.closest<HTMLElement>('.przewijane')
  const el = rolka.value?.querySelector<HTMLElement>('[aria-pressed="true"]')
  if (!pudlo || !el) return
  pudlo.scrollTop += el.getBoundingClientRect().top - pudlo.getBoundingClientRect().top - (uklad.ciasno ? 0 : 90)
}
watch(dzial, () => (grupa.value = null))
watch([dzial, grupa, tramwaje], () => (dobierz(), przewin()), {immediate: true})
onMounted(przewin)

function wskaz(v: Vehicle): void {
  // Na telefonie opis otwiera się w liście, więc drugie dotknięcie go zwija
  wybrany.value = uklad.ciasno && wybrany.value?.id === v.id ? null : v
}

const moje = ref<Vehicle[]>([])
const tyk = ref(0)
let zegar = 0
onMounted(async () => {
  // Położenie pociągów nie jest reaktywne, a ktoś może właśnie wjechać na stację
  zegar = window.setInterval(() => tyk.value++, 1000)
  const spis = await mojePociagi()
  if (spis) moje.value = spis.map(t => vehicle(t.type))
})
onBeforeUnmount(() => {
  clearInterval(zegar)
  sklepik.pociag = null
})
const naStacji = computed((): TrainInfo[] => {
  void tyk.value
  return [...world.trains.values()].filter(t => t.owner === ui.me?.id && stacjaPociagu(t)?.id === props.station)
})
</script>

<template>
  <Arkusz v-if="stacja" :tytul="tramwaje ? 'Tramwaje' : 'Kasa z taborem'" :podtytul="stacja.name">
    <template #gora>
      <Okaz v-if="wybrany && !uklad.ciasno" :key="wybrany.id" :v="wybrany" :station="station" :moje="moje" :na-stacji="naStacji" />
      <nav v-if="!tramwaje" class="zakladki dzialy" data-zakladki role="tablist" aria-label="Rodzaj taboru">
        <button v-for="[id, nazwa] in DZIALY" :key="id" type="button" role="tab" :aria-selected="dzial === id" @click="dzial = id">
          {{ nazwa }}
        </button>
      </nav>
      <div v-if="grupy.length > 1" class="grupy" role="group" :aria-label="tramwaje ? 'Miasto' : 'Przewoźnik'">
        <button type="button" :aria-pressed="grupa === null" @click="grupa = null">Wszystko</button>
        <button v-for="g in grupy" :key="g.id" type="button" :aria-pressed="grupa === g.id" @click="grupa = g.id">{{ g.nazwa }}</button>
      </div>
    </template>

    <ul ref="rolka" class="lista">
      <template v-for="(v, i) in lista" :key="v.id">
        <li v-if="naglowek(i)" class="grupa">{{ naglowek(i) }}</li>
        <li>
          <button
            type="button"
            class="wiersz"
            :class="{zamkniety: v.level > poziom}"
            :aria-pressed="wybrany?.id === v.id"
            @click="wskaz(v)"
          >
            <Model :pojazd="v" :szer="104" :wys="42" przytnij />
            <span class="nazwa">{{ v.name }} <small>{{ v.model ?? 'wynalazek' }}</small></span>
            <span v-if="v.level > poziom" class="poziom"><Ikona znak="klodka" /> poz. {{ v.level }}</span>
            <b v-else class="liczba" :class="{drogi: v.price > (ui.me?.money ?? 0)}">{{ v.price ? kwota(v.price) : 'gratis' }}</b>
          </button>
          <Okaz v-if="uklad.ciasno && wybrany?.id === v.id" class="wliscie" :v="v" :station="station" :moje="moje" :na-stacji="naStacji" />
        </li>
      </template>
    </ul>
  </Arkusz>
</template>

<style scoped>
.dzialy {
  flex: none;
  padding: 0 8px;
}

.grupy {
  display: flex;
  flex: none;
  gap: 4px 16px;
  overflow-x: auto;
  padding: 0 16px;
  border-bottom: 1px solid var(--linia);
  scrollbar-width: none;
}

.grupy button {
  flex: none;
  min-width: 44px;
  min-height: 44px;
  padding: 0;
  border: 0;
  border-bottom: 4px solid transparent;
  background: transparent;
  color: var(--szary);
  font: 680 19px/1 var(--napis);
}

.grupy button:hover {
  color: var(--druk);
}

.grupy button:focus-visible {
  outline-offset: -4px;
}

.grupy [aria-pressed='true'] {
  border-bottom-color: var(--czerwien);
  color: var(--druk);
}

.grupa {
  padding: 14px 0 5px;
  border-bottom: 2px solid var(--druk);
  font: 780 21px/1 var(--napis);
}

.wiersz {
  gap: 12px;
  margin: 0 -8px;
  width: calc(100% + 16px);
  padding: 5px 8px;
}

.wiersz[aria-pressed='true'],
.wiersz[aria-pressed='true']:hover {
  background: var(--papier-c);
  box-shadow: inset 5px 0 0 var(--czerwien);
}

.wiersz:focus-visible {
  outline-offset: -4px;
}

.nazwa {
  flex: 1;
  min-width: 0;
  font: 700 21px/1 var(--napis);
}

.nazwa small {
  display: block;
  overflow: hidden;
  margin-top: 2px;
  color: var(--szary);
  font: 500 17px/1.1 var(--napis);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wiersz b {
  font: 760 21px/1 var(--napis);
  white-space: nowrap;
}

.wiersz .drogi {
  color: var(--szary);
  font-weight: 600;
}

.poziom {
  --ikona: 14px;
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--szary);
  font: 650 19px/1 var(--napis);
  white-space: nowrap;
}

.zamkniety .model {
  opacity: 0.45;
  filter: grayscale(0.7);
}

.wliscie {
  margin: 0 -16px;
  border-bottom: 2px solid var(--druk);
}
</style>
