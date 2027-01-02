<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {BIOMES, biomeIndex, weatherIn, yearIn} from '../../shared/biomy.ts'
import {darkAt, hourAt, SEASON_MS, SEASON_NAMES, SEASONS, type Season, WEATHER_NAMES, yearAt} from '../../shared/climate.ts'
import {weatherNow} from '../../shared/events.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {auraAt, nadchodzi, opisOf, trwa} from '../../shared/skutki.ts'
import {PAINTS} from '../render/paleta.ts'
import {serverNow, ui} from '../state.ts'
import Ikona from './Ikona.vue'
import {godzina} from './slowa.ts'
import {uklad} from './uklad.ts'

/**
 * Zegar świata: okienko z miniaturą okolicy. Po łuku idzie słońce albo księżyc, wzgórza mają barwę pory roku,
 * a z chmur pada to samo co na gracza. Pasek na dole to cały rok, więc widać, ile zostało do następnej pory.
 */
defineProps<{/** Jest kalendarz, więc okienko się otwiera */ klikalny?: boolean}>()
defineEmits<{otworz: []}>()

const teraz = ref(serverNow())
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (teraz.value = serverNow()), 1000)))
onBeforeUnmount(() => clearInterval(zegar))

const h = computed(() => hourAt(teraz.value))
const ciemno = computed(() => darkAt(h.value))
const rok = computed(() => yearAt(teraz.value))
/** Kalendarz jest jeden, ale w okienku widać to, co za oknem: na lodowcu zimę, a na pustyni piach */
const tutaj = computed(() => yearIn(ui.land, rok.value))
const pogoda = computed(() => weatherIn(ui.land, weatherNow(teraz.value)))
const pora = computed(() => tr(SEASON_NAMES[rok.value.season]))

const doZmiany = computed(() => Math.ceil((SEASON_MS - (teraz.value % SEASON_MS)) / 60_000))
const nastepna = computed(() => tr(SEASON_NAMES[SEASONS[(SEASONS.indexOf(rok.value.season) + 1) % 4]!]).toLowerCase())
/** Zapowiedź pojawia się sama, gdy zmiana jest blisko. Wcześniej czeka pod kursorem. */
const blisko = computed(() => doZmiany.value <= 4)
const stopnie = computed(() => `${Math.round(auraAt(ui.land, teraz.value).temp)}°`)

const dziala = computed(() => trwa(ui.land, teraz.value))
/** Prognoza sięga kilku minut naprzód, więc wystarczy zajrzeć do niej co pół minuty */
const polMinuty = computed(() => Math.floor(teraz.value / 30_000) * 30_000)
const idzie = computed(() =>
  nadchodzi(ui.land, polMinuty.value, 5 * 60_000).map(({id, at}) => ({id, at, zysk: opisOf(id, ui.land, at).szansa !== undefined}))
)
/** Na przemian: co działa teraz i co zaraz przyjdzie. Zapowiedź z zarobkiem ma pierwszeństwo. */
const wiesc = computed(() => {
  const wszystkie = [
    ...dziala.value.slice(0, 2).map(id => ({id, za: 0})),
    ...idzie.value
      .toSorted((a, b) => Number(b.zysk) - Number(a.zysk) || a.at - b.at)
      .slice(0, 1)
      .map(({id, at}) => ({id, za: Math.max(1, Math.round((at - teraz.value) / 60_000))}))
  ]
  const w = wszystkie[Math.floor(teraz.value / 6000) % wszystkie.length]
  if (!w) return null
  const {nazwa, ikona} = opisOf(w.id, ui.land, teraz.value)
  return {klucz: w.id, ikona, za: w.za, tekst: w.za ? tr('za {n} min {co}', {n: w.za, co: tr(nazwa).toLowerCase()}) : tr(nazwa)}
})

const opis = computed(() =>
  tr('{kraina}, {godzina}, {pora}, {pogoda}. Za {n} min {nastepna}', {
    kraina: tr(BIOMES[ui.land]),
    godzina: godzina(h.value),
    pora: pora.value.toLowerCase(),
    pogoda: tr(WEATHER_NAMES[pogoda.value.kind]).toLowerCase(),
    n: doZmiany.value,
    nastepna: nastepna.value
  })
)

type Barwa = readonly [number, number, number]
const mix = (a: Barwa, b: Barwa, t: number): Barwa => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const css = (c: Barwa, k = 1): string => `rgb(${c.map(v => Math.round(Math.min(255, v * k))).join(' ')})`

