<script setup lang="ts">
import {computed, ref} from 'vue'
import type {StatekType} from '../../shared/catalog/statki.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {szerokoscStatku} from '../../shared/przejscie.ts'
import {PERSON_TALL} from '../../shared/skala.ts'
import {airOf, gdziePlywa} from '../../shared/zegluga.ts'
import Ikona from './Ikona.vue'
import {czemuZawadza, mojeMosty, podMostami} from './podMostami.ts'
import {glebokoOf, wysokoOf} from './slowa.ts'

/**
 * Statek od dziobu z trzema miarami, a obok prosta odpowiedź, czy zmieści się pod mostami, które gracz już ma.
 * `krotko` zostawia samą odpowiedź, a rysunek rozwija się po kliknięciu.
 */
const props = defineProps<{typ: StatekType; kolor: string; krotko?: boolean}>()
const mosty = mojeMosty()
const rozwiniete = ref(false)

/** Rysunek w pikselach: woda leży na 74, a statek mieści się w ramce, choćby był wysoki jak dom albo płaski jak deska */
const WODA = 74
const rys = computed(() => {
  const {width, zanurzenie} = props.typ
  const air = airOf(props.typ)
  const pod = (zanurzenie / 1.75) * PERSON_TALL
  const k = Math.min(70 / width, 58 / air, 26 / Math.max(0.12, pod))
  const w = Math.max(14, width * k)
  const h = Math.max(8, air * k)
  const d = Math.max(4, pod * k)
  const burta = Math.min(h, Math.max(5, Math.min(h * 0.42, w * 0.34)))
  const x = 88
  const [l, r] = [x - w / 2, x + w / 2]
  return {
    l,
    r,
    gora: WODA - h,
    dol: WODA + d,
    kadlub: `M${l} ${WODA - burta}H${r}L${r - w * 0.1} ${WODA}L${x + w * 0.24} ${WODA + d}H${x - w * 0.24}L${l + w * 0.1} ${WODA}Z`,
    dom: h - burta > 5 ? {x: x - w * 0.34, y: WODA - burta - (h - burta) * 0.62, w: w * 0.68, h: (h - burta) * 0.62} : null,
    komin: h - burta > 5 ? {x: x - w * 0.09, y: WODA - h, w: w * 0.18, h: (h - burta) * 0.4} : null
  }
})
const wynik = computed(() => podMostami(props.typ, mosty.value))
const ocena = computed(() => {
  const {razem, zmiesci} = wynik.value
  if (!razem) return null
  if (zmiesci === razem)
    return {
      ton: 'dobrze',
      ikona: 'gotowe',
      text: razem === 1 ? tr('Zmieści się pod twoim mostem') : tr('Zmieści się pod każdym z twoich {n} mostów', {n: razem})
    }
  if (!zmiesci) return {ton: 'zle', ikona: 'krzyzyk', text: tr('Nie zmieści się pod twoimi mostami')}
  return {ton: 'tak-sobie', ikona: 'uwaga', text: tr('Zmieści się pod {n} z {z} twoich mostów', {n: zmiesci, z: razem})}
})
</script>

