<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {weatherIn} from '../../../shared/biomy.ts'
import {DAY_MS, hourAt, SEASON_MS, SEASON_NAMES, type Season, WEATHER_NAMES, yearAt} from '../../../shared/climate.ts'
import {EVENTS, planFor, poWszystkim, weatherNow} from '../../../shared/events.ts'
import {growsNow} from '../../../shared/finds.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {railState, troubleAt} from '../../../shared/seasons.ts'
import {auraAt, nadchodzi, opisOf, trwa as dzialaTu} from '../../../shared/skutki.ts'
import {party} from '../../party.ts'
import {actions, serverNow, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import {doMiejsca} from '../drogowskaz.ts'
import Ikona from '../Ikona.vue'
import Skarb from '../Skarb.vue'
import {godzina} from '../slowa.ts'

/** Kalendarz: cały rok na jednym pasku, dzisiejsze wydarzenie, pogoda na kilka godzin i to, co teraz rośnie */
const teraz = ref(serverNow())
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (teraz.value = serverNow()), 1000)))
onBeforeUnmount(() => clearInterval(zegar))

const doba = computed(() => Math.floor(teraz.value / DAY_MS))
const rok = computed(() => yearAt(teraz.value))
const pierwszy = computed(() => doba.value - (doba.value % 8))
const dni = computed(() =>
  Array.from({length: 8}, (_, i) => {
    const nr = pierwszy.value + i
    const plan = planFor(nr)
    return {nr, pora: yearAt((nr + 0.5) * DAY_MS).season, plan, dzis: nr === doba.value, minal: plan.until <= teraz.value}
  })
)
const czesc = computed(() => (teraz.value % DAY_MS) / DAY_MS)

const plan = computed(() => {
  const dzis = planFor(doba.value)
  return dzis.until > teraz.value ? dzis : planFor(doba.value + 1)
})
const trwa = computed(() => teraz.value >= plan.value.from)
const minut = (ms: number): string => (ms < 60_000 ? `${Math.max(1, Math.ceil(ms / 1000))} s` : `${Math.ceil(ms / 60_000)} min`)
const gdzie = computed(() => (party.event?.id === plan.value.id ? party.event : null))
/** Strajk mógł się skończyć przed czasem, bo ktoś przekonał ostatniego gołębia */
const koniec = computed(() => gdzie.value !== null && poWszystkim(gdzie.value))
const kiedy = computed(() =>
  koniec.value
    ? tr('po wszystkim')
    : trwa.value
      ? tr('jeszcze {czas}', {czas: minut(plan.value.until - teraz.value)})
      : tr('za {czas}', {czas: minut(plan.value.from - teraz.value)})
)
/** Kometa i zamieć są wszędzie, więc nie ma dokąd patrzeć */
const maMiejsce = computed(() => gdzie.value && !koniec.value && !['kometa', 'stulecia', 'punktualnie'].includes(plan.value.kind))

const HOUR = DAY_MS / 24
const prognoza = computed(() => {
  const start = Math.floor(teraz.value / (HOUR * 3)) * HOUR * 3
  return Array.from({length: 6}, (_, i) => {
    const t = i ? start + i * 3 * HOUR : teraz.value
    return {
      t,
      h: i ? godzina(Math.round(hourAt(t))) : tr('teraz'),
      znak: weatherIn(ui.land, weatherNow(t)).kind,
      noc: hourAt(t) > 20.5 || hourAt(t) < 5
    }
  })
})

const stopnie = computed(() => Math.round(auraAt(ui.land, teraz.value).temp))
const dziala = computed(() =>
  dzialaTu(ui.land, teraz.value)
    .slice(0, 4)
    .map(id => ({id, ...opisOf(id, ui.land, teraz.value)}))
)
/** Zapowiedź liczy kilkadziesiąt chwil naprzód, więc odświeża się co dziesięć sekund, a nie co sekundę */
const chwila = computed(() => Math.floor(teraz.value / 10_000) * 10_000)
const zapowiedz = computed(() => nadchodzi(ui.land, chwila.value).slice(0, 3))
const zaraz = computed(() =>
  zapowiedz.value.map(({id, at}) => ({id, za: minut(Math.max(1000, at - teraz.value)), ...opisOf(id, ui.land, at)}))
)

