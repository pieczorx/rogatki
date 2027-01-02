<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {FIND_IDS, FINDS} from '../../../shared/finds.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import {taskLimit} from '../../../shared/limity.ts'
import type {Order, OrderKind} from '../../../shared/orders.ts'
import {RACE_MAX, RACE_MIN} from '../../../shared/races.ts'
import {sprawy} from '../../misje.ts'
import {bag, party} from '../../party.ts'
import {kluczZlecenia, prowadz} from '../../prowadzenie.ts'
import {act, actions, openPanel, serverNow, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bryla from '../Bryla.vue'
import type {NazwaBryly} from '../bryly.ts'
import Ikona from '../Ikona.vue'
import Pewne from '../Pewne.vue'
import Skarb from '../Skarb.vue'
import {liczba} from '../slowa.ts'
import Tor from '../Tor.vue'
import {uklad} from '../uklad.ts'
import Zdanie from '../Zdanie.ts'

/** Tablica ogłoszeń: u góry to, co już wzięte, a pod spodem kartki przypięte pinezkami */
const props = defineProps<{station?: number}>()

const ZNAKI: Record<OrderKind, NazwaBryly> = {
  goscie: 'ludzie',
  tesciowa: 'osoba',
  towar: 'towary',
  zbior: 'cel',
  ryby: 'wedka',
  zdjecia: 'album',
  kierowcy: 'przejazd',
  objazd: 'pociagi',
  wyprawa: 'mapa',
  kurier: 'zlecenie',
  wspolne: 'ludzie'
}
const skarb = (o: Order) => (o.group ? FIND_IDS.find(id => FINDS[id].group === o.group) : undefined)

/** Kto jeszcze nic nie woził, nie wie, że towar leży na peronie i że wagon ładuje się sam */
const skadTowar = (o: Order): string | null =>
  o.kind === 'towar' && o.place && !ui.me?.stats.towary
    ? o.goods && !o.until
      ? tr('Weź kartkę, a towar przywiozą na peron: {gdzie}. Do wagonu towarowego załaduje się sam.', {gdzie: o.place.name})
      : tr('Towar leży na peronie: {gdzie}. Stań tam wagonem towarowym, załaduje się sam.', {gdzie: o.place.name})
    : null

const oferty = ref<Order[] | null>(null)
const moje = computed(() => bag().orders)
const limit = computed(() => taskLimit(ui.me?.level ?? 1))
const pelno = computed(() => moje.value.length >= limit.value)
const stacja = computed(() => (props.station === undefined ? undefined : world.stations.get(props.station)))

async function wczytaj(): Promise<void> {
  if (props.station === undefined) return
  const wynik = await act({t: 'zlecenia', station: props.station})
  oferty.value = wynik?.orders ?? []
}
const wolne = computed(() => oferty.value?.filter(o => !moje.value.some(m => m.id === o.id)) ?? [])

async function wez(o: Order): Promise<void> {
  if (props.station !== undefined && (await act({t: 'wez-zlecenie', station: props.station, id: o.id}))) void wczytaj()
}

function pokaz(o: Order): void {
  prowadz(kluczZlecenia(o.id))
  actions.lookAt(o.place!.x, o.place!.y)
  if (uklad.ciasno) openPanel(null)
}

/** Mety w zasięgu nóg, od najbliższej */
const mety = computed(() => {
  const s = stacja.value
  if (!s || party.race) return []
  return [...world.stations.values()]
    .map(m => ({id: m.id, name: m.name, pol: Math.round(Math.hypot(m.x - s.x, m.y - s.y))}))
    .filter(m => m.pol >= RACE_MIN && m.pol <= RACE_MAX)
    .sort((a, b) => a.pol - b.pol)
    .slice(0, 3)
})
async function scigaj(id: number): Promise<void> {
  if (await act({t: 'wyscig', to: id})) openPanel(null)
}

const teraz = ref(serverNow())
let zegar = 0
onMounted(() => {
  void wczytaj()
  zegar = window.setInterval(() => (teraz.value = serverNow()), 1000)
})
onBeforeUnmount(() => clearInterval(zegar))
watch(() => props.station, wczytaj)

const czas = (ms: number): string => {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
</script>

<template>
  <Arkusz :tytul="tr('Zlecenia')" :podtytul="stacja?.name ?? tr('Wzięte {n} z {z}', {n: moje.length, z: limit})">
    <section v-if="moje.length" class="sekcja">
      <h3>{{ tr('Robię') }} <span class="cicho liczba">{{ tr('{n} z {z}', {n: moje.length, z: limit}) }}</span></h3>
      <ul>
        <li v-for="o in moje" :key="o.id" class="moje sciete" :class="{wybrana: kluczZlecenia(o.id) === sprawy.cel}">
          <Skarb v-if="skarb(o)" :find="skarb(o)" :wys="50" />
          <Bryla v-else :znak="ZNAKI[o.kind]" :wys="50" />
          <div class="co">
            <strong>{{ say(o.title) }}</strong>
            <span>{{ say(o.task) }}</span>
            <span v-if="skadTowar(o)" class="cicho">{{ skadTowar(o) }}</span>
            <Tor v-if="o.need > 1" :ile="o.done" :z="o.need" :opis="say(o.task)" />
            <span class="stan liczba">
              <span v-if="o.need > 1"
                ><Zdanie v-slot="{t}" :t="tr('[{n}] z {z}', {n: Math.round(o.done), z: Math.round(o.need)})"><b>{{ t }}</b></Zdanie></span
              >
              <span class="czas" :class="{malo: o.until - teraz < 60_000}"><Ikona znak="zegar" /> {{ czas(o.until - teraz) }}</span>
              <span>{{ liczba(o.reward) }} zł</span>
            </span>
            <button v-if="o.place" type="button" class="guzik prowadz" @click="pokaz(o)">
              <Ikona znak="strzalka" /> {{ tr('Prowadź') }}
            </button>
          </div>
          <Pewne class="oddaj" :opis="tr('Oddaj')" ikona="kosz" :pytanie="tr('Na pewno?')" @tak="act({t: 'porzuc-zlecenie', id: o.id})" />
        </li>
      </ul>
    </section>

    <section v-if="station !== undefined" class="sekcja tablica-korkowa">
      <p v-if="!oferty" class="cicho">{{ tr('Szukamy pinezek…') }}</p>
      <p v-else-if="!wolne.length" class="cicho">{{ tr('Pusto. Za chwilę ktoś coś przypnie.') }}</p>
      <TransitionGroup v-else tag="ul" name="kartka" class="kartki">
        <li v-for="(o, i) in wolne" :key="o.id" class="kartka" :class="`k${i % 3}`">
          <i class="pinezka" aria-hidden="true" />
          <Skarb v-if="skarb(o)" class="obraz" :find="skarb(o)" :wys="64" />
          <Bryla v-else class="obraz" :znak="ZNAKI[o.kind]" :wys="64" />
          <strong>{{ say(o.title) }}</strong>
          <span class="zadanie">{{ say(o.task) }}</span>
          <span v-if="skadTowar(o)" class="zadanie">{{ skadTowar(o) }}</span>
          <em v-else>{{ say(o.joke) }}</em>
          <span class="stopka liczba">
            <span><Ikona znak="zegar" /> {{ Math.round(o.time / 60_000) }} min</span>
            <b>{{ liczba(o.reward) }} zł</b>
          </span>
          <button type="button" class="guzik pelny" :disabled="pelno" :data-start="i === 0 || undefined" @click="wez(o)">
            {{ pelno ? tr('Ręce zajęte') : tr('Biorę') }}
          </button>
        </li>
      </TransitionGroup>
    </section>
    <section v-if="mety.length" class="sekcja">
      <h3>{{ tr('Wyścig na nogach') }}</h3>
      <div class="mety">
        <button v-for="m in mety" :key="m.id" type="button" class="guzik" @click="scigaj(m.id)">
          <Ikona znak="meta" /> {{ m.name }} <span class="cicho liczba">{{ m.pol * 10 }} m</span>
        </button>
      </div>
    </section>
    <p v-else-if="station === undefined && !moje.length" class="sekcja">{{ tr('Kartki z zadaniami wiszą na każdym przystanku.') }}</p>
  </Arkusz>
</template>

<style scoped>
.moje {
  --faza: 10px;
  display: grid;
  grid-template-columns: 50px 1fr auto;
  align-items: center;
  gap: 12px;
  padding: 9px 11px;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
}

.moje + .moje {
  margin-top: 9px;
}

.wybrana {
  box-shadow:
    inset 0 0 0 2.5px var(--zolty),
    0 3px 0 var(--zolty-c);
}

.prowadz {
  --ikona: 18px;
  justify-self: start;
  margin-top: 5px;
}

.co {
  display: grid;
  gap: 3px;
  min-width: 0;
  font-size: 15px;
  line-height: 1.2;
}

.co strong {
  font: 740 21px/1 var(--napis);
}

.stan {
  --ikona: 15px;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 14px;
  font: 680 18px/1.1 var(--napis);
}

.czas {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.malo {
  color: var(--czerwien-c);
}

.mety {
  display: grid;
  gap: 8px;
}

.mety .guzik {
  --ikona: 20px;
  justify-content: flex-start;
}

.mety .cicho {
  margin-left: auto;
}

/* Korek */
.tablica-korkowa {
  margin: 0 -16px -6px;
  padding: 18px 14px 20px;
  border: 0;
  background:
    var(--scianki) center / 100% 100%,
    #c08e58;
}

.tablica-korkowa .cicho {
  color: #3a2614;
}

.kartki {
  display: grid;
  gap: 18px;
}

.kartka {
  position: relative;
  display: grid;
  grid-template-columns: 64px 1fr;
  gap: 3px 14px;
  padding: 16px 14px 13px;
  background: #fffdf5;
  box-shadow: 0 8px 12px -5px rgb(58 34 12 / 0.55);
  rotate: -0.7deg;
}

.k1 {
  background: #fff3c4;
  rotate: 0.8deg;
}

.k2 {
  background: #e6f3fb;
  rotate: -0.3deg;
}

.pinezka {
  position: absolute;
  top: -7px;
  left: 50%;
  width: 18px;
  height: 18px;
  border-radius: 6px;
  corner-shape: bevel;
  background: linear-gradient(135deg, #ff8a76 40%, var(--czerwien-c) 0);
  box-shadow: 1px 5px 3px rgb(58 34 12 / 0.45);
}

.obraz {
  grid-row: 1 / 4;
  align-self: center;
}

.kartka strong {
  font: 760 24px/1 var(--napis);
}

.zadanie {
  font-weight: 600;
  line-height: 1.2;
}

em {
  color: var(--szary);
  font-size: 15px;
  line-height: 1.25;
}

.stopka {
  --ikona: 16px;
  display: flex;
  grid-column: 1 / -1;
  align-items: baseline;
  justify-content: space-between;
  margin-top: 6px;
  font: 680 19px/1 var(--napis);
}

.stopka span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.stopka b {
  font-size: 27px;
  font-weight: 800;
}

.kartka .guzik {
  grid-column: 1 / -1;
  margin-top: 5px;
}

.kartka-leave-active {
  position: absolute;
  transition:
    opacity 0.3s,
    translate 0.3s,
    rotate 0.3s;
}

.kartka-leave-to {
  opacity: 0;
  translate: 0 -40px;
  rotate: 8deg;
}

.kartka-move {
  transition: transform 0.3s;
}
</style>
