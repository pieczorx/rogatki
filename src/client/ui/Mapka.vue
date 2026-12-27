<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref} from 'vue'
import {openPanel, ui} from '../state.ts'
import Ikona from './Ikona.vue'
import {atlas, rysujZnaki} from './mapa.ts'
import {mojeMiejsce} from './pamiec.ts'
import {godzina} from './slowa.ts'

const plotno = ref<HTMLCanvasElement>()
let petla = 0
let ostatnio = 0

/** Kilkanaście razy na sekundę wystarczy: mapka ma pokazywać, gdzie jestem, a nie zabierać klatek grze */
function klatka(teraz: number): void {
  petla = requestAnimationFrame(klatka)
  const c = plotno.value
  if (!c || teraz - ostatnio < 70) return
  ostatnio = teraz
  const px = Math.min(2, devicePixelRatio || 1)
  const w = c.clientWidth
  const h = c.clientHeight
  if (!w) return
  if (c.width !== Math.round(w * px)) {
    c.width = Math.round(w * px)
    c.height = Math.round(h * px)
  }
  const ctx = c.getContext('2d')!
  const kadr = {...mojeMiejsce(), skala: 1.5, w, h, px}
  atlas.rysuj(ctx, kadr)
  rysujZnaki(ctx, kadr, {nazwy: false})
}

onMounted(() => (petla = requestAnimationFrame(klatka)))
onBeforeUnmount(() => cancelAnimationFrame(petla))
</script>

<template>
  <button type="button" class="mapka tablica" aria-label="Otwórz mapę" @click="openPanel({kind: 'mapa'})">
    <canvas ref="plotno" />
    <span class="polnoc" aria-hidden="true">N</span>
    <span class="dol liczba">
      <span>{{ godzina(ui.hour) }}</span>
      <span :title="`Osoby w grze: ${ui.online}`"><Ikona znak="osoba" opis="Osoby w grze" /> {{ ui.online }}</span>
    </span>
  </button>
</template>

<style scoped>
.mapka {
  position: relative;
  display: block;
  width: 184px;
  padding: 6px 6px 0;
  border: 0;
}

canvas {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  border-radius: 4px 4px 0 0;
  background: #efece2;
}

.polnoc {
  position: absolute;
  top: 9px;
  left: 50%;
  padding: 0 5px;
  border-radius: 3px;
  background: var(--granat);
  font: 750 15px/18px var(--napis);
  translate: -50%;
}

.dol {
  --ikona: 15px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 34px;
  padding: 0 10px 4px;
  font: 700 20px/1 var(--napis);
}

.dol span {
  display: flex;
  align-items: center;
  gap: 5px;
}

.ciasno .mapka {
  width: 104px;
  padding: 5px 5px 0;
}

.ciasno .dol {
  --ikona: 12px;
  height: 25px;
  padding: 0 5px 3px;
  font-size: 16px;
}

.lezy .mapka {
  width: 96px;
}
</style>
