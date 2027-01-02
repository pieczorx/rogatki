<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {stopTypeOf} from '../../../shared/catalog/przystanki.ts'
import type {Vehicle, VehicleClass} from '../../../shared/catalog/types.ts'
import {VEHICLE_LIST, vehicle} from '../../../shared/catalog/vehicles.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {TrainInfo} from '../../../shared/protocol.ts'
import {polaRampy} from '../../../shared/transport.ts'
import {cenaPojazdu} from '../../../shared/zajezdnie.ts'
import {stacjaPociagu} from '../../ahead.ts'
import {bezBiletu, zBiletem} from '../../bilet.ts'
import {ui} from '../../state.ts'
import {wPromieniu} from '../../transport.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {lada} from '../lada.ts'
import {stronaSwiata, STRONY} from '../polki.ts'
import {mojePociagi} from '../pamiec.ts'
import Rzecz from '../Rzecz.vue'
import {sklepik} from '../sklepik.ts'
import {kwota} from '../slowa.ts'
import {nazwaTowaru} from '../surowce.ts'
import {uklad} from '../uklad.ts'
import {type Grupa, grupaWagonu, grupyWagonow} from '../wagony.ts'
import WyborGrupy from '../WyborGrupy.vue'
import ZnakBiletu from '../ZnakBiletu.vue'
import Okaz from './Okaz.vue'

const props = defineProps<{station?: number; depot?: number}>()

const gdzie = computed(() => lada(props.station, props.depot))
const klasy = computed(() => gdzie.value?.klasy ?? [])
const tramwaje = computed(() => klasy.value.includes('tramwaj'))
const autobusy = computed(() => klasy.value.includes('autobus') || ciezarowki.value)
/** Sama rampa przy ulicy: nic poza ciężarówkami */
const ciezarowki = computed(() => klasy.value[0] === 'ciezarowka')

const DZIALY: readonly (readonly [VehicleClass, string])[] = [
  ['zespol', tr('Składy')],
  ['lokomotywa', tr('Lokomotywy')],
  ['wagon', tr('Wagony')],
  ['towarowy', tr('Towarowe')],
  ['autobus', tr('Autobusy')],
  ['trolejbus', tr('Trolejbusy')],
  ['ciezarowka', tr('Ciężarówki')]
]
/** Moje zakłady przy tej stacji: kto przyszedł po pociąg spod kopalni, temu wagony towarowe pokazują się pierwsze */
const zaklady = computed(() => {
  const s = props.station === undefined ? undefined : world.stations.get(props.station)
  // Także te, których jeszcze nikt nie podłączył: wagon kupuje się nieraz przed tragarzami
  return s
    ? wPromieniu(polaRampy(s), s.id, stopTypeOf(s).morski).flatMap(({b}) => (b && b.owner === ui.me?.id ? [buildingType(b.type)] : []))
    : []
})
const wozi = computed(() => [...new Set(zaklady.value.flatMap(b => b.makes ?? []))])
const TOWAROWE: readonly VehicleClass[] = ['towarowy', 'ciezarowka']
const dzialy = computed(() => {
  const sa = DZIALY.filter(([id]) => klasy.value.includes(id))
  return wozi.value.length ? sa.toSorted((a, b) => Number(TOWAROWE.includes(b[0])) - Number(TOWAROWE.includes(a[0]))) : sa
})
const FIRMY: readonly (readonly [string, string])[] = [
  ['polregio', 'Polregio'],
  ['regionalne', tr('Regionalne')],
  ['intercity', tr('Dalekobieżne')],
  ['muzeum', tr('Muzeum')],
  ['towarowe', tr('Towarowe')],
  ['', tr('Wynalazki')]
]

const dzial = ref<VehicleClass>(
  [sklepik.dzial, sklepik.pociag === null ? null : 'wagon', wozi.value.length ? dzialy.value[0]?.[0] : null].find(
    (id): id is VehicleClass => !!id && klasy.value.includes(id as VehicleClass)
  ) ??
    klasy.value[0] ??
    'zespol'
)
const grupa = ref<string | null>(null)
const poziom = computed(() => ui.me?.level ?? 1)

const zDzialu = computed(() => VEHICLE_LIST.filter(v => v.class === (tramwaje.value ? 'tramwaj' : dzial.value)))
const klucz = (v: Vehicle): string =>
  v.class === 'towarowy' ? grupaWagonu(v) : tramwaje.value ? (v.city ?? 'Inne') : autobusy.value ? stronaSwiata(v) : (v.operator ?? '')
const cena = (v: Vehicle): number => cenaPojazdu(v, props.depot !== undefined)

