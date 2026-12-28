<script setup lang="ts">
import {computed, ref} from 'vue'
import type {Vehicle} from '../../../shared/catalog/types.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {locale, tr} from '../../../shared/i18n/tlumacz.ts'
import type {TrainInfo} from '../../../shared/protocol.ts'
import {act, openPanel} from '../../state.ts'
import {world} from '../../world.ts'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import Pasek from '../Pasek.vue'
import {sklepik} from '../sklepik.ts'
import {naKmh} from '../slowa.ts'
import {uklad} from '../uklad.ts'

/** Na niskim ekranie zdjęcie ustępuje liście, bo inaczej widać z niej jeden rząd */
const niski = matchMedia('(max-height: 860px)').matches

/** Oglądany pojazd: duże zdjęcie na szynach, żart, porównanie z moimi i bilet z ceną */
const props = defineProps<{v: Vehicle; station: number; /** Moje pojazdy, do kreski na paskach */ moje: Vehicle[]; naStacji: TrainInfo[]}>()

const wagon = computed(() => props.v.class === 'wagon' || props.v.class === 'towarowy')
const najlepszy = (co: (v: Vehicle) => number): number | null => {
  const te = props.moje.filter(m => m.class === props.v.class)
  return te.length ? Math.max(...te.map(co)) : null
}

const celId = ref<number | null>(sklepik.pociag)
const cel = computed(() => props.naStacji.find(t => t.id === celId.value) ?? props.naStacji[0])
const uciag = (t: TrainInfo): {jest: number; maks: number} => ({jest: t.cars.length - 1, maks: vehicle(t.cars[0]!.type).pull})
const powod = computed(() => {
  if (!wagon.value) return undefined
  if (!cel.value) return tr('żaden twój pociąg tu nie stoi')
  const {jest, maks} = uciag(cel.value)
  return maks === 0 ? tr('ten pojazd nie ciągnie wagonów') : jest >= maks ? tr('ten skład nie uciągnie więcej') : undefined
})
const bezDrutu = computed(() => {
  const s = world.stations.get(props.station)
  return s?.layer === 'rail' && props.v.traction === 'elektryczny' && !world.wire(s.x, s.y)
})

const KRAJE: Record<string, string> = {
  CZ: tr('Czechy'),
  SK: tr('Słowacja'),
  DE: tr('Niemcy'),
  UA: tr('Ukraina'),
  PT: tr('Portugalia'),
  IT: tr('Włochy'),
  AU: tr('Australia'),
  US: tr('USA'),
  TR: tr('Turcja'),
  HU: tr('Węgry'),
  AT: tr('Austria'),
  GB: tr('Wielka Brytania'),
  HK: tr('Hongkong'),
  FI: tr('Finlandia')
}
const skad = computed(() => {
  const {model, city, country} = props.v
  const miasto = city && city !== 'Rogatki' && tr(city)
  return [model ? tr(model) : tr('Istnieje tylko w Rogatkach'), miasto, country && KRAJE[country]].filter(Boolean).join(', ')
})

const czeka = ref(false)
async function kup(): Promise<void> {
  if (czeka.value) return
  czeka.value = true
  if (wagon.value) {
    if (cel.value) await act({t: 'kup-wagon', train: cel.value.id, vehicle: props.v.id})
  } else {
    const wynik = await act({t: 'kup-pociag', vehicle: props.v.id, station: props.station})
    if (wynik?.id !== undefined) openPanel({kind: 'pociag', id: wynik.id})
  }
  czeka.value = false
}
</script>