const TORY: Record<ReturnType<typeof troubleAt>, string> = {
  brak: tr('Tory wolne'),
  snieg: tr('Śnieg na torach'),
  zamiec: tr('Zamieć na torach'),
  stulecia: tr('Tory pod zaspą'),
  liscie: tr('Liście na torach'),
  'mokre-liscie': tr('Mokre liście na torach'),
  mgla: tr('Mgła na torach'),
  upal: tr('Szyny się rozszerzają')
}
const tory = computed(() => {
  const klopot = troubleAt(teraz.value)
  const {speed, brake} = railState(klopot, false)
  const skutki = [
    speed < 0.99 && tr('wolniej o {n}%', {n: Math.round((1 - speed) * 100)}),
    brake < 0.95 && tr('hamowanie dłuższe o {n}%', {n: Math.round((1 / brake - 1) * 100)})
  ]
  return {klopot, opis: TORY[klopot], skutek: skutki.filter(Boolean).join(', ')}
})
const rosnie = computed(() => growsNow(ui.land, teraz.value))
const zostalo = computed(() => minut(SEASON_MS - (teraz.value % SEASON_MS)))
const KOLOR: Record<Season, string> = {wiosna: '#a9dc74', lato: '#ffd24a', jesien: '#f0954a', zima: '#cfe4f6'}
</script>

<template>
  <Arkusz :tytul="tr(SEASON_NAMES[rok.season])" :podtytul="tr('Jeszcze {czas}', {czas: zostalo})">
    <section class="sekcja">
      <ol class="rok" :style="{'--teraz': (doba - pierwszy + czesc) / 8}">
        <li
          v-for="d in dni"
          :key="d.nr"
          :class="{dzis: d.dzis, minal: d.minal && !d.dzis}"
          :style="{background: KOLOR[d.pora]}"
          :title="tr(EVENTS[d.plan.kind].name)"
        >
          <Ikona :znak="d.plan.kind" :opis="tr(EVENTS[d.plan.kind].name)" />
        </li>
      </ol>
    </section>

    <section class="sekcja wydarzenie" :class="{trwa}">
      <span class="znak sciete"><Ikona :znak="plan.kind" /></span>
      <div>
        <h3>{{ tr(EVENTS[plan.kind].name) }} <span class="kiedy liczba">{{ kiedy }}</span></h3>
        <p v-if="koniec">{{ tr('Gołębie dostały okruszki i zwolniły tory.') }}</p>
        <p v-else-if="maMiejsce">{{ gdzie!.place }}. {{ tr(EVENTS[plan.kind].what) }}.</p>
        <p v-else>{{ tr(EVENTS[plan.kind].what) }}.</p>
        <div v-if="maMiejsce && ui.me" class="droga">
          <button type="button" class="guzik pelny" data-start @click="doMiejsca(gdzie!.x + 0.5, gdzie!.y + 0.5, gdzie!.place)">
            <Ikona znak="strzalka" /> {{ tr('Prowadź') }}
          </button>
          <button type="button" class="guzik" @click="actions.lookAt(gdzie!.x, gdzie!.y)"><Ikona znak="oko" /> {{ tr('Pokaż') }}</button>
        </div>
      </div>
    </section>

    <section class="sekcja">
      <h3 class="naglowek">{{ tr('Co robi pogoda') }} <span class="liczba">{{ stopnie }}°</span></h3>
      <ul class="zjawiska">
        <li v-for="z in dziala" :key="z.id">
          <span class="kafel sciete"><Ikona :znak="z.ikona" /></span>
          <p><b>{{ tr(z.nazwa) }}</b> {{ tr(z.zdanie) }}</p>
        </li>
        <li v-if="!dziala.length" class="nic">{{ tr('Pogoda nikomu nie przeszkadza. Rzadki widok.') }}</li>
        <li v-for="z in zaraz" :key="z.id" class="zaraz">
          <span class="kafel sciete"><Ikona :znak="z.ikona" /></span>
          <p>
            <b>{{ tr(z.nazwa) }}</b> <span class="kiedy liczba">{{ tr('za {czas}', {czas: z.za}) }}</span><br />
            {{ tr(z.szansa ?? z.zdanie) }}
          </p>
        </li>
      </ul>
    </section>

    <section class="sekcja">
      <ol class="prognoza">
        <li v-for="p in prognoza" :key="p.t" :class="{noc: p.noc}">
          <span class="liczba">{{ p.h }}</span>
          <Ikona :znak="p.znak === 'slonce' && p.noc ? 'ksiezyc' : p.znak" :opis="tr(WEATHER_NAMES[p.znak])" />
        </li>
      </ol>
      <p class="tory" :class="{klopot: tory.klopot !== 'brak'}">
        <Ikona znak="tory" /> <b>{{ tory.opis }}</b> <span v-if="tory.skutek">{{ tory.skutek }}</span>
      </p>
    </section>

    <section v-if="rosnie.length" class="sekcja">
      <h3>{{ tr('Do znalezienia') }}</h3>
      <div class="rosnie"><Skarb v-for="id in rosnie" :key="id" :find="id" :wys="54" /></div>
    </section>
  </Arkusz>
