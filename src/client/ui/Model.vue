<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'
import type {Vehicle} from '../../shared/catalog/types.ts'
import {buildingShape} from '../render/models/index.ts'
import {zTowarem} from '../render/models/zapas.ts'
import {statekShape} from '../render/statki/index.ts'
import {pojazdZTowarem, vehicleWhole} from '../render/vehicles/index.ts'
import {type Widok, type Zdjecie, zdjecie} from './model.ts'

/**
 * Obrazek modelu 3D. Rysuje się dopiero, gdy wjedzie na ekran, a potem czeka w pamięci,
 * więc lista stu pojazdów kosztuje tyle, ile kilka widocznych.
 */
const props = defineProps<{
  pojazd?: Vehicle
  malowanie?: {body: string; accent: string}
  /** Zapełnienie prawdziwego pociągu, 0-1; bez niego obrazek pokazuje pojazd jak z katalogu */
  ludzie?: number
  budynek?: string
  szer?: number
  wys: number
  widok?: Widok
  skala?: number
  przytnij?: boolean
  opis?: string
}>()

const plotno = ref<HTMLCanvasElement>()
let widac = false
let numer = 0
let obserwator: IntersectionObserver | null = null

function zamowienie(): Zdjecie | null {
  const {pojazd: v, budynek: b, malowanie: m, szer = null, wys, skala, przytnij} = props
  const widok = props.widok ?? (b ? 'dom' : 'skos')
  const rozmiar = [szer, wys, widok, skala, przytnij, Math.min(2, devicePixelRatio || 1)].join()
  if (v) {
    // Pięć stopni starcza, a każda osoba osobno to byłby nowy obrazek co sekundę
    const tlok = props.ludzie === undefined ? undefined : Math.ceil(props.ludzie * 4) / 4
    return {
      klucz: `${v.id}|${m?.body}${m?.accent}|${tlok}|${rozmiar}`,
      ksztalt: () => {
        if (v.class === 'statek') return statekShape(v.id.slice(v.id.indexOf(':') + 1), m?.body ?? v.look.colors.body)
        return tlok === undefined ? pojazdZTowarem(v, m) : vehicleWhole(v, m, tlok)
      },
      widok,
      w: szer,
      h: wys,
      skala,
      przytnij
    }
  }
  if (b) return {klucz: `b:${b}|${rozmiar}`, ksztalt: () => zTowarem(buildingShape(b, 7), b), widok, w: szer, h: wys}
  return null
}

async function rysuj(): Promise<void> {
  const z = zamowienie()
  if (!widac || !z) return
  const moj = ++numer
  const obraz = await zdjecie(z)
  const cel = plotno.value
  // W międzyczasie karta mogła dostać inny pojazd albo zniknąć
  if (!obraz || moj !== numer || !cel) return
  cel.width = obraz.width
  cel.height = obraz.height
  if (!props.szer) cel.style.width = `${(obraz.width / obraz.height) * props.wys}px`
  cel.getContext('2d')?.drawImage(obraz, 0, 0)
}

onMounted(() => {
  obserwator = new IntersectionObserver(
    wpisy => {
      widac = wpisy.at(-1)!.isIntersecting
      if (widac) void rysuj()
    },
    {rootMargin: '120px'}
  )
  obserwator.observe(plotno.value!)
})
onBeforeUnmount(() => obserwator?.disconnect())
watch(props, rysuj)
</script>

<template>
  <canvas
    ref="plotno"
    class="model"
    :data-rzecz="pojazd ? (pojazd.class === 'statek' ? pojazd.id : `pojazd:${pojazd.id}`) : budynek && `budynek:${budynek}`"
    :style="{width: szer ? `${szer}px` : undefined, height: `${wys}px`}"
    :role="opis ? 'img' : undefined"
    :aria-label="opis"
    :aria-hidden="opis ? undefined : 'true'"
  />
</template>

<style scoped>
.model {
  display: block;
  flex: none;
  max-width: 100%;
  object-fit: contain;
}
</style>
