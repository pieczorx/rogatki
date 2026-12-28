<script setup lang="ts">
import {guzik, sony} from './guzikiPada.ts'
import Ikona from './Ikona.vue'

/** Podpowiedź klawisza. Na padzie zamienia się w jego przycisk, a na dotyku znika. */
defineProps<{k: string; pad?: string}>()
</script>

<template>
  <span class="klawisz" aria-hidden="true">
    <kbd :class="{sam: !pad}">{{ k }}</kbd>
    <span v-if="pad" class="przycisk">
      <Ikona v-if="sony && (pad === 'krzyzyk' || pad === 'kolko')" :znak="pad" />
      <template v-else>{{ guzik(pad) }}</template>
    </span>
  </span>
</template>

<style scoped>
.klawisz {
  display: inline-flex;
  flex: none;
}

/* Klawisz z boczną ścianką, jak prawdziwy */
kbd,
.przycisk {
  display: grid;
  place-items: center;
  min-width: 26px;
  height: 25px;
  padding: 1px 7px 0;
  border-radius: 5px;
  corner-shape: bevel;
  background: #fff;
  color: var(--druk);
  box-shadow: 0 2.5px 0 rgb(27 35 56 / 0.4);
  font: 760 17px/1 var(--napis);
}

.przycisk {
  --ikona: 15px;
  display: none;
  padding: 0 6px;
  border-radius: 13px;
  corner-shape: round;
}

:root[data-wejscie='pad'] kbd {
  display: none;
}

:root[data-wejscie='pad'] .przycisk {
  display: grid;
}

:root[data-wejscie='dotyk'] .klawisz {
  display: none;
}

/* Zanim ktoś dotknie ekranu, gra zakłada mysz, a telefon jej nie ma */
@media (pointer: coarse) {
  :root[data-wejscie='mysz'] .klawisz {
    display: none;
  }
}
</style>
