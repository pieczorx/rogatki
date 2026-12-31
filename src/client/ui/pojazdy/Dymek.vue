<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {TrainSummary} from '../../../shared/protocol.ts'
import type {ZPada} from '../../input/menu.ts'
import {rzut} from '../../state.ts'
import PowodPostoju from '../Powod.vue'
import WGarazu from '../WGarazu.vue'
import {miejsceDymka, zamowienia, type Znak} from './lista.ts'

/** Pełny powód i wszystko, co da się z nim zrobić. Otwiera go ikonka w wierszu, a leży ponad panelem, więc nic go nie ucina. */
const props = defineProps<{t: TrainSummary; znak: Znak; kotwica: HTMLElement}>()
const emit = defineEmits<{zamknij: [klawiszem: boolean]}>()

const el = ref<HTMLElement>()
const miejsce = ref({left: 0, top: 0, obok: false})
const strzalka = ref(0)
let klatka = 0

function ustaw(): void {
  klatka = 0
  const panel = props.kotwica.closest('.arkusz')?.getBoundingClientRect()
  const lista = props.kotwica.closest('.przewijane')?.getBoundingClientRect()
  if (!el.value || !panel || !lista) return
  const znak = props.kotwica.getBoundingClientRect()
  const srodek = (znak.top + znak.bottom) / 2
  // Wiersz wyjechał z listy, więc dymek wisiałby przy cudzym
  if (srodek < lista.top || srodek > lista.bottom) return emit('zamknij', false)
  miejsce.value = miejsceDymka(znak, panel, {w: el.value.offsetWidth, h: el.value.offsetHeight}, {w: innerWidth, h: innerHeight})
  strzalka.value = srodek - miejsce.value.top
}
const przeliczZaraz = (): void => void (klatka ||= requestAnimationFrame(ustaw))
watch(() => props.t, przeliczZaraz, {flush: 'post'})

function naKlawisz(e: KeyboardEvent): void {
  if (e.key !== 'Escape') return
  // Pierwszy Esc zamyka dymek, a dopiero drugi cały panel
  e.stopPropagation()
  e.preventDefault()
  emit('zamknij', true)
}
function naPada(e: Event): void {
  if ((e as CustomEvent<ZPada>).detail.przycisk !== 'kolko') return
  e.preventDefault()
  emit('zamknij', true)
}
function naDotyk(e: PointerEvent): void {
  const cel = e.target as Element
  if (props.kotwica.parentElement?.contains(cel)) return
  // „Pokaż miejsce” zaznacza pole na mapie. Kto ogląda je z bliska, nie może go przez to zgubić.
  if (rzut.value && !cel.closest('.arkusz')) return
  emit('zamknij', false)
}

let obserwator: ResizeObserver | null = null
const koniec = new AbortController()
onMounted(() => {
  const {signal} = koniec
  // Starsza przeglądarka nie zna `popover`: tam zostaje zwykłe `position: fixed`
  el.value!.showPopover?.()
  ustaw()
  obserwator = new ResizeObserver(przeliczZaraz)
  obserwator.observe(el.value!)
  addEventListener('keydown', naKlawisz, {signal, capture: true})
  addEventListener('pointerdown', naDotyk, {signal, capture: true})
  addEventListener('resize', przeliczZaraz, {signal})
  props.kotwica.closest('.przewijane')?.addEventListener('scroll', przeliczZaraz, {signal, passive: true})
  props.kotwica.closest('[data-nawigacja]')?.addEventListener('pad', naPada, {signal})
})
onBeforeUnmount(() => {
  koniec.abort()
  obserwator?.disconnect()
  cancelAnimationFrame(klatka)
})
</script>

<template>
  <div
    ref="el"
    class="dymek-pojazdu"
    :class="{obok: miejsce.obok}"
    popover="manual"
    role="group"
    :aria-label="tr(t.name)"
    :style="{left: `${miejsce.left}px`, top: `${miejsce.top}px`, '--strzalka': `${strzalka}px`}"
  >
    <div class="kartka przewijane">
      <WGarazu v-if="t.garaz" :id="t.id" :garaz="t.garaz" :layer="t.layer" :stops="t.stops" />
      <PowodPostoju v-else-if="t.powod" :powod="t.powod" :layer="t.layer" />
      <p v-else-if="znak.co !== 'zamowienia'">{{ znak.opis }}</p>
      <p v-if="t.zamowien">{{ zamowienia(t.zamowien) }}</p>
    </div>
  </div>
</template>

<style scoped>
.dymek-pojazdu {
  position: fixed;
  inset: auto;
  z-index: 8;
  width: min(450px, 100vw - 16px);
  margin: 0;
  padding: 0;
  overflow: visible;
  border: 0;
  background: none;
  color: var(--druk);
  filter: drop-shadow(0 5px 0 var(--linia)) drop-shadow(0 8px 14px rgb(9 18 38 / 0.45));
  pointer-events: auto;
}

/* Ogonek pokazuje, o którym wierszu mowa */
.obok::after {
  position: absolute;
  top: calc(var(--strzalka) - 9px);
  left: calc(100% - 1px);
  width: 9px;
  height: 18px;
  background: var(--biel);
  clip-path: polygon(0 0, 100% 50%, 0 100%);
  content: '';
}

.kartka {
  display: grid;
  gap: 7px;
  max-height: calc(100dvh - 16px);
  padding: 7px;
  border-radius: 13px;
  corner-shape: bevel;
  background: var(--biel);
}

.kartka > p {
  padding: 7px 9px 8px;
  font: 680 19px/1.15 var(--napis);
}
</style>
