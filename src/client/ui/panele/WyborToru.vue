<script setup lang="ts">
import {computed, ref} from 'vue'
import {type Dir, DX, DY, stepLength, turn} from '../../../shared/geo.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'

import {pokazywanie} from '../miejsce.ts'
import type {PeronyKursu} from '../perony.ts'

/**
 * Na którym torze przystanku staje pociąg. W wierszu kursu to mały rysunek stacji z góry, a po stuknięciu trzy duże: dowolny
 * wolny i każdy z dwóch torów. Rysunek leży tak jak na mapie, z północą u góry.
 */
const {stacja, perony, nazwa} = defineProps<{stacja: number; perony: PeronyKursu; nazwa: string}>()
const otwarty = ref(false)
const pokaz = pokazywanie()
const p = computed(() => perony.dla(stacja))

const STRONY: Record<Dir, string> = {
  0: tr('Północny', undefined, 'tor'),
  1: tr('Północno-wschodni', undefined, 'tor'),
  2: tr('Wschodni', undefined, 'tor'),
  3: tr('Południowo-wschodni', undefined, 'tor'),
  4: tr('Południowy', undefined, 'tor'),
  5: tr('Południowo-zachodni', undefined, 'tor'),
  6: tr('Zachodni', undefined, 'tor'),
  7: tr('Północno-zachodni', undefined, 'tor')
}
type Wybor = 0 | 1 | null
const opcje = computed((): {co: Wybor; napis: string}[] => [
  {co: null, napis: tr('Dowolny wolny', undefined, 'tor')},
  ...([0, 1] as const)
    .map(co => ({co, napis: STRONY[p.value!.tory[co].strona]}))
    // Na rysunku wyżej i z lewej leży pierwszy, więc tak samo stoją przyciski
    .toSorted((a, b) => miejsce(a.co) - miejsce(b.co))
])
const miejsce = (co: 0 | 1): number => {
  const {x, y} = p.value!.tory[co]
  return y * 1000 + x
}

// --- Rysunek z góry, 64 na 64 ---

/** Środek pasa o `od` jednostek w bok od osi stacji; `nad` mówi, w którą stronę */
const ROZSTAW = {wyspa: 15, dwa: 7.5}
const PERON = {wyspa: 0, dwa: 20}
interface Pas {
  x1: number
  y1: number
  x2: number
  y2: number
}
function pas(wBok: number, dlugi: number, wzdluz = 0): Pas {
  const {axis} = p.value!
  const bok = turn(axis, -2)
  const [l, b] = [stepLength(axis), stepLength(bok)]
  const [cx, cy] = [32 + (DX[bok] * wBok) / b + (DX[axis] * wzdluz) / l, 32 + (DY[bok] * wBok) / b + (DY[axis] * wzdluz) / l]
  const [ux, uy] = [(DX[axis] * dlugi) / l, (DY[axis] * dlugi) / l]
  return {x1: cx - ux, y1: cy - uy, x2: cx + ux, y2: cy + uy}
}
/** Po której stronie osi leży tor: dodatni jest w lewo od jadącego zgodnie z osią */
const znak = (co: 0 | 1): 1 | -1 => {
  const {axis, tory} = p.value!
  const bok = turn(axis, -2)
  const inny = tory[1 - co]!
  return (tory[co].x - inny.x) * DX[bok] + (tory[co].y - inny.y) * DY[bok] > 0 ? 1 : -1
}
const tor = (co: 0 | 1): Pas => pas(znak(co) * ROZSTAW[p.value!.uklad], 44)
const pociag = (co: 0 | 1, krotszy: boolean): Pas =>
  pas(znak(co) * ROZSTAW[p.value!.uklad], krotszy ? 9 : 15, krotszy ? 7 * (co ? 1 : -1) : 0)
const peronyNaRysunku = computed((): Pas[] => {
  const {uklad} = p.value!
  return uklad === 'wyspa' ? [pas(0, 21)] : [pas(PERON.dwa, 21), pas(-PERON.dwa, 21)]
})
const wybrany = computed((): Wybor => p.value?.wybrany ?? null)

async function wybierz(co: Wybor): Promise<void> {
  if (co !== wybrany.value) await perony.ustaw(stacja, co)
  if (co !== null) pokaz(p.value!.tory[co])
}
const rysunki = computed((): {co: Wybor; napis: string; tak: readonly (0 | 1)[]}[] =>
  opcje.value.map(({co, napis}) => ({co, napis, tak: co === null ? ([0, 1] as const) : [co]}))
)
const moj = computed(() => rysunki.value.find(o => o.co === wybrany.value)!)
</script>