<template>
  <div class="podmostami" :class="{krotko: krotko && !rozwiniete}">
    <svg
      v-if="!krotko || rozwiniete"
      viewBox="0 0 176 110"
      role="img"
      :aria-label="
        tr('Wysokość {a}, szerokość {b}, zanurzenie {c}', {
          a: wysokoOf(airOf(typ)),
          b: say(szerokoscStatku(typ)),
          c: glebokoOf(typ.zanurzenie)
        })
      "
    >
      <rect class="niebo" width="176" :height="WODA" />
      <rect class="toń" y="74" width="176" height="36" />
      <rect v-if="rys.komin" class="komin" :x="rys.komin.x" :y="rys.komin.y" :width="rys.komin.w" :height="rys.komin.h" />
      <rect v-if="rys.dom" class="dom" :x="rys.dom.x" :y="rys.dom.y" :width="rys.dom.w" :height="rys.dom.h" />
      <path :d="rys.kadlub" :fill="kolor" />
      <path class="fala" d="M0 74h176" />
      <!-- Miary: w górę, na boki i w dół -->
      <g class="miara">
        <path :d="`M44 ${rys.gora}v${WODA - rys.gora}M40 ${rys.gora}h8M40 74h8`" />
        <path class="kropki" :d="`M50 ${rys.gora}H${rys.l + 4}`" />
        <text x="37" :y="(rys.gora + WODA) / 2 + 6" text-anchor="end">{{ wysokoOf(airOf(typ)) }}</text>
      </g>
      <g class="miara jasna">
        <path :d="`M${rys.r + 10} 75V${rys.dol}M${rys.r + 6} ${rys.dol}h8`" />
        <text :x="rys.r + 18" :y="Math.max(91, (WODA + rys.dol) / 2 + 7)">{{ glebokoOf(typ.zanurzenie) }}</text>
        <path :d="`M${rys.l} 104.5H${rys.r}M${rys.l} 101v7M${rys.r} 101v7`" />
        <text :x="Math.max(4, rys.l - 6)" y="108" :text-anchor="rys.l > 44 ? 'end' : 'start'">{{ say(szerokoscStatku(typ)) }}</text>
      </g>
    </svg>
    <div class="slowa">
      <p class="gdzie"><Ikona znak="woda" /> {{ say(gdziePlywa(typ)) }}</p>
      <template v-if="ocena">
        <button v-if="krotko" type="button" class="ocena" :class="ocena.ton" :aria-expanded="rozwiniete" @click="rozwiniete = !rozwiniete">
          <Ikona :znak="ocena.ikona" /> <span>{{ ocena.text }}</span> <Ikona class="strzalka" znak="dalej" />
        </button>
        <p v-else class="ocena" :class="ocena.ton"><Ikona :znak="ocena.ikona" /> {{ ocena.text }}</p>
      </template>
      <ul v-if="wynik.zawadza.length && (!krotko || rozwiniete)">
        <li v-for="z in wynik.zawadza.slice(0, 2)" :key="`${z.b.type} ${z.b.n} ${z.b.dir}`">
          {{ czemuZawadza(z) }}<b v-if="z.ile > 1" class="liczba"> ×{{ z.ile }}</b>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.podmostami {
  display: grid;
  grid-template-columns: 176px minmax(0, 1fr);
  gap: 8px 14px;
  align-items: center;
  margin-top: 10px;
}

.krotko {
  display: block;
  margin-top: 8px;
}

svg {
  width: 176px;
  height: 110px;
  border-radius: 9px;
  corner-shape: bevel;
}

.niebo {
  fill: #e3f1f6;
}

.toń {
  fill: #4b9fd2;
}

.fala {
  fill: none;
  stroke: #fff;
  stroke-width: 2;
}

.dom {
  fill: #fff;
  stroke: #1d3560;
  stroke-width: 1.5;
}

.komin {
  fill: #e2543c;
  stroke: #1d3560;
  stroke-width: 1.5;
}

.miara path {
  fill: none;
  stroke: var(--granat);
  stroke-width: 2;
}

.miara .kropki {
  stroke-dasharray: 2 3;
  stroke-width: 1.5;
  opacity: 0.55;
}

.miara text {
  fill: var(--granat);
  font: 780 18px/1 var(--napis);
}

.jasna path {
  stroke: #fff;
}

.jasna text {
  fill: #fff;
}

.slowa {
  display: grid;
  gap: 7px;
  min-width: 0;
}

.slowa p {
  --ikona: 17px;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0;
  font: 720 19px/1.02 var(--napis);
  text-wrap: pretty;
}

.slowa .ikona {
  flex: none;
}

button.ocena {
  --ikona: 17px;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  min-height: 24px;
  padding: 0;
  border: 0;
  background: none;
  font: 720 19px/1.02 var(--napis);
  text-align: left;
}

button.ocena span {
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
  text-underline-offset: 3px;
}

.strzalka {
  --ikona: 13px;
  margin-top: 2px;
  rotate: 90deg;
  transition: rotate 0.2s;
}

[aria-expanded='true'] .strzalka {
  rotate: -90deg;
}

.dobrze {
  color: var(--zielen-c);
}

.zle {
  color: var(--czerwien-c);
}

.tak-sobie {
  color: #8a5a00;
}

ul {
  display: grid;
  gap: 4px;
}

li {
  color: var(--szary);
  font: 640 17px/1.05 var(--napis);
}
</style>
