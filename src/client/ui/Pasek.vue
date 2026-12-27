<script setup lang="ts">
/** Porównanie dwóch rzeczy bez tabelki: pasek to oglądany pojazd, a kreska to najlepszy z moich */
defineProps<{nazwa: string; ile: number; maks: number; moj?: number | null; napis: string}>()
</script>

<template>
  <div class="pasek">
    <span class="nazwa">{{ nazwa }}</span>
    <span class="miara" :class="{lepszy: moj != null && ile > moj, gorszy: moj != null && ile < moj}">
      <i :style="{width: `${Math.min(100, Math.max(2, (ile / maks) * 100))}%`}" />
      <b v-if="moj != null && moj > 0" :style="{left: `${Math.min(100, (moj / maks) * 100)}%`}" title="Mój najlepszy" />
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
  min-height: 25px;
  font: 650 19px/1 var(--napis);
}

.miara {
  position: relative;
  height: 14px;
  background: var(--papier-c);
}

i {
  display: block;
  height: 100%;
  background: var(--granat);
  transition: width 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.lepszy i {
  background: var(--zielen);
}

b {
  position: absolute;
  top: -4px;
  bottom: -4px;
  width: 4px;
  margin-left: -2px;
  background: var(--druk);
  box-shadow: 0 0 0 1.5px var(--biel);
}

.napis {
  text-align: right;
  font-weight: 750;
}
</style>
