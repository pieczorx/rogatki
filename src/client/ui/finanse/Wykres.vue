<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch} from 'vue'
import {locale, tr} from '../../../shared/i18n/tlumacz.ts'
import Ikona from '../Ikona.vue'
import {type Kosz, nazwaKategorii, okragla} from '../finanse.ts'
import {kwota, zl} from '../slowa.ts'

/**
 * Wpływy rosną w górę, a wydatki zwisają w dół, każde w swojej skali: jeden kupiony pociąg spłaszczyłby inaczej cały zarobek do kreski.
 * Słupek wybiera się myszką, palcem albo strzałkami, bo na wierzchu leży zwykły suwak.
 */
const props = defineProps<{kosze: Kosz[]; naKosz: number; razem: {plus: number; minus: number}}>()

const WYS = 78
const OS = 24
/** Szerokość z ekranu, żeby odstępy między słupkami miały zawsze dwa piksele, a nie dwa po przeskalowaniu */
const szer = ref(360)
const ramka = useTemplateRef<HTMLElement>('ramka')
let miernik: ResizeObserver | null = null
onMounted(() => {
  miernik = new ResizeObserver(([e]) => (szer.value = Math.max(120, Math.round(e!.contentRect.width))))
  if (ramka.value) miernik.observe(ramka.value)
})
onBeforeUnmount(() => miernik?.disconnect())

const miejsc = computed(() => Math.max(props.kosze.length, 10))
const skok = computed(() => szer.value / miejsc.value)
const grub = computed(() => Math.min(24, Math.max(2, skok.value - 2)))
const skala = computed(() => ({
  plus: okragla(Math.max(...props.kosze.map(k => k.plus), 1)),
  minus: okragla(Math.max(...props.kosze.map(k => k.minus), 1))
}))

/** Słupek ma zaokrąglony koniec, a od strony osi jest prosty */
function slupek(x: number, w: number, h: number, wDol: boolean): string {
  if (h <= 0) return ''
  const r = Math.min(4, w / 2, h)
  const y0 = wDol ? WYS + OS : WYS
  const z = wDol ? 1 : -1
  return `M${x} ${y0}v${z * (h - r)}q0 ${z * r} ${r} ${z * r}h${w - 2 * r}q${r} 0 ${r} ${-z * r}v${-z * (h - r)}z`
}
const rysunek = computed(() =>
  props.kosze.map((k, i) => {
    // Nowe dochodzą z prawej, więc krótka historia też kończy się na „teraz”
    const x = szer.value - (props.kosze.length - i) * skok.value + (skok.value - grub.value) / 2
    const h = (n: number, maks: number): number => (n > 0 ? Math.max(2, (n / maks) * (WYS - 4)) : 0)
    return {
      x,
      plus: slupek(x, grub.value, h(k.plus, skala.value.plus), false),
      minus: slupek(x, grub.value, h(k.minus, skala.value.minus), true)
    }
  })
)

const wybrany = ref<number | null>(null)
watch(
  () => props.naKosz,
  () => (wybrany.value = null)
)
const kosz = computed(() => (wybrany.value === null ? undefined : props.kosze[wybrany.value]))
function najedz(e: PointerEvent): void {
  const r = ramka.value!.getBoundingClientRect()
  const i = Math.floor((e.clientX - r.left) / skok.value) - (miejsc.value - props.kosze.length)
  wybrany.value = i >= 0 && i < props.kosze.length ? i : null
}

const ZEGAR = new Intl.DateTimeFormat(locale(), {hour: 'numeric', minute: '2-digit'})
const godzina = (minuta: number): string => ZEGAR.format(minuta * 60_000)
const opisKosza = (k: Kosz): string =>
  [
    k.od === k.do ? godzina(k.od) : `${godzina(k.od)}–${godzina(k.do + 1)}`,
    `+${zl(k.plus)}${k.naj.plus ? ` (${nazwaKategorii(k.naj.plus, 'plus')})` : ''}`,
    `−${zl(k.minus)}${k.naj.minus ? ` (${nazwaKategorii(k.naj.minus, 'minus')})` : ''}`
  ].join(', ')

const dawno = computed(() => {
  const min = props.kosze.length * props.naKosz
  return min >= 60 ? tr('{n} h temu', {n: Math.round(min / 6) / 10}) : tr('{n} min temu', {n: min})
})
</script>

