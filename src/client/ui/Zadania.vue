<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {EVENTS, NOTICE_MS, PIGEONS, poWszystkim} from '../../shared/events.ts'
import {naStarcie} from '../../shared/goals.ts'
import {locale, say, tr} from '../../shared/i18n/tlumacz.ts'
import {howLong, LEAD_MS, OFFER_MS} from '../../shared/miasta.ts'
import {krokTeraz, type Misja} from '../../shared/misje.ts'
import type {Order} from '../../shared/orders.ts'
import {celMisji, cieplo, kluczMisji, postepKroku, propozycje, sprawy, trescKroku, trwajace} from '../misje.ts'
import {bag, myRace, party} from '../party.ts'
import {kluczZlecenia, prowadz} from '../prowadzenie.ts'
import {profile} from '../profile.ts'
import {act, actions, openPanel, serverNow, ui} from '../state.ts'
import {trop} from '../trop.ts'
import {world} from '../world.ts'
import Flaga from './Flaga.vue'
import Ikona from './Ikona.vue'
import {WYGLAD, ZLECENIE} from './misje.ts'
import {mojeMiejsce} from './pamiec.ts'
import {kwota, odleglosc} from './slowa.ts'
import {uklad} from './uklad.ts'

/**
 * Wąskie paski pod głównym celem, każdy z postępem w tle. Misje, zlecenia i wydarzenia są podpisane jako poboczne, a nagłówek
 * je zwija: zwinięte zostawiają na oczach tylko tę sprawę, do której prowadzi strzałka.
 */
const teraz = ref(serverNow())
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (teraz.value = serverNow()), 200)))
onBeforeUnmount(() => clearInterval(zegar))

const DZIESIATE = new Intl.NumberFormat(locale(), {minimumFractionDigits: 1, maximumFractionDigits: 1})
const sekundy = (ms: number): string => {
  const s = Math.max(0, ms) / 1000
  return s < 60 ? DZIESIATE.format(s) : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}