const niebo = computed(() => {
  const zorza = Math.max(0, 1 - Math.abs(ciemno.value - 0.45) / 0.45)
  const szaro = pogoda.value.clouds * 0.62
  const gora = mix(mix([84, 164, 222], [122, 140, 160], szaro), [18, 32, 74], ciemno.value)
  const dol = mix(mix(mix([196, 230, 244], [190, 200, 208], szaro), [44, 66, 122], ciemno.value), [255, 168, 96], zorza * 0.85)
  return {gora: css(gora), srodek: css(mix(gora, dol, 0.55)), dol: css(dol)}
})

const wedrowka = computed(() => {
  const dzien = h.value >= 5 && h.value < 21
  const t = dzien ? (h.value - 5) / 16 : ((h.value + 3) % 24) / 8
  return {dzien, x: 16 + t * 144, y: 40 - Math.sin(t * Math.PI) * 27}
})

const WZGORZA: Record<Season, Barwa> = {wiosna: [146, 196, 92], lato: [142, 174, 84], jesien: [206, 142, 62], zima: [232, 239, 247]}
const lad = computed(() => {
  const {season, snow, autumn, bloom} = tutaj.value
  const {map, seasonal} = PAINTS[biomeIndex(ui.land)]!
  let c = WZGORZA[season]
  if (season === 'zima') c = mix([164, 150, 110], WZGORZA.zima, snow)
  if (season === 'jesien') c = mix(WZGORZA.lato, WZGORZA.jesien, autumn)
  if (season === 'wiosna') c = mix(mix([164, 156, 108], WZGORZA.wiosna, bloom), WZGORZA.zima, snow)
  if (!seasonal) c = [1, 3, 5].map(i => Number.parseInt(map.slice(i, i + 2), 16)) as unknown as Barwa
  const noc = 1 - ciemno.value * 0.62
  const cien = mix(c, [40, 58, 110], ciemno.value * 0.45)
  return {
    jasny: css(cien, noc * 1.08),
    sredni: css(cien, noc * 0.92),
    ciemny: css(cien, noc * 0.76),
    dal: css(mix(cien, [150, 184, 206], 0.35), noc * 0.9)
  }
})
const drzewa = computed(() => {
  const {snow, autumn} = tutaj.value
  const noc = 1 - ciemno.value * 0.6
  const c = mix(mix([84, 136, 66], [220, 128, 48], autumn), [214, 226, 238], snow * 0.7)
  return [css(c, noc * 1.05), css(c, noc * 0.76)] as const
})
const chmury = computed(() => Math.round(pogoda.value.clouds * 5))
const chmura = computed(() =>
  css(mix([255, 255, 255], [92, 104, 128], Math.min(1, pogoda.value.rain * 0.9 + pogoda.value.snowfall * 0.35 + ciemno.value * 0.55)))
)
const KOLORY: Record<Season, string> = {wiosna: '#8fce5a', lato: '#ffc83d', jesien: '#ef8a3a', zima: '#dbe9f7'}
</script>

