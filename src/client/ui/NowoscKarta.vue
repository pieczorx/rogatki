<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Nowosc} from '../../shared/nowosci/index.ts'
import Ikona from './Ikona.vue'
import NowoscObraz from './NowoscObraz.vue'
import {RODZAJE} from './nowosciSlowa.ts'
import {uklad} from './uklad.ts'

/** Jedna nowość przedstawia się tam, gdzie gracz właśnie jest: obrazek, tytuł i zdanie */
defineProps<{n: Nowosc; ile?: number}>()
defineEmits<{zamknij: []; dalej: []}>()
</script>

<template>
  <article class="karta sciete" :aria-label="tr('Nowe: {co}', {co: tr(n.tytul)})">
    <div class="obrazek">
      <NowoscObraz :key="n.obraz" :obraz="n.obraz" :szer="uklad.ciasno ? 68 : 86" :wys="uklad.ciasno ? 62 : 76" />
      <b class="znaczek" :class="n.rodzaj">{{ RODZAJE[n.rodzaj] }}</b>
    </div>
    <div class="slowa">
      <h3>{{ tr(n.tytul) }}</h3>
      <p>{{ tr(n.opis) }}</p>
      <button v-if="(ile ?? 1) > 1" type="button" class="dalej" @click="$emit('dalej')">
        {{ tr('I jeszcze {n} {n|nowość|nowości|nowości}', {n: ile! - 1}) }} <Ikona znak="dalej" />
      </button>
    </div>
    <button type="button" class="precz" :aria-label="tr('Zamknij')" @click="$emit('zamknij')"><Ikona znak="zamknij" /></button>
  </article>
</template>

<style scoped>
.karta {
  --faza: 12px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) 36px;
  align-items: center;
  gap: 4px 13px;
  padding: 9px 4px 10px 10px;
  background: #fff;
  color: var(--druk);
  box-shadow: 0 3px 0 var(--linia);
  pointer-events: auto;
  animation: wpadnij 0.5s var(--sprezyna);
}

@keyframes wpadnij {
  from {
    opacity: 0;
    scale: 0.92;
    translate: 0 -10px;
  }
}

.obrazek {
  position: relative;
}

/* Naklejka na opakowaniu, a nie etykieta w tabeli */
.znaczek {
  position: absolute;
  top: -5px;
  left: -6px;
  rotate: -7deg;
}

h3 {
  font-size: 23px;
  line-height: 1;
}

p {
  margin-top: 3px;
  font-size: 15.5px;
  line-height: 1.28;
}

.precz {
  --ikona: 13px;
  display: grid;
  align-self: start;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: -8px 0 0 -8px;
  border: 0;
  background: none;
  color: var(--szary);
}

.precz:hover {
  color: var(--druk);
}

.dalej {
  --ikona: 13px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 32px;
  margin: 3px 0 -6px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--granat-j);
  font: 720 18px/1 var(--napis);
}

.dalej:hover {
  color: var(--druk);
}

.ciasno .karta {
  gap: 2px 10px;
  padding: 7px 2px 8px 8px;
}

.ciasno h3 {
  font-size: 21px;
}

.ciasno p {
  font-size: 15px;
  line-height: 1.22;
}
</style>