const minuty = (ms: number): string => {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const wyscig = computed(() => {
  const r = party.race
  if (!r) return null
  const start = r.start - teraz.value
  const lista = r.runners.toSorted(
    (a, b) => (a.time === null || a.time < 0 ? 1e12 : a.time) - (b.time === null || b.time < 0 ? 1e12 : b.time)
  )
  return {r, start, moj: myRace() !== null, lista, koniec: r.runners.every(o => o.time !== null)}
})

const wydarzenie = computed(() => {
  const e = party.event
  // Po ostatnim gołębiu pasek odliczał jeszcze parę minut do końca strajku, którego nikt nie mógł już znaleźć
  if (!e || teraz.value >= e.until || teraz.value < e.from - NOTICE_MS || poWszystkim(e)) return null
  const {x, y} = mojeMiejsce()
  const ptaki = e.kind === 'golebie' && teraz.value >= e.from ? PIGEONS - (e.left ?? 0) : null
  return {
    e,
    ptaki,
    trwa: teraz.value >= e.from,
    czesc: ptaki === null ? (teraz.value - e.from) / (e.until - e.from) : ptaki / PIGEONS,
    gdzie: ptaki === null ? '' : odleglosc(Math.hypot(e.x - x, e.y - y))
  }
})
const ZNAKI: Record<string, string> = {
  zbior: 'zbierz',
  ryby: 'ryba',
  zdjecia: 'aparat',
  kierowcy: 'krzyk',
  wyprawa: 'mapa',
  kurier: 'zlecenia',
  towar: 'sklep'
}

const CIEPLO = [tr('zimno'), tr('letnio'), tr('ciepło'), tr('gorąco!')]
const misje = computed(() => {
  const {x, y} = teraz.value ? mojeMiejsce() : {x: 0, y: 0}
  return trwajace().map(m => {
    const k = krokTeraz(m)!
    const cel = celMisji(m, x, y)
    const wKole = !!cel?.szuka && cel.far <= cel.r
    return {
      co: 'misja' as const,
      klucz: kluczMisji(m.id),
      m,
      k,
      tresc: trescKroku(m),
      czesc: k.trwa || k.need ? postepKroku(k, teraz.value) : m.step / m.steps.length,
      gdzie: wKole ? CIEPLO[cieplo(k, x, y)] : cel && cel.far > 3 ? odleglosc(cel.far) : ''
    }
  })
})
/** Gdy nic się nie dzieje, pasek mówi, kto najbliżej ma sprawę */
const zaprasza = computed(() => {
  if (misje.value.length || !teraz.value) return null
  const {x, y} = mojeMiejsce()
  let best: {co: 'zaprasza'; klucz: string; m: Misja; far: number} | null = null
  for (const m of propozycje()) {
    const far = Math.hypot(m.giver!.x - x, m.giver!.y - y)
    if (!best || far < best.far) best = {co: 'zaprasza', klucz: 'zaprasza', m, far}
  }
  return best
})

/** Moje miejscowości, w których ktoś właśnie przebił burmistrza i czeka na jego miejsce */
const urzedy = computed(() =>
  [...world.towns.values()].flatMap(t =>
    t.owner === ui.me?.id && t.rival?.until != null
      ? [{co: 'urzad' as const, klucz: `urzad:${t.id}`, id: t.id, nazwa: t.name, kto: t.rival.name, gap: t.rival.gap, until: t.rival.until}]
      : []
  )
)

/** Moje miejscowości, którym ktoś proponuje połączenie. Dymek znika po chwili, a odpowiedzieć trzeba. */
const unie = computed(() =>
  [...world.towns.values()].flatMap(t =>
    t.owner === ui.me?.id && t.asked ? [{co: 'unia' as const, klucz: `unia:${t.id}`, id: t.id, z: t.asked.name, until: t.asked.until}] : []
  )
)

/** Urząd i połączenie miejscowości przepadają po czasie, więc nie są sprawą poboczną i stoją nad nagłówkiem */
const pilne = computed(() => [...urzedy.value, ...unie.value])
/** Ta ze strzałką stoi pierwsza, bo o niej się teraz myśli */
const poboczne = computed(() => {
  const wToku = [...misje.value, ...bag().orders.map(o => ({co: 'zlecenie' as const, klucz: kluczZlecenia(o.id), o}))]
  const [pierwsza, ...dalsze] = wToku.toSorted((a, b) => Number(b.klucz === sprawy.cel) - Number(a.klucz === sprawy.cel))
  const przod = pierwsza ? [pierwsza] : []
  const w = wydarzenie.value ? [{co: 'wydarzenie' as const, klucz: 'wydarzenie', ...wydarzenie.value}] : []
  return [...(uklad.ciasno ? [...przod, ...w] : [...w, ...przod]), ...dalsze, ...(zaprasza.value ? [zaprasza.value] : [])]
})
const otwarte = computed(() => profile.poboczne ?? !naStarcie(ui.me?.goal ?? 0))
/** Na telefonie widać dwa paski, a reszta czeka pod liczbą */
const miejsca = computed(() => (uklad.ciasno ? Math.max(0, (wyscig.value || trop.nawigacja ? 1 : 2) - pilne.value.length) : Infinity))
const widoczne = computed(() =>
  otwarte.value ? poboczne.value.slice(0, miejsca.value) : poboczne.value.filter(p => p.klucz === sprawy.cel).slice(0, 1)
)
const reszta = computed(() => (otwarte.value ? poboczne.value.slice(miejsca.value).filter(p => p.co !== 'zaprasza') : []))

function pokazReszte(): void {
  const co = reszta.value[0]?.co
  openPanel({kind: co === 'misja' ? 'misje' : co === 'zlecenie' ? 'zlecenia' : 'kalendarz'})
}

/** Pierwsze kliknięcie przenosi strzałkę, a drugie pokazuje miejsce */
function wybierz(klucz: string, kind: 'misje' | 'zlecenia', cel: {x: number; y: number} | null | undefined): void {
  if (cel && sprawy.cel !== klucz) prowadz(klucz)
  else if (cel && !uklad.ciasno) actions.lookAt(cel.x, cel.y)
  else openPanel({kind})
}
const wybierzMisje = (m: Misja): void => wybierz(kluczMisji(m.id), 'misje', celMisji(m, mojeMiejsce().x, mojeMiejsce().y))
const wybierzZlecenie = (o: Order): void => wybierz(kluczZlecenia(o.id), 'zlecenia', o.place)
</script>

<template>
  <TransitionGroup tag="div" name="pasek" class="zadania">
    <div v-if="wyscig" key="wyscig" class="wyscig szklo" role="status">
      <template v-if="wyscig.start > 0">
        <Ikona znak="meta" /> <strong>{{ wyscig.r.to.name }}</strong>
        <b class="liczba start">{{ Math.ceil(wyscig.start / 1000) }}</b>
      </template>
      <template v-else>
        <Ikona znak="meta" /> <strong>{{ wyscig.r.to.name }}</strong>
        <b class="liczba">{{ wyscig.moj ? sekundy(teraz - wyscig.r.start) : '' }}</b>
      </template>
      <button
        v-if="wyscig.moj"
        type="button"
        class="rezygnuj"
        :aria-label="tr('Zrezygnuj z wyścigu')"
        :title="tr('Zrezygnuj')"
        @click="act({t: 'poddaj'})"
      >
        <Ikona znak="zamknij" />
      </button>
      <ol v-if="wyscig.lista.length > 1 || wyscig.koniec">
        <li v-for="(b, i) in wyscig.lista.slice(0, 4)" :key="b.id" :class="{ja: b.id === ui.me?.id}">
          <i class="liczba">{{ b.time !== null && b.time >= 0 ? i + 1 : '' }}</i> <b><Flaga :kraj="b.country" /> {{ b.name }}</b>
          <span class="liczba">{{ b.time === null ? '…' : b.time < 0 ? tr('odpada') : sekundy(b.time) }}</span>
        </li>
      </ol>
      <small v-if="wyscig.r.record" class="liczba"
        >{{ tr('rekord {czas}, {kto}', {czas: sekundy(wyscig.r.record.time), kto: wyscig.r.record.name}) }}
        <Flaga :kraj="wyscig.r.record.country" za
      /></small>
    </div>

    <button
      v-for="p in pilne"
      :key="p.klucz"
      type="button"
      class="pasek szklo"
      :style="{'--czesc': 1 - (p.until - teraz) / (p.co === 'urzad' ? LEAD_MS : OFFER_MS)}"
      :title="
        p.co === 'urzad'
          ? tr('{kto} ma tu więcej o {ile}. Nadrób to w {czas}, bo stracisz urząd.', {
              kto: p.kto,
              ile: kwota(p.gap),
              czas: howLong(p.until - teraz)
            })
          : tr('{miasto} proponuje połączenie. Odpowiedz w panelu miejscowości.', {miasto: p.z})
      "
      @click="openPanel({kind: 'miasto', id: p.id})"
    >
      <Ikona znak="miasto" />
      <strong>{{
        p.co === 'urzad' ? tr('{miasto}: brakuje {ile}', {miasto: p.nazwa, ile: kwota(p.gap)}) : tr('Łączymy? {miasto}', {miasto: p.z})
      }}</strong>
      <span class="liczba czas" :class="{malo: p.co === 'urzad' && p.until - teraz < 3_600_000}">{{ say(howLong(p.until - teraz)) }}</span>
    </button>

    <button
      v-if="poboczne.length"
      key="naglowek"
      type="button"
      class="naglowek szklo"
      :aria-expanded="otwarte"
      :title="otwarte ? tr('Zwiń sprawy poboczne') : tr('Pokaż sprawy poboczne')"
      @click="profile.poboczne = !otwarte"
    >
      {{ tr('Poboczne') }} <b class="liczba">{{ poboczne.length }}</b>
      <Ikona znak="strzalka" :style="{rotate: otwarte ? '0deg' : '180deg'}" />
    </button>
    <template v-for="p in widoczne" :key="p.klucz">
      <button
        v-if="p.co === 'wydarzenie'"
        type="button"
        class="pasek szklo wydarzenie"
        :class="{trwa: p.trwa}"
        :style="{'--czesc': Math.max(0, p.czesc)}"
        @click="openPanel({kind: 'kalendarz'})"
      >
        <Ikona :znak="p.e.kind" />
        <strong>{{ tr(EVENTS[p.e.kind].name) }}</strong>
        <span v-if="p.ptaki !== null" class="liczba">{{ p.ptaki }}/{{ PIGEONS }}</span>
        <span class="liczba">{{ p.trwa ? minuty(p.e.until - teraz) : tr('za {czas}', {czas: minuty(p.e.from - teraz)}) }}</span>
        <span v-if="p.gdzie" class="liczba gdzie">{{ p.gdzie }}</span>
      </button>
      <button
        v-else-if="p.co === 'misja'"
        type="button"
        class="pasek szklo misja"
        :class="{main: p.klucz === sprawy.cel}"
        :style="{'--czesc': p.czesc, '--kolor': WYGLAD[p.m.rodzina].kolor}"
        :title="say(p.m.title)"
        @click="wybierzMisje(p.m)"
      >
        <i class="znaczek"><Ikona :znak="WYGLAD[p.m.rodzina].znak" /></i>
        <strong>{{ p.tresc }}</strong>
        <span v-if="(p.k.need ?? 0) > 1" class="liczba">{{ p.k.have ?? 0 }}/{{ p.k.need }}</span>
        <span v-if="p.m.until" class="liczba czas" :class="{malo: p.m.until - teraz < 30_000}">{{ minuty(p.m.until - teraz) }}</span>
        <span v-if="p.gdzie" class="liczba gdzie">{{ p.gdzie }}</span>
      </button>
      <button
        v-else-if="p.co === 'zlecenie'"
        type="button"
        class="pasek szklo"
        :class="{main: p.klucz === sprawy.cel}"
        :style="{'--czesc': p.o.done / p.o.need, '--kolor': ZLECENIE}"
        :title="say(p.o.task)"
        @click="wybierzZlecenie(p.o)"
      >
        <Ikona :znak="ZNAKI[p.o.kind] ?? 'ludzie'" />
        <strong>{{ say(p.o.kind === 'kurier' ? p.o.title : p.o.task) }}</strong>
        <span v-if="p.o.need > 1" class="liczba">{{ p.o.done }}/{{ p.o.need }}</span>
        <span class="liczba czas" :class="{malo: p.o.until - teraz < 60_000}">{{ minuty(p.o.until - teraz) }}</span>
      </button>
      <button v-else type="button" class="pasek szklo" :style="{'--czesc': 0}" @click="openPanel({kind: 'misje'})">
        <Ikona znak="misja" />
        <strong>{{ tr('{imie} ma sprawę', {imie: p.m.giver!.name}) }}</strong>
        <span class="liczba czas">{{ odleglosc(p.far) }}</span>
      </button>
    </template>
    <button
      v-if="reszta.length"
      key="reszta"
      type="button"
      class="pasek szklo reszta liczba"
      :aria-label="tr('Jeszcze {n} {n|sprawa|sprawy|spraw}', {n: reszta.length})"
      :title="tr('Jeszcze {n} {n|sprawa|sprawy|spraw}', {n: reszta.length})"
      @click="pokazReszte"
    >
      +{{ reszta.length }}
    </button>
  </TransitionGroup>
</template>

<style scoped>
.zadania {
  position: relative;
  display: grid;
  justify-items: start;
  gap: 6px;
  margin-top: 8px;
}

.pasek {
  --faza: 9px;
  --ikona: 20px;
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  max-width: 100%;
  min-height: 44px;
  padding: 5px 14px 6px 11px;
  overflow: hidden;
  border: 0;
  font: 660 18px/1 var(--napis);
  text-align: left;
}

/* Postęp wypełnia dolną krawędź, więc nie potrzebuje osobnego paska */
.pasek::after {
  position: absolute;
  bottom: 0;
  left: 0;
  width: calc(var(--czesc) * 100%);
  height: 4px;
  background: var(--zolty);
  content: '';
  transition: width 0.5s;
}

strong {
  overflow: hidden;
  font-weight: 720;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Podpis nad sprawami, które mogą poczekać: mniejszy od paska, żeby nie udawał jeszcze jednego zadania */
.naglowek {
  --faza: 7px;
  --ikona: 13px;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  padding: 3px 11px 4px;
  border: 0;
  font: 680 17px/1 var(--napis);
}

.naglowek b {
  color: var(--zolty-j);
  font-weight: 780;
}

.naglowek:hover {
  background: var(--szklo-j);
}

.naglowek .ikona {
  transition: rotate 0.25s;
}

.ciasno .naglowek {
  min-height: 44px;
}

.czas {
  opacity: 0.75;
}

/* Krok misji musi dać się przeczytać do końca, bo mówi, co teraz robić */
.misja strong {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  line-height: 1.05;
  white-space: normal;
}

.znaczek {
  --ikona: 18px;
  display: grid;
  flex: none;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  corner-shape: bevel;
  background: var(--kolor);
}

.main {
  background: linear-gradient(90deg, color-mix(in oklab, var(--kolor), transparent 35%), var(--szklo) 70%);
}

.gdzie {
  flex: none;
  color: var(--zolty-j);
}

.malo {
  color: #ffb4a4;
  opacity: 1;
}

.pasek:hover {
  background: var(--szklo-j);
}

.wydarzenie.trwa {
  background: linear-gradient(90deg, rgb(178 66 38 / 0.88), rgb(17 32 62 / 0.72));
}

.wyscig {
  --faza: 12px;
  --ikona: 24px;
  display: grid;
  grid-template-columns: auto 1fr auto auto;
  align-items: center;
  gap: 5px 10px;
  width: 100%;
  padding: 9px 8px 10px 14px;
  font: 700 20px/1 var(--napis);
}

.wyscig > b {
  color: var(--zolty);
  font-size: 32px;
  font-weight: 840;
}

.start {
  animation: bij 1s infinite;
}

@keyframes bij {
  0% {
    scale: 1.35;
  }
  35% {
    scale: 1;
  }
}

.rezygnuj {
  --ikona: 14px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: -6px 0;
  border: 0;
  background: none;
  color: inherit;
  opacity: 0.75;
}

ol,
small {
  grid-column: 1 / -1;
}

.wyscig li {
  display: grid;
  grid-template-columns: 16px 1fr auto;
  gap: 8px;
  padding: 3px 6px 3px 0;
  font-weight: 620;
  font-size: 18px;
}

.wyscig li b {
  font-weight: inherit;
}

.wyscig li i {
  color: var(--zolty);
  font-style: normal;
}

.ja {
  color: var(--zolty-j);
}

small {
  font: 600 16px/1 var(--napis);
  opacity: 0.75;
}

.pasek-enter-from,
.pasek-leave-to {
  opacity: 0;
  translate: -30px 0;
}

.pasek-enter-active,
.pasek-leave-active {
  transition:
    opacity 0.25s,
    translate 0.35s var(--sprezyna);
}

.pasek-leave-active {
  position: absolute;
}

.reszta {
  min-width: 44px;
  justify-content: center;
  padding-inline: 10px;
}

.reszta::after {
  content: none;
}

/* Liczba reszty staje obok ostatniego paska, żeby nie robić trzeciego rzędu */
.ciasno .zadania {
  display: flex;
  flex-wrap: wrap;
}

.ciasno .pasek:nth-last-child(2):has(+ .reszta) {
  max-width: calc(100% - 52px);
}

.ciasno .pasek strong {
  max-width: 34vw;
}

.ciasno .misja strong {
  max-width: 44vw;
}
</style>