<template>
  <component
    :is="klikalny ? 'button' : 'div'"
    :type="klikalny ? 'button' : undefined"
    class="zegar szklo"
    :class="{blisko}"
    :title="opis"
    :aria-label="opis"
    @click="klikalny && $emit('otworz')"
  >
    <svg viewBox="0 0 176 46" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="176" height="46" :fill="niebo.gora" />
      <path :fill="niebo.srodek" d="M0 20l44-7 52 8 80-10v35H0z" />
      <path :fill="niebo.dol" d="M0 31l60-6 48 5 68-7v23H0z" />
      <g v-if="ciemno > 0.4" fill="#fff" :opacity="ciemno">
        <path
          d="M22 8l1.500 1.500L22 11l-1.500-1.500zM58 14l1.200 1.200L58 16.400l-1.200-1.200zM96 6l1.500 1.500L96 9l-1.500-1.500zM131 12l1.200 1.200-1.200 1.200-1.200-1.200zM158 7l1.500 1.500L158 10l-1.500-1.500z"
        />
      </g>
      <path d="M16 40Q88-14 160 40" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="1.200" stroke-dasharray="2 4" />
      <g class="tarcza" :style="{translate: `${wedrowka.x}px ${wedrowka.y}px`}">
        <template v-if="wedrowka.dzien">
          <path
            class="promienie"
            fill="#ffe08a"
            d="M0-12l2.500 5h-5zM0 12l2.500-5h-5zM12 0l-5 2.500v-5zM-12 0l5 2.500v-5zM8.500-8.500L6.700-3.200 3.200-6.700zM8.500 8.500L3.200 6.700 6.700 3.200zM-8.500-8.500l5.300 1.800-3.500 3.500zM-8.500 8.500l1.800-5.300 3.500 3.500z"
          />
          <path fill="#ffc83d" d="M-2.900-7h5.800L7-2.900v5.800L2.900 7h-5.800L-7 2.900v-5.800z" />
          <path fill="#ffe9ac" d="M-2.900-7h5.800L-7 2.900v-5.800z" />
        </template>
        <template v-else>
          <path fill="#f4f1de" d="M-2.700-6.500h5.400L6.500-2.700v5.400L2.700 6.500h-5.400L-6.500 2.700v-5.400z" />
          <path fill="#d3d6dd" d="M6.500-2.700v5.400L2.700 6.500h-5.400l5-4z" />
          <path fill="#c3c8d4" d="M-3-3l2-1 1 2-2 1zM1 0l2 .500-1 2-1.500-1z" />
        </template>
      </g>
      <g class="chmury" :fill="chmura">
        <path v-if="chmury > 0" d="M28 15l5-5 8-1 6 4 7 1 3 4H26z" />
        <path v-if="chmury > 1" d="M116 11l6-4 8 1 4 4 6 1 2 4h-28z" opacity=".95" />
        <path v-if="chmury > 2" d="M66 12l7-5 9 1 5 4 8 1 3 5H62z" opacity=".95" />
        <path v-if="chmury > 3" d="M142 19l6-5 9 1 5 4 7 1 2 4h-33z" />
        <path v-if="chmury > 4" d="M88 20l6-4 8 1 5 3 6 1 2 3H85z" />
      </g>
      <g v-if="pogoda.rain > 0.1" class="deszcz" stroke="#cfe6f6" stroke-width="1.200" :opacity="pogoda.rain">
        <path v-for="n in 12" :key="n" :d="`M${n * 15 - 6} ${(n * 7) % 16}l-3 8`" />
      </g>
      <g v-if="pogoda.snowfall > 0.1" class="snieg" fill="#fff" :opacity="0.4 + pogoda.snowfall">
        <path v-for="n in 14" :key="n" :d="`M${n * 12.5 - 4} ${(n * 11) % 24}l1.500 1.500-1.500 1.500-1.500-1.500z`" />
      </g>
      <path v-if="pogoda.storm > 0.5" class="piorun" fill="#ffe08a" d="M78 16l-7 12h5l-4 10 11-14h-5l6-8z" />
      <path :fill="lad.dal" d="M0 38l26-9 22 7 28-10 26 9 30-8 44 9v10H0z" />
      <path :fill="lad.sredni" d="M0 40l34-6 40 8 46-7 56 6v5H0z" />
      <path :fill="lad.jasny" d="M34 34l40 8-52 4H0v-6zM120 35l56 6v5h-70z" />
      <path :fill="lad.ciemny" d="M74 42l46-7-14 11H64z" />
      <g
        v-for="[x, y, s] in [
          [24, 38, 1],
          [33, 40, 0.8],
          [140, 40, 1.1],
          [150, 41.5, 0.8],
          [92, 42, 0.9]
        ] as const"
        :key="x"
      >
        <path :fill="drzewa[0]" :d="`M${x} ${y - 13 * s}l${-5 * s} ${11 * s}h${5 * s}z`" />
        <path :fill="drzewa[1]" :d="`M${x} ${y - 13 * s}l${5 * s} ${11 * s}h${-5 * s}z`" />
      </g>
      <rect v-if="pogoda.fog > 0.2" width="176" height="46" fill="#e8eef2" :opacity="pogoda.fog * 0.6" />
    </svg>
    <span v-if="uklad.ciasno && dziala.length" class="znaki" aria-hidden="true">
      <Ikona v-for="id in dziala.slice(0, 3)" :key="id" :znak="opisOf(id, ui.land, teraz).ikona" />
    </span>
    <span class="wiersze">
      <b class="liczba">{{ godzina(h) }}</b>
      <span class="co">
        <span class="pora">{{ blisko && !uklad.ciasno ? tr('za {n} min {pora}', {n: doZmiany, pora: nastepna}) : pora }}</span>
        <span class="wiecej">{{ tr(WEATHER_NAMES[pogoda.kind]) }} {{ stopnie }}</span>
      </span>
    </span>
    <Transition name="zmiana" mode="out-in">
      <span v-if="wiesc && !uklad.ciasno" :key="wiesc.klucz" class="wiesc" :class="{zaraz: wiesc.za}">
        <Ikona :znak="wiesc.ikona" /><span>{{ wiesc.tekst }}</span>
      </span>
    </Transition>
    <span class="rok" aria-hidden="true">
      <i v-for="s in SEASONS" :key="s" :style="{'--k': KOLORY[s]}" :class="{teraz: s === rok.season}">
        <u v-if="s === rok.season" :style="{width: `${rok.progress * 100}%`}" />
      </i>
    </span>
  </component>
