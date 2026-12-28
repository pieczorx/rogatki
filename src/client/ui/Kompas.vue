<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {openPanel, ui} from '../state.ts'
import {celKompasu, igla, maKompas, wzgledemKamery} from '../trop.ts'
import {rysujKompas} from './kompas.ts'
import {mojeMiejsce} from './pamiec.ts'
import {odleglosc} from './slowa.ts'
import {uklad} from './uklad.ts'

/** Kompas w dłoni: igła idzie za celem jak na sprężynie, a tarcza za kamerą */
const plotno = ref<HTMLCanvasElement>()
const cel = ref(celKompasu())
const opis = ref('')
/** Na telefonie zostaje z niego sama igła i odległość. Imię pokazuje przez chwilę, gdy zmieni się cel albo ktoś wyjdzie z gry. */
const swiezy = ref(false)
let zwin = 0
watch(
  () => cel.value && `${cel.value.nazwa} ${!!cel.value.at}`,
  jest => {
    clearTimeout(zwin)
    swiezy.value = !!jest
    zwin = window.setTimeout(() => (swiezy.value = false), 5000)
  },
  {immediate: true}
)
const spokoj = matchMedia('(prefers-reduced-motion: reduce)')

const krotka = (kat: number): number => Math.atan2(Math.sin(kat), Math.cos(kat))
/** Kąt, który dogania zadany: `sila` ciągnie, `opor` hamuje. Mały opór = igła przelatuje cel i wraca. */
class Sprezyna {
  kat = 0
  #pred = 0
  readonly sila: number
  readonly opor: number

  constructor(sila: number, opor: number) {
    this.sila = sila
    this.opor = opor
  }

  /** Zwraca true, gdy jeszcze się rusza */
  krok(dt: number, zadany: number): boolean {
    const brak = krotka(zadany - this.kat)
    if (spokoj.matches || (Math.abs(brak) < 0.002 && Math.abs(this.#pred) < 0.01)) {
      this.kat = zadany
      this.#pred = 0
      return false
    }
    this.#pred += (brak * this.sila - this.#pred * this.opor) * dt
    this.kat += this.#pred * dt
    return true
  }
}
const wskazuje = new Sprezyna(70, 6)
const tarcza = new Sprezyna(160, 20)

let petla = 0
let przed = 0
let ostatnie = ''
let pytane = 0

function klatka(teraz: number): void {
  petla = requestAnimationFrame(klatka)
  const dt = Math.min(0.04, (teraz - przed) / 1000)
  przed = teraz
  if (teraz - pytane > 150) {
    pytane = teraz
    cel.value = celKompasu()
  }
  const c = plotno.value
  const co = cel.value
  if (!c || !co) return
  const tu = mojeMiejsce()
  const dx = (co.at?.x ?? tu.x) - tu.x
  const dy = (co.at?.y ?? tu.y) - tu.y
  const ile = Math.hypot(dx, dy)
  const blisko = ile < 2.5
  opis.value = !co.at ? co.brak : blisko ? tr('Tuż obok') : odleglosc(ile)
  // Bez celu igła kiwa się na północ i czeka
  const zadany = co.at && !blisko ? wzgledemKamery(dx, dy, igla.turned) : igla.turned + Math.sin(teraz / 900) * 0.25
  wskazuje.krok(dt, zadany)
  tarcza.krok(dt, igla.turned)

  const px = Math.min(3, devicePixelRatio || 1)
  const w = c.clientWidth
  const h = c.clientHeight
  if (!w || !h) return
  const obraz = `${wskazuje.kat.toFixed(3)},${tarcza.kat.toFixed(3)},${w},${!!co.at}`
  if (obraz === ostatnie) return
  ostatnie = obraz
  if (c.width !== Math.round(w * px)) {
    c.width = Math.round(w * px)
    c.height = Math.round(h * px)
  }
  const ctx = c.getContext('2d')!
  ctx.setTransform(px, 0, 0, px, 0, 0)
  rysujKompas(ctx, w, h, {polnoc: tarcza.kat, igla: wskazuje.kat, zywa: !!co.at})
}

/** C jak compass: to samo okno otwiera i zamyka */
function klawisz(e: KeyboardEvent): void {
  if (e.code !== 'KeyC' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || ui.phase !== 'gra' || !maKompas()) return
  if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return
  openPanel(ui.panel?.kind === 'kompas' ? null : {kind: 'kompas'})
}
onMounted(() => {
  petla = requestAnimationFrame(klatka)
  addEventListener('keydown', klawisz)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(petla)
  clearTimeout(zwin)
  removeEventListener('keydown', klawisz)
})
</script>

<template>
  <button
    v-if="cel"
    type="button"
    class="kompas"
    :class="{czeka: !cel.at, swiezy}"
    :title="tr('Kompas: zmień cel')"
    :aria-label="tr('Kompas: {cel}, {ile}', {cel: cel.nazwa, ile: opis})"
    @click="openPanel({kind: 'kompas'})"
  >
    <canvas ref="plotno" />
    <span class="tablica">
      <b v-if="!uklad.ciasno || swiezy">{{ cel.nazwa }}</b>
      <span class="liczba">{{ cel.at || !uklad.ciasno || swiezy ? opis : '?' }}</span>
    </span>
  </button>
</template>

<style scoped>
.kompas {
  display: grid;
  justify-items: center;
  width: 152px;
  padding: 0;
  border: 0;
  background: none;
  color: #fff;
  animation: wyjmij 0.5s var(--sprezyna);
  transition: translate 0.35s var(--sprezyna);
}

@keyframes wyjmij {
  from {
    opacity: 0;
    scale: 0.6;
    translate: 0 -24px;
  }
}

.kompas:hover {
  translate: 0 -2px;
}

.kompas:active {
  translate: 0 2px;
}

canvas {
  width: 140px;
  height: 128px;
}

/* Podpis wisi na dolnej krawędzi puszki, tak jak tabliczka na mapce */
.tablica {
  --faza: 9px;
  display: grid;
  gap: 1px;
  max-width: 152px;
  margin-top: -9px;
  padding: 6px 13px 7px;
  text-align: center;
}

b {
  overflow: hidden;
  font: 780 21px/1.05 var(--napis);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tablica span {
  font: 680 18px/1.05 var(--napis);
  opacity: 0.9;
  text-wrap: balance;
}

.czeka .tablica span {
  font-size: 17px;
}

.ciasno .kompas {
  width: 60px;
}

.ciasno .kompas.swiezy {
  width: 96px;
}

.ciasno canvas {
  width: 60px;
  height: 55px;
}

.ciasno .tablica {
  --faza: 7px;
  max-width: 100px;
  margin-top: -6px;
  padding: 7px 10px 6px;
}

.ciasno .swiezy .tablica {
  max-width: 96px;
  padding: 6px 11px 7px;
}

.ciasno b {
  font-size: 17px;
}

.ciasno .tablica span {
  font-size: 16px;
}
</style>