<template>
  <section class="okaz">
    <div class="wystawa niebo">
      <Model :pojazd="v" :szer="uklad.ciasno ? 330 : 396" :wys="uklad.ciasno ? 100 : niski ? 112 : 150" :opis="tr(v.name)" />
    </div>
    <!-- Na telefonie okaz rozwija się pod wierszem, który już ma nazwę i model -->
    <h3 v-if="!uklad.ciasno">{{ tr(v.name) }}</h3>
    <p v-if="!uklad.ciasno || skad !== v.model" class="skad">{{ skad }}</p>
    <p class="zart">{{ tr(v.joke) }}</p>
    <div class="paski">
      <Pasek :nazwa="tr('Prędkość')" :ile="v.speed" :maks="22" :moj="najlepszy(m => m.speed)" :napis="`${naKmh(v.speed)} km/h`" />
      <Pasek
        v-if="v.seats"
        :nazwa="tr('Miejsca', undefined, 'siedzące')"
        :ile="v.seats"
        :maks="60"
        :moj="najlepszy(m => m.seats)"
        :napis="tr('{n} {n|osoba|osoby|osób}', {n: v.seats})"
      />
      <Pasek v-if="v.cargo" :nazwa="tr('Ładunek')" :ile="v.cargo" :maks="60" :napis="tr('{n} {n|sztuka|sztuki|sztuk}', {n: v.cargo})" />
      <Pasek
        v-if="v.seats"
        :nazwa="tr('Wygoda')"
        :ile="v.comfort"
        :maks="2"
        :moj="najlepszy(m => m.comfort)"
        :napis="tr('bilet ×{ile}', {ile: v.comfort.toLocaleString(locale())})"
      />
      <Pasek
        v-if="v.class === 'lokomotywa'"
        :nazwa="tr('Uciąg')"
        :ile="v.pull"
        :maks="12"
        :moj="najlepszy(m => m.pull)"
        :napis="tr('{n} {n|wagon|wagony|wagonów}', {n: v.pull})"
      />
    </div>
    <p v-if="bezDrutu" class="uwaga"><Ikona znak="trakcja" /> {{ tr('Jeździ pod drutem, a na tym przystanku go nie ma') }}</p>
    <div v-if="wagon && naStacji.length > 1" class="rzad cele" role="group" :aria-label="tr('Do którego pociągu')">
      <button
        v-for="t in naStacji"
        :key="t.id"
        type="button"
        class="guzik"
        :class="{pelny: t.id === cel?.id}"
        :aria-pressed="t.id === cel?.id"
        @click="celId = t.id"
      >
        {{ t.name }} {{ uciag(t).jest }}/{{ uciag(t).maks }}
      </button>
    </div>
    <Bilet
      data-start
      :opis="wagon ? (cel ? tr('Doczep: {pociag}', {pociag: cel.name}) : tr('Doczep wagon')) : tr('Kup i postaw na torze')"
      :cena="v.price"
      :poziom="v.level"
      :powod="powod"
      :czeka="czeka"
      @kup="kup"
    />
  </section>
</template>

<style scoped>
.okaz {
  display: grid;
  flex: none;
  grid-template-columns: minmax(0, 1fr);
  gap: 3px;
  padding: 0 16px 15px;
}

/* Okaz stoi na torze, a tor idzie przez całą szerokość arkusza */
.wystawa {
  position: relative;
  display: grid;
  justify-items: center;
  margin: 0 -16px 10px;
  padding: 14px 0 20px;
}

.wystawa::before {
  position: absolute;
  inset: auto 0 0;
  height: 24px;
  background:
    linear-gradient(#cfd6e0, #cfd6e0) 0 1px / 100% 4px no-repeat,
    repeating-linear-gradient(90deg, #7c5838 0 13px, transparent 13px 26px) 0 5px / 100% 6px no-repeat,
    linear-gradient(#b7ab9b 0 12px, #8fb552 12px 20px, #7a9c46 20px);
  content: '';
}

.wystawa .model {
  position: relative;
}

h3 {
  font-size: 33px;
  font-weight: 820;
  line-height: 0.95;
}

.skad {
  color: var(--szary);
  font: 640 19px/1.1 var(--napis);
}

.zart {
  margin-top: 2px;
  font-size: 15px;
  line-height: 1.3;
}

.paski {
  margin: 5px 0 6px;
}

.uwaga {
  --ikona: 18px;
  margin-bottom: 6px;
}

.cele {
  margin-bottom: 6px;
}
</style>
