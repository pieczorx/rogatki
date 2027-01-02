<script setup lang="ts">
import {computed, onBeforeUnmount, ref} from 'vue'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import type {Vehicle} from '../../../shared/catalog/types.ts'
import {VEHICLE_LIST, vehicle} from '../../../shared/catalog/vehicles.ts'
import {CECHY} from '../../../shared/cechy.ts'
import {locale, msg, tr} from '../../../shared/i18n/tlumacz.ts'
import {countryName} from '../../../shared/kraje.ts'
import type {Kupno, Powod, TrainInfo} from '../../../shared/protocol.ts'
import {cenaPojazdu, dowoz} from '../../../shared/zajezdnie.ts'
import {zamiastCeny} from '../../bilet.ts'
import {act, actions, openPanel, toast, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import Pasek from '../Pasek.vue'
import Rzecz from '../Rzecz.vue'
import {prowadz} from '../drogowskaz.ts'
import {najblizszaZajezdnia} from '../lada.ts'
import KupNaLinie from '../pojazdy/KupNaLinie.vue'
import {sklepik} from '../sklepik.ts'
import {naKmh, zdanie} from '../slowa.ts'
import {uklad} from '../uklad.ts'
import {oWagonie} from '../wagony.ts'
import ZBiletem from '../ZBiletem.vue'

/** Na niskim ekranie zdjęcie ustępuje liście, bo inaczej widać z niej jeden rząd */
const niski = matchMedia('(max-height: 860px)').matches

/** Oglądany pojazd: duże zdjęcie na szynach, żart, porównanie z moimi i bilet z ceną */
const props = defineProps<{
  v: Vehicle
  station?: number
  /** Zajezdnia, w której się ogląda, zamiast przystanku */
  depot?: number
  /** Moje pojazdy, do kreski na paskach */
  moje: Vehicle[]
  naStacji: TrainInfo[]
}>()

const wagon = computed(() => props.v.class === 'wagon' || props.v.class === 'towarowy')
const najlepszy = (co: (v: Vehicle) => number): number | null => {
  const te = props.moje.filter(m => m.class === props.v.class)
  return te.length ? Math.max(...te.map(co)) : null
}

const rodzaj = computed(() => oWagonie(props.v))
/** Wagon pod jeden towar mieści więcej niż jakikolwiek mieszany */
const NAJWIECEJ_TOWARU = Math.max(...VEHICLE_LIST.map(v => v.cargo ?? 0))

const celId = ref<number | null>(sklepik.pociag)
const cel = computed(() => props.naStacji.find(t => t.id === celId.value) ?? props.naStacji[0])
const uciag = (t: TrainInfo): {jest: number; maks: number} => ({jest: t.cars.length - 1, maks: vehicle(t.cars[0]!.type).pull})
const powod = computed(() => {
  if (!wagon.value) return undefined
  if (!cel.value) return tr('żaden twój pociąg tu nie stoi')
  const {jest, maks} = uciag(cel.value)
  return maks === 0 ? tr('ten pojazd nie ciągnie wagonów') : jest >= maks ? tr('ten skład nie uciągnie więcej') : undefined
})
const przystanek = computed(() => (props.station === undefined ? undefined : world.stations.get(props.station)))
const trolejbus = computed(() => props.v.class === 'trolejbus')
const naUlicy = computed(() => trolejbus.value || props.v.class === 'autobus' || props.v.class === 'ciezarowka')

// --- Czy stąd pojedzie ---

/** Tyle razy pyta się o ulice, bo serwer liczy je na raty */
const PROB = 60
/** Co przeszkodzi temu pojazdowi na tym przystanku. Pyta się serwera, bo drut nad samym peronem to jeszcze nie drut nad całą linią. */
const uwagi = ref<Powod[]>([])
const RADY: Partial<Record<NonNullable<Powod['rada']>, string>> = {
  drut: tr('Powieś drut albo wybierz pojazd na ropę.'),
  siec: tr('Powieś druty albo wybierz autobus.')
}
let zamkniety = false
async function przymierz(station: number): Promise<void> {
  for (let raz = 0; raz < PROB && !zamkniety; raz++) {
    const wynik = await actions.act({t: 'przymierz', vehicle: props.v.id, station})
    if (!wynik.ok) return
    if (!wynik.pending) return void (uwagi.value = wynik.uwagi ?? [])
    await new Promise(dalej => setTimeout(dalej, 60))
  }
}
if (props.station !== undefined && !wagon.value) void przymierz(props.station)
onBeforeUnmount(() => (zamkniety = true))

// Ten sam pojazd taniej: w zajezdni nie płaci się za dowóz
const cena = computed(() => cenaPojazdu(props.v, props.depot !== undefined))
const doplata = computed(() => (props.depot === undefined ? dowoz(props.v) : 0))
const bliska = computed(() =>
  doplata.value && przystanek.value ? najblizszaZajezdnia(props.v, przystanek.value.x, przystanek.value.y) : null
)
function doZajezdni(): void {
  const b = bliska.value?.b
  if (!b) return
  const pol = buildingType(b.type).size / 2
  prowadz({id: b.id, type: b.type, x: b.x + pol, y: b.y + pol})
}

const skad = computed(() => {
  const {model, city, country} = props.v
  const miasto = city && city !== 'Wykolejka' && tr(city)
  return [
    model ? tr(model) : tr('Istnieje tylko w Wykolejce'),
    miasto,
    country && country !== 'PL' && countryName(country, locale(), 'short')
  ]
    .filter(Boolean)
    .join(', ')
})

// --- Kilka naraz i od razu na linię ---

const ile = ref(1)
const linia = ref<number | null>(null)
const kupno = ref<Kupno | null>(null)
/** Kto kupuje kilka sztuk, już wybrał, więc na niskim ekranie liczba i linia zajmują miejsce porównania */
const rozwiniete = ref(!niski || uklad.ciasno)
const bezPorownania = computed(() => niski && !uklad.ciasno && rozwiniete.value)
const wybranaLinia = computed(() => kupno.value?.linie.find(l => l.train === linia.value))
const razem = computed(() => ile.value * (cena.value + (wybranaLinia.value ? kupno.value!.najem : 0)))
const opisKupna = computed(() => {
  const l = wybranaLinia.value
  if (l?.linia) return tr('Kup {n} na linię {linia}', {n: ile.value, linia: l.linia})
  if (l) return tr('Kup {n} na tę linię', {n: ile.value})
  if (ile.value > 1) return tr('Kup {n} {n|sztukę|sztuki|sztuk}', {n: ile.value})
  if (uwagi.value.length) return tr('Kup mimo to')
  if (props.depot !== undefined) return tr('Kup i odbierz z placu')
  return naUlicy.value ? tr('Kup i postaw na ulicy') : tr('Kup i postaw na torze')
})

const czeka = ref(false)
async function kup(): Promise<void> {
  if (czeka.value) return
  czeka.value = true
  if (wagon.value) {
    if (cel.value) await act({t: 'kup-wagon', train: cel.value.id, vehicle: props.v.id})
  } else {
    const l = wybranaLinia.value
    const kilka = ile.value > 1 || l !== undefined
    const wynik = await act({
      t: 'kup-pociag',
      vehicle: props.v.id,
      station: props.station,
      depot: props.depot,
      ...(kilka && {ile: ile.value}),
      ...(l && {linia: l.train})
    })
    if (l && wynik)
      toast(
        ile.value > 1 ? msg('Kupione: {n}. Pierwszy już jedzie, reszta za nim.', {n: ile.value}) : msg('Nowy pojazd już jedzie.'),
        'dobrze'
      )
    if (wynik?.id !== undefined) openPanel(ile.value > 1 ? {kind: 'pociagi'} : {kind: 'pociag', id: wynik.id})
  }
  czeka.value = false
}
</script>

<template>
  <section class="okaz">
    <div class="wystawa niebo" :class="{ulica: naUlicy}">
      <Model
        :pojazd="v"
        :szer="uklad.ciasno ? 330 : 396"
        :wys="uklad.ciasno ? 100 : niski ? (doplata ? 84 : 112) : 150"
        :opis="tr(v.name)"
      />
    </div>
    <!-- Na telefonie okaz rozwija się pod wierszem, który już ma nazwę i model -->
    <h3 v-if="!uklad.ciasno">{{ tr(v.name) }}</h3>
    <p v-if="!uklad.ciasno || skad !== v.model" class="skad">{{ skad }}</p>
    <p v-if="!bezPorownania" class="zart">{{ tr(v.joke) }}</p>
    <div v-if="!bezPorownania" class="paski">
      <Pasek :nazwa="tr('Prędkość')" :ile="v.speed" :maks="22" :moj="najlepszy(m => m.speed)" :napis="`${naKmh(v.speed)} km/h`" />
      <Pasek
        v-if="v.seats"
        :nazwa="tr('Miejsca', undefined, 'siedzące')"
        :ile="v.seats"
        :maks="60"
        :moj="najlepszy(m => m.seats)"
        :napis="tr('{n} {n|osoba|osoby|osób}', {n: v.seats})"
      />
      <Pasek
        v-if="v.cargo"
        :nazwa="tr('Ładunek')"
        :ile="v.cargo"
        :maks="NAJWIECEJ_TOWARU"
        :moj="najlepszy(m => m.cargo ?? 0)"
        :napis="tr('{n} {n|sztuka|sztuki|sztuk}', {n: v.cargo})"
      />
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
        :maks="14"
        :moj="najlepszy(m => m.pull)"
        :napis="tr('{n} {n|wagon|wagony|wagonów}', {n: v.pull})"
      />
    </div>
    <p v-if="rodzaj" class="rodzaj">
      <Rzecz v-if="v.wozi" :towar="v.wozi" :wys="34" />
      <span><b>{{ rodzaj.co }}.</b> {{ rodzaj.opis }}</span>
    </p>
    <ul v-if="v.cechy?.length" class="cechy">
      <li v-for="c in v.cechy" :key="c"><b>{{ tr(CECHY[c].nazwa) }}.</b> {{ tr(CECHY[c].opis) }}</li>
    </ul>
    <div v-for="u in uwagi" :key="zdanie(u.text)" class="nie-pojedzie sciete" role="status">
      <Ikona znak="krzyk" />
      <p><b>{{ zdanie(u.text) }}.</b> {{ u.rada && RADY[u.rada] }}</p>
    </div>
    <p v-if="trolejbus && !uwagi.length" class="uwaga">
      <Ikona znak="siec" />
      {{
        v.bateria
          ? tr('Na baterii przejedzie bez drutów {n} {n|pole|pola|pól}', {n: v.bateria})
          : tr('Jeździ tylko tam, gdzie nad ulicą wiszą druty')
      }}
    </p>
    <p v-if="doplata" class="dowoz">
      <template v-if="bliska">
        {{ tr('W twojej zajezdni {cena:zl}, bo bez dowozu.', {cena: v.price}) }}
        <button type="button" class="prowadz" @click="doZajezdni">
          {{ tr('To {n} {n|pole|pola|pól} stąd', {n: Math.max(1, Math.round(bliska.far))}) }}
        </button>
      </template>
      <template v-else>{{ tr('W cenie jest dowóz: {ile:zl}. We własnej zajezdni kupisz bez niego.', {ile: doplata}) }}</template>
    </p>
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
    <KupNaLinie
      v-if="!wagon && v.price && !zamiastCeny('pojazd', v.id) && v.level <= (ui.me?.level ?? 1)"
      v-model:ile="ile"
      v-model:linia="linia"
      v-model:kupno="kupno"
      v-model:otwarte="rozwiniete"
      :v="v"
      :station="station"
      :depot="depot"
    />
    <ZBiletem v-if="zamiastCeny('pojazd', v.id)" data-start :rzecz="`pojazd:${v.id}`" :cena="cena" :poziom="v.level" />
    <Bilet
      v-else
      data-start
      :opis="wagon ? (cel ? tr('Doczep: {pociag}', {pociag: cel.name}) : tr('Doczep wagon')) : opisKupna"
      :cena="wagon ? cena : razem"
      :poziom="v.level"
      :powod="powod ?? (wybranaLinia && kupno?.zle ? tr('stąd tam nie dojedzie') : undefined)"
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

.cechy {
  display: grid;
  gap: 3px;
  margin: 0 0 5px;
  font-size: 15px;
  line-height: 1.25;
}

.cechy b,
.rodzaj b {
  font: 760 18px/1 var(--napis);
}

.rodzaj {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 7px;
  font-size: 15px;
  line-height: 1.25;
}

.dowoz {
  margin-bottom: 6px;
  font-size: 15px;
  line-height: 1.3;
}

.prowadz {
  min-height: 32px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--czerwien);
  font: 720 18px/1 var(--napis);
  text-decoration: underline;
  text-underline-offset: 3px;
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

/* Nie zabrania kupić, ale nie da się tego przeoczyć między paskami a ceną */
.nie-pojedzie {
  --faza: 9px;
  --ikona: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 7px;
  padding: 8px 12px 9px;
  background: #fdeccb;
  font-size: 15px;
  line-height: 1.25;
}

.nie-pojedzie .ikona {
  flex: none;
  color: var(--czerwien);
}

.nie-pojedzie b {
  font: 740 19px/1.1 var(--napis);
}

.cele {
  margin-bottom: 6px;
}
</style>
