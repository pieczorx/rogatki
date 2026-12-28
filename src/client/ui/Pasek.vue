<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'

/** Porównanie dwóch rzeczy bez tabelki: pasek to oglądany pojazd, a kreska to najlepszy z moich */
defineProps<{nazwa: string; ile: number; maks: number; moj?: number | null; napis: string}>()
</script>

<template>
  <div class="pasek">
    <span class="nazwa">{{ nazwa }}</span>
    <span class="miara" :class="{lepszy: moj != null && ile > moj, gorszy: moj != null && ile < moj}">
      <i :style="{width: `${Math.min(100, Math.max(2, (ile / maks) * 100))}%`}" />
      <b v-if="moj != null && moj > 0" :style="{left: `${Math.min(100, (moj / maks) * 100)}%`}" :title="tr('Mój najlepszy')" />
    </span>
    <span class="napis liczba">{{ napis }}</span>
  </div>
</template>

<style scoped>
.pasek {
  display: grid;
  grid-template-columns: 76px 1fr 84px;
  align-items: center;
  gap: 10px;
  min-height: 27px;
  font: 700 19px/1 var(--napis);
}

/* Z segmentów, jak prędkościomierz na pulpicie */
.miara {
  position: relative;
  height: 14px;
  background: repeating-linear-gradient(90deg, #ddd2ba 0 9px, transparent 9px 12px);
}

i {
  display: block;
  height: 100%;
  background: repeating-linear-gradient(90deg, var(--granat-j) 0 9px, transparent 9px 12px);
  transition: width 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.lepszy i {
  background: repeating-linear-gradient(90deg, var(--zielen) 0 9px, transparent 9px 12px);
}

b {
  position: absolute;
  top: -5px;
  width: 12px;
  height: 10px;
  margin-left: -6px;
  background: var(--druk);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}

.napis {
  text-align: right;
  font-weight: 780;
}
</style>
