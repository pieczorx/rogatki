<script setup lang="ts">
import {computed} from 'vue'
import {yearAt} from '../../shared/climate.ts'
import type {Shape} from '../render/kit.ts'
import {serverNow} from '../state.ts'
import type {Widok} from './model.ts'
import Obraz from './Obraz.vue'
import {uklad} from './uklad.ts'

/**
 * Obrazek na górze panelu: makietka na tle nieba, od brzegu do brzegu arkusza.
 * W środku leży to, co trzeba wiedzieć od razu, na przykład ilu ludzi czeka.
 */
const props = withDefaults(
  defineProps<{
    klucz: string
    ksztalt: (kadr: number) => Shape
    opis?: string
    widok?: Widok
    wys?: number
    /** Makietka stoi w całości, bez dociągania ziemi do brzegów */ cala?: boolean
  }>(),
  {widok: 'bok', wys: 176}
)
/** Na telefonie panel ma najwyżej 60% ekranu, więc obrazek ustępuje treści */
/** Modele same bieleją zimą i żółkną jesienią, więc zdjęcie z lata nie może wisieć przez cały rok */
const rok = yearAt(serverNow())
const pora = [rok.bloom, rok.autumn, rok.bare, rok.snow].map(v => Math.round(v * 2)).join('')
const h = computed(() => Math.round(uklad.ciasno ? props.wys * (uklad.lezy ? 0.56 : 0.72) : props.wys))
</script>

<template>
  <div class="scena niebo" :class="{cala}" :style="{height: `${h}px`}">
    <Obraz :klucz="`${klucz}@${pora}`" :ksztalt="ksztalt" :widok="widok" :szer="416" :wys="h" :opis="opis" />
    <div v-if="$slots.default" class="na"><slot /></div>
  </div>
</template>

<style scoped>
.scena {
  position: relative;
  display: grid;
  flex: none;
  justify-items: center;
  align-items: end;
  overflow: hidden;
}

/* Margines zdjęcia chowa się za krawędzią, więc ziemia dochodzi do brzegu papieru */
.scena:not(.cala) :deep(.obraz) {
  width: 100% !important;
  object-fit: cover;
  object-position: 50% 100%;
  scale: 1.07;
  transform-origin: 50% 100%;
  translate: 0 4%;
}

.na {
  position: absolute;
  top: 16px;
  right: 12px;
  left: 12px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}
</style>