</template>

<style scoped>
.zegar {
  --faza: 11px;
  position: relative;
  display: block;
  overflow: hidden;
  width: 100%;
  padding: 0 0 6px;
  border: 0;
  text-align: left;
}

svg {
  width: 100%;
  height: 46px;
}

.tarcza {
  transition: translate 1s linear;
}

.promienie {
  animation: kreci 24s linear infinite;
}

@keyframes kreci {
  to {
    rotate: 1turn;
  }
}

.chmury {
  animation: plynie 16s ease-in-out infinite alternate;
}

@keyframes plynie {
  to {
    translate: 9px 0;
  }
}

.deszcz {
  animation: pada 0.5s linear infinite;
}

.snieg {
  animation: pada 2.6s linear infinite;
}

@keyframes pada {
  from {
    translate: 4px -14px;
  }
  to {
    translate: -2px 16px;
  }
}

.piorun {
  animation: blyska 4.2s steps(1) infinite;
}

@keyframes blyska {
  0%,
  6%,
  12% {
    opacity: 1;
  }
  3%,
  9%,
  15%,
  100% {
    opacity: 0;
  }
}

.wiersze {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 11px 4px;
  font: 720 18px/1 var(--napis);
  white-space: nowrap;
}

b {
  font-size: 22px;
  font-weight: 800;
}

/* Pora i pogoda stoją jedna pod drugą, a kursor przewija do pogody */
.co {
  display: grid;
  height: 18px;
  overflow: hidden;
  text-align: right;
}

.co span {
  height: 18px;
  transition: translate 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.zegar:hover .co span,
.zegar:focus-visible .co span {
  translate: 0 -18px;
}

.blisko .pora {
  color: var(--zolty);
}

/* Co pogoda robi teraz albo za chwilę; zdanie i zarobek są w kalendarzu */
.wiesc {
  --ikona: 19px;
  display: flex;
  align-items: center;
  gap: 7px;
  overflow: hidden;
  height: 24px;
  padding: 0 11px 4px;
  font: 700 17px/1 var(--napis);
  white-space: nowrap;
}

.wiesc span {
  overflow: hidden;
  text-overflow: ellipsis;
}

.zaraz {
  color: var(--zolty);
}

.zmiana-enter-active,
.zmiana-leave-active {
  transition:
    opacity 0.2s,
    translate 0.2s;
}

.zmiana-enter-from {
  opacity: 0;
  translate: 0 8px;
}

.zmiana-leave-to {
  opacity: 0;
  translate: 0 -8px;
}

.znaki {
  --ikona: 15px;
  position: absolute;
  top: 3px;
  right: 4px;
  display: flex;
  gap: 2px;
  padding: 2px 4px;
  border-radius: 5px;
  corner-shape: bevel;
  background: rgb(18 32 62 / 0.72);
}

.rok {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 3px;
  padding: 0 11px;
}

i {
  height: 4px;
  background: color-mix(in srgb, var(--k) 38%, transparent);
}

u {
  display: block;
  height: 100%;
  background: var(--k);
}

.ciasno .zegar {
  padding-bottom: 5px;
}

.ciasno svg {
  height: 26px;
}

.lezy svg {
  height: 18px;
}

.ciasno .wiersze {
  padding: 3px 7px;
  font-size: 15px;
}

.ciasno b {
  font-size: 17px;
}

.ciasno .co {
  height: 15px;
}

.ciasno .co span {
  height: 15px;
}

/* Bez kursora nie ma jak przewinąć do pogody, a w okienku i tak widać, co pada */
.ciasno .wiecej {
  display: none;
}

.ciasno .rok {
  gap: 2px;
  padding: 0 7px;
}

.ciasno i {
  height: 3px;
}
</style>
