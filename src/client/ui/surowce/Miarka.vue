<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {liczba} from '../slowa.ts'

/** Ile towaru leży i ile się zmieści. Chorągiewka stoi przy zapasie na budowy, a kreski zaczynają się tam, gdzie właściciel zabronił dokładać. */
const props = defineProps<{
  ile: number
  miejsce: number
  limit?: number
  zapas?: number
  /** Pełny wagon to dobra wiadomość, a pełny plac zła */
  wozi?: boolean
}>()

const limit = computed(() => Math.min(props.limit ?? props.miejsce, props.miejsce))
const czesc = (n: number): string => `${Math.min(100, (n / Math.max(1, props.miejsce)) * 100)}%`
const pelno = computed(() => !props.wozi && props.ile >= limit.value)
const opis = computed(() => {
  const ile = tr('{n} z {z}', {n: liczba(props.ile), z: liczba(limit.value)})
  return props.zapas ? `${ile}, ${tr('zapas {n}', {n: liczba(props.zapas)})}` : ile
})
</script>

<template>
  <span class="miarka" :class="{pelno}" role="img" :aria-label="opis" :title="opis">
    <i :style="{width: ile >= 1 ? `max(4px, ${czesc(ile)})` : '0'}" />
    <u v-if="limit < miejsce" :style="{left: czesc(limit)}" />
    <b v-if="zapas" :style="{left: czesc(zapas)}" />
  </span>
</template>

<style scoped>
.miarka {
  position: relative;
  display: block;
  height: 12px;
  background: #ddd2ba;
}

i {
  position: absolute;
  inset: 0 auto 0 0;
  background: var(--granat-j);
  transition: width 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
}

/* Pełny ma inny kolor i zębaty koniec, więc widać go także bez rozróżniania barw */
.pelno i {
  background: repeating-linear-gradient(115deg, var(--czerwien-c) 0 7px, #d5634f 7px 11px);
}

u {
  position: absolute;
  inset: 0 0 0 auto;
  background: repeating-linear-gradient(115deg, #b9ad92 0 3px, #ebe3d0 3px 8px);
}

b {
  position: absolute;
  top: -6px;
  bottom: 0;
  width: 2px;
  margin-left: -1px;
  background: var(--druk);
}

b::after {
  position: absolute;
  top: 0;
  left: 2px;
  width: 9px;
  height: 7px;
  background: var(--druk);
  clip-path: polygon(0 0, 100% 50%, 0 100%);
  content: '';
}
</style>