/** Polregio i Łódź mają w tej grze pierwszeństwo. Dalej Polska, a zagranica na końcu. */
const grupy = computed((): Grupa[] => {
  // Wagony na towar spod tego przystanku stoją pierwsze
  if (dzial.value === 'towarowy') return grupyWagonow(zDzialu.value, wozi.value)
  const sa = new Set(zDzialu.value.map(klucz))
  if (autobusy.value) return STRONY.filter(([id]) => sa.has(id)).map(([id, nazwa]) => ({id, nazwa}))
  if (!tramwaje.value) return FIRMY.filter(([id]) => sa.has(id)).map(([id, nazwa]) => ({id, nazwa}))
  const kraj = new Map(zDzialu.value.map(v => [klucz(v), v.country ?? 'PL']))
  return [...sa]
    .sort((a, b) => Number(b === 'Łódź') - Number(a === 'Łódź') || Number(kraj.get(b) === 'PL') - Number(kraj.get(a) === 'PL'))
    .map(id => ({id, nazwa: tr(id)}))
})
const lista = computed(() => {
  const kolej = new Map(grupy.value.map((g, i) => [g.id, i]))
  return zDzialu.value
    .filter(v => grupa.value === null || klucz(v) === grupa.value)
    .toSorted((a, b) => (kolej.get(klucz(a)) ?? 99) - (kolej.get(klucz(b)) ?? 99) || a.level - b.level || a.price - b.price)
})
const naglowek = (i: number): Grupa | null => {
  const v = lista.value[i]!
  const nowa = grupa.value === null && (i === 0 || klucz(lista.value[i - 1]!) !== klucz(v))
  return nowa ? (grupy.value.find(g => g.id === klucz(v)) ?? null) : null
}

/** Bez drutów nad przystankiem lepiej zacząć od trolejbusu z baterią, a na torze od pojazdu na ropę */
const bezPradu = computed(() => {
  const s = props.station === undefined ? undefined : world.stations.get(props.station)
  return (s?.layer === 'bus' && !world.siec(s.x, s.y)) || (s?.layer === 'rail' && !world.wire(s.x, s.y))
})
const stanie = (v: Vehicle): boolean =>
  bezPradu.value && !v.bateria && (v.class === 'trolejbus' || (v.traction === 'elektryczny' && v.class !== 'tramwaj'))
const wybrany = ref<Vehicle | null>(null)
/** Zaczynamy od czegoś, co można mieć od razu: najdroższe z tych, na które wystarcza poziom i pieniądze */
function dobierz(): void {
  const wszystkie = lista.value.filter(v => v.price > 0)
  // Kto przyszedł spod kopalni, ten ogląda najpierw wagon na jej towar
  const pierwsza = grupa.value === null && dzial.value === 'towarowy' ? grupy.value[0]?.id : undefined
  const naSprzedaz = pierwsza === undefined ? wszystkie : wszystkie.filter(v => klucz(v) === pierwsza)
  const otwarte = naSprzedaz
    .filter(v => v.level <= poziom.value && !bezBiletu('pojazd', v.id) && !stanie(v))
    .toSorted((a, b) => a.price - b.price)
  // Bez pieniędzy pokazujemy najtańszy cel do uzbierania, a nie zamknięty na kłódkę
  wybrany.value = otwarte.findLast(v => cena(v) <= (ui.me?.money ?? 0)) ?? otwarte[0] ?? naSprzedaz[0] ?? lista.value[0] ?? null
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
watch(klasy, all => all.includes(dzial.value) || (dzial.value = all[0] ?? 'zespol'))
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
  sklepik.dzial = null
})
const naStacji = computed((): TrainInfo[] => {
  void tyk.value
  return [...world.trains.values()].filter(
    t => t.owner === ui.me?.id && props.station !== undefined && stacjaPociagu(t)?.id === props.station
  )
})
/** Mój skład, który tu stoi i pociągnie jeszcze jeden wagon */
const ciagnie = computed(() => naStacji.value.find(t => t.cars.length - 1 < vehicle(t.cars[0]!.type).pull))
</script>