</template>

<style scoped>
.rok {
  position: relative;
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 3px;
  padding-bottom: 14px;
}

.rok li {
  --ikona: 24px;
  display: grid;
  place-items: center;
  height: 50px;
  color: #3a3220;
}

.rok li:first-child {
  border-radius: 10px 0 0 10px;
  corner-shape: bevel;
}

.rok li:last-child {
  border-radius: 0 10px 10px 0;
  corner-shape: bevel;
}

.minal {
  opacity: 0.45;
}

.dzis {
  box-shadow: inset 0 0 0 3px var(--granat);
}

/* Wskazówka przesuwa się po roku co sekundę */
.rok::after {
  position: absolute;
  bottom: 0;
  left: calc(var(--teraz) * 100% - 8px);
  width: 16px;
  height: 12px;
  background: var(--czerwien);
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
  content: '';
}

.wydarzenie {
  display: grid;
  grid-template-columns: 66px 1fr;
  gap: 14px;
}

.znak {
  --faza: 14px;
  --ikona: 38px;
  display: grid;
  place-items: center;
  height: 66px;
  background: var(--papier-c);
  color: var(--granat);
}

.trwa .znak {
  background: var(--zolty);
  box-shadow: 0 4px 0 var(--zolty-c);
  animation: dysz 1.6s ease-in-out infinite;
}

@keyframes dysz {
  50% {
    scale: 1.07;
    rotate: -3deg;
  }
}

.wydarzenie h3 {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0 10px;
  font-size: 27px;
}

.kiedy {
  color: var(--szary);
  font: 680 19px/1 var(--napis);
}

.trwa .kiedy {
  color: var(--czerwien-c);
}

.wydarzenie .guzik {
  --ikona: 20px;
}

.droga {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.naglowek {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.zjawiska {
  display: grid;
  gap: 9px;
  margin-top: 8px;
}

.zjawiska li {
  --ikona: 25px;
  display: grid;
  grid-template-columns: 44px 1fr;
  gap: 11px;
  align-items: center;
  font-size: 16px;
  line-height: 1.28;
}

.zjawiska .nic {
  display: block;
  color: var(--szary);
}

.kafel {
  --faza: 9px;
  display: grid;
  place-items: center;
  height: 44px;
  background: var(--granat);
  color: #fff;
}

/* To, co dopiero idzie, jest jaśniejsze i ma zegarek */
.zaraz .kafel {
  background: var(--papier-c);
  color: var(--granat);
}

.zjawiska b {
  font: 740 20px/1.1 var(--napis);
}

.zjawiska .kiedy {
  color: var(--czerwien-c);
}

.prognoza {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 4px;
}

.prognoza li {
  --ikona: 32px;
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 8px 2px 9px;
  border-radius: 7px;
  corner-shape: bevel;
  background: #d8eef7;
  color: #2f6c93;
  font: 680 17px/1 var(--napis);
}

.prognoza .noc {
  background: #24386b;
  color: #d9e4ff;
}

.tory {
  --ikona: 20px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 9px;
  margin-top: 12px;
  font-size: 15px;
}

.tory b {
  font: 720 20px/1.1 var(--napis);
}

.klopot b {
  color: var(--czerwien-c);
}

.rosnie {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
}
</style>
