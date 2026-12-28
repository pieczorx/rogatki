<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {EVENTS, NOTICE_MS} from '../../shared/events.ts'
import {locale, say, tr} from '../../shared/i18n/tlumacz.ts'
import {krokTeraz, type Misja} from '../../shared/misje.ts'
import {celMisji, cieplo, glowna, postepKroku, propozycje, sprawy, trwajace} from '../misje.ts'
import {bag, myRace, party} from '../party.ts'
import {act, actions, openPanel, serverNow, ui} from '../state.ts'
import Flaga from './Flaga.vue'
import Ikona from './Ikona.vue'
import {metry, WYGLAD} from './misje.ts'
import {mojeMiejsce} from './pamiec.ts'
import {uklad} from './uklad.ts'

/** Wąskie paski pod celem: wyścig, trwające wydarzenie i wzięte zlecenia. Każdy z postępem w tle. */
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
  if (!e || teraz.value >= e.until || teraz.value < e.from - NOTICE_MS) return null
  return {e, trwa: teraz.value >= e.from, czesc: (teraz.value - e.from) / (e.until - e.from)}
})
const ZLECENIE: Record<string, string> = {
  zbior: 'zbierz',
  ryby: 'ryba',
  zdjecia: 'aparat',
  kierowcy: 'krzyk',
  wyprawa: 'mapa',
  kurier: 'zlecenia',
  towar: 'sklep'
}
const zlecenia = computed(() => bag().orders.slice(0, uklad.lezy ? 1 : 3))

const CIEPLO = [tr('zimno'), tr('letnio'), tr('ciepło'), tr('gorąco!')]
/** Ta ze strzałką stoi pierwsza, bo o niej się teraz myśli */
const misje = computed(() => {
  const {x, y} = teraz.value ? mojeMiejsce() : {x: 0, y: 0}
  const main = glowna()
  return trwajace()
    .toSorted((a, b) => Number(b === main) - Number(a === main))
    .slice(0, uklad.lezy ? 1 : 3)
    .map(m => {
      const k = krokTeraz(m)!
      const cel = celMisji(m, x, y)
      const wKole = !!cel?.szuka && cel.far <= cel.r
      return {
        m,
        k,
        main: m === main,
        czesc: k.trwa || k.need ? postepKroku(k, teraz.value) : m.step / m.steps.length,
        gdzie: wKole ? CIEPLO[cieplo(k, x, y)] : cel && cel.far > 3 ? metry(cel.far) : ''
      }
    })
})
/** Gdy nic się nie dzieje, pasek mówi, kto najbliżej ma sprawę */
const zaprasza = computed(() => {
  if (misje.value.length || !teraz.value) return null
  const {x, y} = mojeMiejsce()
  let best: {m: Misja; far: number} | null = null
  for (const m of propozycje()) {
    const far = Math.hypot(m.giver!.x - x, m.giver!.y - y)
    if (!best || far < best.far) best = {m, far}
  }
  return best
})
function wybierz(m: Misja): void {
  const cel = celMisji(m, mojeMiejsce().x, mojeMiejsce().y)
  if (glowna() !== m) sprawy.wybrana = m.id
  else if (cel && !uklad.ciasno) actions.lookAt(cel.x, cel.y)
  else openPanel({kind: 'misje'})
}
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
      v-if="wydarzenie"
      key="wydarzenie"
      type="button"
      class="pasek szklo wydarzenie"
      :class="{trwa: wydarzenie.trwa}"
      :style="{'--czesc': Math.max(0, wydarzenie.czesc)}"
      @click="openPanel({kind: 'kalendarz'})"
    >
      <Ikona :znak="wydarzenie.e.kind" />
      <strong>{{ tr(EVENTS[wydarzenie.e.kind].name) }}</strong>
      <span class="liczba">{{
        wydarzenie.trwa ? minuty(wydarzenie.e.until - teraz) : tr('za {czas}', {czas: minuty(wydarzenie.e.from - teraz)})
      }}</span>
    </button>

    <button
      v-for="{m, k, main, czesc, gdzie} in misje"
      :key="`misja${m.id}`"
      type="button"
      class="pasek szklo misja"
      :class="{main}"
      :style="{'--czesc': czesc, '--kolor': WYGLAD[m.rodzina].kolor}"
      :title="say(m.title)"
      @click="wybierz(m)"
    >
      <i class="znaczek"><Ikona :znak="WYGLAD[m.rodzina].znak" /></i>
      <strong>{{ say(k.text) }}</strong>
      <span v-if="(k.need ?? 0) > 1" class="liczba">{{ k.have ?? 0 }}/{{ k.need }}</span>
      <span v-if="m.until" class="liczba czas" :class="{malo: m.until - teraz < 30_000}">{{ minuty(m.until - teraz) }}</span>
      <span v-if="gdzie" class="liczba gdzie">{{ gdzie }}</span>
    </button>
    <button v-if="zaprasza" key="zaprasza" type="button" class="pasek szklo" :style="{'--czesc': 0}" @click="openPanel({kind: 'misje'})">
      <Ikona znak="misja" />
      <strong>{{ tr('{imie} ma sprawę', {imie: zaprasza.m.giver!.name}) }}</strong>
      <span class="liczba czas">{{ metry(zaprasza.far) }}</span>
    </button>

    <button
      v-for="o in zlecenia"
      :key="o.id"
      type="button"
      class="pasek szklo"
      :style="{'--czesc': o.done / o.need}"
      :title="say(o.task)"
      @click="o.place && uklad.ciasno === false ? actions.lookAt(o.place.x, o.place.y) : openPanel({kind: 'zlecenia'})"
    >
      <Ikona :znak="ZLECENIE[o.kind] ?? 'ludzie'" />
      <strong>{{ say(o.kind === 'kurier' ? o.title : o.task) }}</strong>
      <span v-if="o.need > 1" class="liczba">{{ o.done }}/{{ o.need }}</span>
      <span class="liczba czas" :class="{malo: o.until - teraz < 60_000}">{{ minuty(o.until - teraz) }}</span>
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

.ciasno .pasek strong {
  max-width: 34vw;
}

.ciasno .misja strong {
  max-width: 44vw;
}
</style>