<template>
  <template v-if="p">
    <button
      type="button"
      class="tor"
      :class="{wybrany: wybrany !== null}"
      :aria-expanded="otwarty"
      :aria-label="tr('Tor na przystanku {nazwa}', {nazwa})"
      :title="tr('Na którym torze staje')"
      @click="otwarty = !otwarty"
    >
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <line v-for="(q, i) in peronyNaRysunku" :key="`p${i}`" class="peron" v-bind="q" />
        <line v-for="i in [0, 1] as const" :key="`t${i}`" class="szyny" v-bind="tor(i)" />
        <line v-for="i in moj.tak" :key="`s${i}`" class="sklad" v-bind="pociag(i, wybrany === null)" />
      </svg>
    </button>
    <div v-if="otwarty" class="wybor-toru">
      <p>{{ tr('Na którym torze staje?') }}</p>
      <div class="kafle" role="group" :aria-label="tr('Tor na przystanku {nazwa}', {nazwa})">
        <button v-for="o in rysunki" :key="String(o.co)" type="button" :aria-pressed="o.co === wybrany" @click="wybierz(o.co)">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <line v-for="(q, i) in peronyNaRysunku" :key="`p${i}`" class="peron" v-bind="q" />
            <template v-for="i in [0, 1] as const" :key="`t${i}`">
              <line class="podklady" v-bind="tor(i)" />
              <line class="szyny" v-bind="tor(i)" />
            </template>
            <line v-for="i in o.tak" :key="`s${i}`" class="sklad" :class="{moze: o.co === null}" v-bind="pociag(i, o.co === null)" />
          </svg>
          <strong>{{ o.napis }}</strong>
        </button>
      </div>
    </div>
  </template>
</template>

<style scoped>
.tor {
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 46px;
  padding: 0;
  border: 0;
  background: none;
  cursor: var(--mysz-dlon);
}

.tor svg {
  width: 32px;
  height: 32px;
  border-radius: 7px;
  corner-shape: bevel;
  background: #d9e6c3;
}

.tor[aria-expanded='true'] svg {
  box-shadow: 0 0 0 3px var(--granat);
}

/* Dwa razy większe niż w kaflu, bo na ikonce z cienkich kresek nic by nie zostało */
.tor .szyny {
  stroke: #8a93a3;
  stroke-width: 7;
}

.tor .peron {
  stroke-width: 11;
}

.tor .sklad {
  stroke-width: 11;
}

.wybor-toru {
  display: grid;
  order: 1;
  flex-basis: 100%;
  gap: 9px;
  margin: 0 0 10px 40px;
  padding: 11px 12px 12px;
  border-radius: 10px;
  corner-shape: bevel;
  background: var(--papier-c);
}

p {
  font: 700 19px/1 var(--napis);
}

.kafle {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 7px;
}

.kafle button {
  display: grid;
  justify-items: center;
  gap: 6px;
  align-content: start;
  padding: 7px 5px 9px;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  color: var(--druk);
  cursor: var(--mysz-dlon);
}

.kafle svg {
  width: 100%;
  max-width: 92px;
  border-radius: 7px;
  corner-shape: bevel;
  background: linear-gradient(135deg, #d9e6c3 50%, #cddfb2 0);
}

.kafle strong {
  font: 700 18px/1.05 var(--napis);
  text-align: center;
  text-wrap: balance;
}

.kafle [aria-pressed='true'] {
  background: var(--zolty);
  box-shadow: 0 3px 0 color-mix(in oklab, var(--zolty), #000 22%);
}

line {
  fill: none;
}

.podklady {
  stroke: #8d6a4a;
  stroke-width: 8;
  stroke-dasharray: 2.4 2.8;
}

.szyny {
  stroke: #707a8c;
  stroke-width: 3.4;
}

.peron {
  stroke: #f4ead2;
  stroke-width: 9;
  filter: drop-shadow(0 1px 0 #b9a985);
}

.sklad {
  stroke: var(--czerwien);
  stroke-width: 9;
  filter: drop-shadow(0 1.4px 0 rgb(0 0 0 / 0.3));
}

/* Ten sam pociąg w dwóch możliwych miejscach */
.sklad.moze {
  animation: raz 2.4s steps(1) infinite;
}

.sklad.moze + .sklad.moze {
  animation-delay: -1.2s;
}

@keyframes raz {
  0% {
    opacity: 1;
  }
  50% {
    opacity: 0.28;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sklad.moze {
    animation: none;
  }
}
</style>
