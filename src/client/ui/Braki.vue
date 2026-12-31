<script setup lang="ts">
import {GOODS} from '../../shared/catalog/types.ts'
import type {BrakTowaru} from '../../shared/surowce.ts'
import {brakSlownie, skadWziac} from './dostawy.ts'

/** Czego brakuje na dom albo statek, ile już jest i kto to zrobi: bez tego odmowa byłaby zagadką */
defineProps<{
  braki: readonly BrakTowaru[]
  /** Bez magazynu w radzie, gdy każdy wiersz jest na wagę złota */
  krotko?: boolean
}>()
</script>

<template>
  <ul class="braki">
    <li v-for="b in braki" :key="b.goods">
      <i :style="{background: GOODS[b.goods].color}" />
      <span
        ><b>{{ brakSlownie(b) }}</b> {{ skadWziac(b.goods, krotko) }}</span
      >
    </li>
  </ul>
</template>

<style scoped>
.braki {
  display: grid;
  gap: 4px;
  font-size: 16px;
  font-weight: 520;
  line-height: 1.25;
}

li {
  display: flex;
  align-items: baseline;
  gap: 7px;
}

i {
  flex: none;
  width: 11px;
  height: 11px;
  border: 1.5px solid currentcolor;
}

b {
  color: var(--braki, var(--czerwien-c));
  font-weight: 680;
}
</style>