<template>
  <Arkusz
    v-if="gdzie"
    :tytul="tramwaje ? tr('Tramwaje') : ciezarowki ? tr('Plac z ciężarówkami') : autobusy ? tr('Salon z rozkładem') : tr('Kasa z taborem')"
    :podtytul="gdzie.nazwa"
  >
    <template #gora>
      <Okaz
        v-if="wybrany && !uklad.ciasno"
        :key="wybrany.id"
        :v="wybrany"
        :station="station"
        :depot="depot"
        :moje="moje"
        :na-stacji="naStacji"
      />
      <nav v-if="dzialy.length > 1" class="zakladki dzialy" data-zakladki role="tablist" :aria-label="tr('Rodzaj taboru')">
        <button
          v-for="[id, nazwa] in dzialy"
          :key="id"
          type="button"
          role="tab"
          :data-karta="id"
          :aria-selected="dzial === id"
          @click="dzial = id"
        >
          {{ nazwa }}
        </button>
      </nav>
      <p v-if="dzial === 'towarowy'" class="podpowiedz">
        <Rzecz v-for="g in wozi" :key="g" :towar="g" :wys="30" :opis="nazwaTowaru(g)" />
        <span>{{ ciagnie ? tr('Towar z rampy wsiada do wagonu sam.') : tr('Wagon musi mieć lokomotywę.') }}</span>
        <button v-if="!ciagnie" type="button" class="guzik" @click="dzial = 'lokomotywa'">{{ tr('Pokaż lokomotywy') }}</button>
      </p>
      <WyborGrupy
        v-if="grupy.length > 1"
        v-model="grupa"
        wszystko
        :grupy="grupy"
        :opis="
          dzial === 'towarowy'
            ? tr('Na jaki towar')
            : tramwaje
              ? tr('Miasto', undefined, 'tramwaje')
              : autobusy
                ? tr('Skąd jest')
                : tr('Przewoźnik')
        "
      />
    </template>

    <ul ref="rolka" class="lista">
      <template v-for="(v, i) in lista" :key="v.id">
        <li v-if="naglowek(i)" class="grupa caly">
          <Rzecz v-if="naglowek(i)!.towar" :towar="naglowek(i)!.towar!" :wys="30" /> {{ naglowek(i)!.nazwa }}
        </li>
        <li>
          <button
            type="button"
            class="karta"
            :class="{zamkniety: v.level > poziom || bezBiletu('pojazd', v.id)}"
            :aria-pressed="wybrany?.id === v.id"
            @click="wskaz(v)"
          >
            <ZnakBiletu v-if="zBiletem('pojazd', v.id)" polka="pojazd" :id="v.id" />
            <Model :pojazd="v" :szer="172" :wys="66" przytnij />
            <span class="nazwa">{{ tr(v.name) }}</span>
            <span v-if="v.level > poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poz. {n}', {n: v.level}) }}</span>
            <b v-else class="liczba" :class="{drogi: cena(v) > (ui.me?.money ?? 0)}">{{ v.price ? kwota(cena(v)) : tr('gratis') }}</b>
          </button>
        </li>
        <li v-if="uklad.ciasno && wybrany?.id === v.id" class="caly">
          <Okaz class="wliscie" :v="v" :station="station" :depot="depot" :moje="moje" :na-stacji="naStacji" />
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

/* Półka z modelami: dwa w rzędzie, a rozwinięty okaz zajmuje cały rząd */
.lista {
  display: grid;
  grid-auto-flow: dense;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 10px;
  padding-bottom: 14px;
}

.caly {
  grid-column: 1 / -1;
}

.podpowiedz {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 3px 16px;
  background: #fdeccb;
  font: 660 19px/1.1 var(--napis);
}

.podpowiedz span {
  flex: 1;
}

.grupa {
  display: flex;
  align-items: center;
  gap: 7px;
  padding-top: 10px;
  font: 790 22px/1 var(--napis);
}

.karta {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 6px 8px;
  width: 100%;
  height: 100%;
  padding: 7px 11px 9px;
  border: 0;
  border-radius: 11px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  text-align: left;
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.12s;
}

.karta .model {
  grid-column: 1 / -1;
  justify-self: center;
  transition: translate 0.4s var(--sprezyna);
}

.karta:hover {
  translate: 0 -2px;
  box-shadow: 0 6px 0 var(--linia);
}

/* Wjeżdża kawałek dalej, jakby ktoś zwolnił hamulec */
.karta:hover .model {
  translate: 7px 0;
}

.karta:active {
  translate: 0 3px;
  box-shadow: 0 1px 0 var(--linia);
  transition-duration: 0.05s;
}

.karta[aria-pressed='true'] {
  background: var(--zolty);
  box-shadow: 0 4px 0 var(--zolty-c);
}

.karta:focus-visible {
  outline-offset: -4px;
}

.nazwa {
  font: 730 20px/0.98 var(--napis);
}

.karta b {
  font: 790 20px/1 var(--napis);
  white-space: nowrap;
}

.karta .drogi {
  color: var(--szary);
}

.karta[aria-pressed='true'] .drogi {
  color: inherit;
}

.poziom {
  --ikona: 13px;
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--szary);
  font: 680 18px/1 var(--napis);
  white-space: nowrap;
}

.karta[aria-pressed='true'] .poziom {
  color: var(--druk);
}

.zamkniety .model {
  opacity: 0.55;
  filter: grayscale(0.75);
}

.wliscie {
  margin: 0 -16px;
  background: var(--papier-c);
}
</style>
