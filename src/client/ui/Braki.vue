<script setup lang="ts">
import {ref} from 'vue'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {BrakTowaru} from '../../shared/surowce.ts'
import {brakSlownie, skadWziac} from './dostawy.ts'
import Skad from './Skad.vue'
import {nazwaTowaru} from './surowce.ts'

/** Czego brakuje na dom albo statek, ile już jest i kto to zrobi: bez tego odmowa byłaby zagadką */
defineProps<{
  braki: readonly BrakTowaru[]
  /** Bez magazynu w radzie, gdy każdy wiersz jest na wagę złota */
  krotko?: boolean
  /** Na ciemnej karcie narzędzia */
  ciemno?: boolean
}>()
const otwarty = ref<Goods | null>(null)
</script>

<template>
  <div class="braki">
    <ul>
      <li v-for="b in braki" :key="b.goods">
        <i :style="{background: GOODS[b.goods].color}" />
        <span><b>{{ brakSlownie(b) }}</b> {{ skadWziac(b.goods, krotko) }}</span>
        <button
          type="button"
          class="pytaj"
          :aria-expanded="otwarty === b.goods"
          :aria-label="tr('Skąd to jest: {co}', {co: nazwaTowaru(b.goods)})"
          @click="otwarty = otwarty === b.goods ? null : b.goods"
        >
          {{ otwarty === b.goods ? tr('Zwiń', undefined, 'skąd') : tr('Skąd to?') }}
        </button>
      </li>
    </ul>
    <Skad v-if="otwarty && braki.some(b => b.goods === otwarty)" :towar="otwarty" :ciemno="ciemno" />
  </div>
</template>

<style scoped>
.braki {
  display: grid;
  gap: 6px;
  font-size: 16px;
  font-weight: 520;
  line-height: 1.25;
}

ul {
  display: grid;
  gap: 4px;
}

li {
  display: flex;
  align-items: baseline;
  gap: 7px;
}

li span {
  flex: 1;
}

.pytaj {
  flex: none;
  align-self: center;
  min-height: 34px;
  padding: 3px 11px 2px;
  border: 0;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--zolty);
  color: var(--druk);
  font: 740 17px/1 var(--napis);
  pointer-events: auto;
}

.pytaj:hover {
  background: var(--zolty-j);
}

.dotyk .pytaj {
  min-height: 44px;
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
