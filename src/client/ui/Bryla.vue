<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {type NazwaBryly, obrocona} from './bryly.ts'
import {type Widok, zdjecie} from './model.ts'

/**
 * Trójwymiarowa ikona. Stoi nieruchomo jako jeden obrazek, a po najechaniu na jej przycisk robi piruet.
 * Klatki piruetu powstają dopiero przy pierwszym najechaniu, więc kto nie najedzie, ten za nie nie płaci.
 */
const props = withDefaults(
  defineProps<{
    znak: NazwaBryly
    wys: number
    widok?: Widok
    /** Zmiana na true to też piruet: narzędzie właśnie trafiło do ręki */
    wybrana?: boolean
    opis?: string
  }>(),
  {widok: 'dom'}
)

const KLATEK = 22
const CZAS = 850
const spokoj = matchMedia('(prefers-reduced-motion: reduce)')

const plotno = ref<HTMLCanvasElement>()
let przycisk: HTMLElement | null = null
let klatki: (HTMLCanvasElement | null)[] = []
let petla = 0
let numer = 0

const klatka = async (i: number): Promise<HTMLCanvasElement | null> => {
  const {znak, wys, widok} = props
  const px = Math.min(2, devicePixelRatio || 1)
  return zdjecie({klucz: `bryla:${znak}:${i}:${wys}:${widok}:${px}`, ksztalt: () => obrocona(znak, i / KLATEK)!, widok, w: wys, h: wys})
}

function wstaw(obraz: HTMLCanvasElement | null | undefined): void {
  const c = plotno.value
  if (!c || !obraz) return
  if (c.width !== obraz.width) {
    c.width = obraz.width
    c.height = obraz.height
  }
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, c.width, c.height)
  ctx.drawImage(obraz, 0, 0)
}

async function ustaw(): Promise<void> {
  const moj = ++numer
  cancelAnimationFrame(petla)
  petla = 0
  klatki = []
  const obraz = await klatka(0)
  if (moj === numer) wstaw(obraz)
}

async function piruet(): Promise<void> {
  if (petla || spokoj.matches) return
  const moj = numer
  if (!klatki.length) klatki = await Promise.all(Array.from({length: KLATEK}, (_, i) => klatka(i)))
  if (moj !== numer || petla) return
  const od = performance.now()
  const krok = (teraz: number): void => {
    const t = Math.min(1, (teraz - od) / CZAS)
    // Rozpęd i hamowanie, bo równy obrót wygląda jak wskaźnik ładowania
    const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
    wstaw(klatki[Math.round(e * KLATEK) % KLATEK])
    petla = t < 1 ? requestAnimationFrame(krok) : 0
  }
  petla = requestAnimationFrame(krok)
}

const najechano = (e: PointerEvent): void => {
  if (e.pointerType === 'mouse') void piruet()
}

onMounted(() => {
  void ustaw()
  przycisk = plotno.value!.closest('button')
  przycisk?.addEventListener('pointerenter', najechano)
})
onBeforeUnmount(() => {
  numer++
  cancelAnimationFrame(petla)
  przycisk?.removeEventListener('pointerenter', najechano)
})
watch(() => [props.znak, props.wys, props.widok], ustaw)
watch(
  () => props.wybrana,
  jest => jest && void piruet()
)
</script>

<template>
  <canvas
    ref="plotno"
    class="bryla"
    :style="{width: `${wys}px`, height: `${wys}px`}"
    :role="opis ? 'img' : undefined"
    :aria-label="opis"
    :aria-hidden="opis ? undefined : 'true'"
  />
</template>

<style scoped>
.bryla {
  display: block;
  flex: none;
}
</style>
