<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {statekType} from '../../shared/catalog/statki.ts'
import {openPanel, ster} from '../state.ts'
import {world} from '../world.ts'
import {atlas, rysujZnaki} from './mapa.ts'
import {rysujMisje} from './misje.ts'
import {mojeMiejsce} from './pamiec.ts'
import {rysujPlycizny} from './plycizny.ts'
import {rysujSklepy} from './sklepyObok.ts'
import {rysujTrase} from './trasaNaMapie.ts'
import {uklad} from './uklad.ts'
import {rysujZywioly} from './zywiolyNaMapie.ts'
import {rysujZnacznik, rysujZnacznikiZnajomych} from './znacznik.ts'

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
  if (!w || !c.checkVisibility({visibilityProperty: true})) return
  if (c.width !== Math.round(w * px) || c.height !== Math.round(h * px)) {
    c.width = Math.round(w * px)
    c.height = Math.round(h * px)
  }
  const ctx = c.getContext('2d')!
  const kadr = {...mojeMiejsce(), skala: uklad.ciasno ? 1.35 : 1.7, w, h, px}
  atlas.rysuj(ctx, kadr)
  const s = ster.statek?.helm ? world.statki.get(ster.statek.id) : undefined
  if (s) rysujPlycizny(ctx, kadr, statekType(s.info.type))
  rysujZnaki(ctx, kadr, {nazwy: false})
  rysujSklepy(ctx, kadr)
  rysujZywioly(ctx, kadr)
  rysujMisje(ctx, kadr, uklad.ciasno ? 6 : 8)
  rysujTrase(ctx, kadr)
  rysujZnacznikiZnajomych(ctx, kadr)
  rysujZnacznik(ctx, kadr)
}

onMounted(() => (petla = requestAnimationFrame(klatka)))
onBeforeUnmount(() => cancelAnimationFrame(petla))
</script>

<template>
  <button type="button" class="mapka" :title="tr('Mapa')" :aria-label="tr('Otwórz mapę')" @click="openPanel({kind: 'mapa'})">
    <canvas ref="plotno" class="sciete" />
    <svg class="polnoc" viewBox="0 0 14 14" aria-hidden="true">
      <path fill="#e2543c" d="M7 1l5 11-5-3z" />
      <path fill="#fff" d="M7 1L2 12l5-3z" />
    </svg>
  </button>
</template>

<style scoped>
/* Ośmiokąt z grubej ramki, jak kompas z zestawu małego odkrywcy */
.mapka {
  --faza: 26px;
  position: relative;
  display: block;
  width: 100%;
  padding: 5px;
  border: 0;
  border-radius: var(--faza);
  corner-shape: bevel;
  background:
    var(--scianki) center / 100% 100%,
    var(--granat);
  box-shadow:
    inset 0 1.5px 0 rgb(255 255 255 / 0.3),
    0 5px 0 var(--granat-c),
    var(--cien);
  transition: translate 0.35s var(--sprezyna);
}

.mapka:hover {
  translate: 0 -2px;
}

.mapka:active {
  translate: 0 2px;
}

@supports not (corner-shape: bevel) {
  .mapka {
    border-radius: 22px;
  }
}

canvas {
  --faza: 23px;
  display: block;
  width: 100%;
  aspect-ratio: 1;
  border: 2.5px solid #fff4d9;
  background: #17294d;
}

.polnoc {
  position: absolute;
  top: 9px;
  left: 50%;
  width: 18px;
  filter: drop-shadow(0 1px 1px rgb(9 18 38 / 0.8));
  translate: -50%;
}

.ciasno .mapka {
  --faza: 18px;
  padding: 4px;
}

.ciasno canvas {
  --faza: 16px;
}
</style>
