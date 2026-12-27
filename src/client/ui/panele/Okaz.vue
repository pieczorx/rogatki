<script setup lang="ts">
import {computed, ref} from 'vue'
import type {Vehicle} from '../../../shared/catalog/types.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import type {TrainInfo} from '../../../shared/protocol.ts'
import {act, openPanel} from '../../state.ts'
import {world} from '../../world.ts'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import Pasek from '../Pasek.vue'
import {sklepik} from '../sklepik.ts'
import {ile, naKmh} from '../slowa.ts'
import {uklad} from '../uklad.ts'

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
  if (!cel.value) return 'żaden twój pociąg tu nie stoi'
  const {jest, maks} = uciag(cel.value)
  return maks === 0 ? 'ten pojazd nie ciągnie wagonów' : jest >= maks ? 'ten skład nie uciągnie więcej' : undefined
})
const bezDrutu = computed(() => {
  const s = world.stations.get(props.station)
  return s?.layer === 'rail' && props.v.traction === 'elektryczny' && !world.wire(s.x, s.y)
})

const KRAJE: Record<string, string> = {
  CZ: 'Czechy',
  SK: 'Słowacja',
  DE: 'Niemcy',
  UA: 'Ukraina',
  PT: 'Portugalia',
  IT: 'Włochy',
  AU: 'Australia',
  US: 'USA',
  TR: 'Turcja',
  HU: 'Węgry',
  AT: 'Austria',
  GB: 'Wielka Brytania',
  HK: 'Hongkong',
  FI: 'Finlandia'
}
const skad = computed(() => {
  const {model, city, country} = props.v
  return [model ?? 'Istnieje tylko w Rogatkach', city !== 'Rogatki' && city, country && KRAJE[country]].filter(Boolean).join(', ')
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
    <div class="obraz"><Model :pojazd="v" :szer="uklad.ciasno ? 340 : 400" :wys="uklad.ciasno ? 96 : 138" :opis="v.name" /></div>
    <!-- Na telefonie okaz rozwija się pod wierszem, który już ma nazwę i model -->
    <h3 v-if="!uklad.ciasno">{{ v.name }}</h3>
    <p v-if="!uklad.ciasno || skad !== v.model" class="skad">{{ skad }}</p>
    <p class="zart">{{ v.joke }}</p>
    <div class="paski">
      <Pasek nazwa="Prędkość" :ile="v.speed" :maks="14" :moj="najlepszy(m => m.speed)" :napis="`${naKmh(v.speed)} km/h`" />
      <Pasek
        v-if="v.seats"
        nazwa="Miejsca"
        :ile="v.seats"
        :maks="60"
        :moj="najlepszy(m => m.seats)"
        :napis="ile(v.seats, 'osoba', 'osoby', 'osób')"
      />
      <Pasek v-if="v.cargo" nazwa="Ładunek" :ile="v.cargo" :maks="60" :napis="ile(v.cargo, 'sztuka', 'sztuki', 'sztuk')" />
      <Pasek
        v-if="v.seats"
        nazwa="Wygoda"
        :ile="v.comfort"
        :maks="2"
        :moj="najlepszy(m => m.comfort)"
        :napis="`bilet ×${v.comfort.toLocaleString('pl-PL')}`"
      />
      <Pasek
        v-if="v.class === 'lokomotywa'"
        nazwa="Uciąg"
        :ile="v.pull"
        :maks="12"
        :moj="najlepszy(m => m.pull)"
        :napis="ile(v.pull, 'wagon', 'wagony', 'wagonów')"
      />
    </div>
    <p v-if="bezDrutu" class="uwaga"><Ikona znak="trakcja" /> Jeździ pod drutem, a na tej stacji go nie ma</p>
    <div v-if="wagon && naStacji.length > 1" class="rzad cele" role="group" aria-label="Do którego pociągu">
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
      :opis="wagon ? (cel ? `Doczep: ${cel.name}` : 'Doczep wagon') : 'Kup i postaw na torze'"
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
  gap: 4px;
  padding: 10px 16px 14px;
}

/* Okaz stoi na torze, a tor idzie przez całą szerokość arkusza */
.obraz {
  display: grid;
  justify-items: center;
  margin: 0 -16px 8px;
  padding-bottom: 8px;
  background:
    linear-gradient(var(--druk), var(--druk)) 0 calc(100% - 5px) / 100% 3px no-repeat,
    repeating-linear-gradient(90deg, #0000 0 8px, #8a7a68 8px 20px) bottom / 100% 5px no-repeat;
}

h3 {
  font-size: 32px;
  line-height: 0.95;
}

.skad {
  color: var(--szary);
  font: 620 19px/1.1 var(--napis);
}

.zart {
  margin-top: 2px;
  font-size: 15px;
  line-height: 1.3;
}

.paski {
  margin: 6px 0;
}

.uwaga {
  --ikona: 18px;
  margin-bottom: 6px;
}

.cele {
  margin-bottom: 6px;
}
</style>