<template>
  <figure class="wykres" :aria-label="tr('Wpływy i wydatki w czasie')">
    <figcaption class="odczyt" aria-live="off">
      <p v-for="s in ['plus', 'minus'] as const" :key="s" :class="s">
        <Ikona znak="prosto" /> {{ s === 'plus' ? tr('Wpływy') : tr('Wydatki') }} <b class="liczba">{{ kwota((kosz ?? razem)[s]) }}</b>
        <small v-if="kosz?.naj[s]">{{ nazwaKategorii(kosz.naj[s]!, s) }}</small>
      </p>
      <span v-if="kosz" class="kiedy liczba">{{
        kosz.od === kosz.do ? godzina(kosz.od) : `${godzina(kosz.od)}–${godzina(kosz.do + 1)}`
      }}</span>
    </figcaption>
    <div ref="ramka" class="plotno" @pointermove="najedz" @pointerdown="najedz" @pointerleave="wybrany = null">
      <svg :viewBox="`0 0 ${szer} ${WYS * 2 + OS}`" :height="WYS * 2 + OS" width="100%" aria-hidden="true">
        <path class="siatka" :d="`M0 .5H${szer}M0 ${WYS * 2 + OS - 0.5}H${szer}`" />
        <rect
          v-if="wybrany !== null && rysunek[wybrany]"
          class="kreska"
          :x="rysunek[wybrany]!.x - 1"
          y="0"
          :width="grub + 2"
          :height="WYS * 2 + OS"
        />
        <g v-for="(s, i) in rysunek" :key="kosze[i]!.do" :class="{cien: wybrany !== null && wybrany !== i}">
          <path class="wplyw" :d="s.plus" />
          <path class="wydatek" :d="s.minus" />
        </g>
        <path class="osie" :d="`M0 ${WYS}H${szer}M0 ${WYS + OS}H${szer}`" />
      </svg>
      <span class="maks gora liczba">{{ kwota(skala.plus) }}</span>
      <span class="maks dol liczba">{{ kwota(skala.minus) }}</span>
      <p class="os" :style="{top: `${WYS}px`, height: `${OS}px`}">
        <span>{{ dawno }}</span> <span>{{ tr('teraz') }}</span>
      </p>
      <input
        v-if="kosze.length > 1"
        class="wskaznik"
        type="range"
        min="0"
        :max="kosze.length - 1"
        step="1"
        :value="wybrany ?? kosze.length - 1"
        :aria-label="tr('Wybierz chwilę na wykresie')"
        :aria-valuetext="opisKosza(kosze[wybrany ?? kosze.length - 1]!)"
        @input="wybrany = Number(($event.target as HTMLInputElement).value)"
        @blur="wybrany = null"
      />
    </div>
  </figure>
</template>

<style scoped>
.wykres {
  margin: 0;
}

.odczyt {
  position: relative;
  display: grid;
  gap: 4px;
  margin-bottom: 9px;
  font: 680 20px/1.05 var(--napis);
}

.odczyt p {
  --ikona: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.kiedy {
  position: absolute;
  top: 0;
  right: 0;
  padding: 4px 9px 3px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--granat);
  color: #fff;
  font-size: 18px;
}

.odczyt b {
  font-weight: 820;
}

.odczyt small {
  color: var(--szary);
  font: 620 17px/1 var(--napis);
}

/* Barwę niesie strzałka, a tekst zostaje czarny. Strzałka w dół to wydatek także bez kolorów. */
.plus .ikona {
  color: #2f6fb5;
}

.minus .ikona {
  color: #d2561f;
  rotate: 180deg;
}

.plotno {
  position: relative;
  touch-action: pan-y;
}

.siatka {
  fill: none;
  stroke: var(--linia);
  stroke-width: 1;
}

.osie {
  fill: none;
  stroke: var(--szary);
  stroke-width: 1;
}

.wplyw {
  fill: #2f6fb5;
}

.wydatek {
  fill: #d2561f;
}

.cien {
  opacity: 0.45;
}

.kreska {
  fill: var(--papier-c);
}

.maks {
  position: absolute;
  left: 0;
  padding: 1px 6px 0 0;
  background: linear-gradient(90deg, var(--biel) 80%, transparent);
  color: var(--szary);
  font: 640 16px/1 var(--napis);
  pointer-events: none;
}

.gora {
  top: 3px;
}

.dol {
  bottom: 3px;
}

.os {
  position: absolute;
  inset: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--szary);
  font: 640 16px/1 var(--napis);
  pointer-events: none;
}

.wskaznik {
  position: absolute;
  inset: 0;
  height: 100%;
  opacity: 0;
  pointer-events: none !important;
}

.plotno:has(.wskaznik:focus-visible) {
  outline: 3px solid var(--zolty);
  outline-offset: 4px;
  box-shadow: 0 0 0 2px var(--druk);
}
</style>