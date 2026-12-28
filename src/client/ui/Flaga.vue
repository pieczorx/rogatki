<script setup lang="ts">
import {computed} from 'vue'
import {locale} from '../../shared/i18n/tlumacz.ts'
import {countryName, flagOf} from '../../shared/kraje.ts'

/** Flaga przy imieniu, wysoka jak litery obok. Bez kraju nie ma nic, więc można ją wstawić przy każdym. */
const props = defineProps<{
  kraj: string | undefined
  /** Wysokość w pikselach zamiast wysokości liter */
  wys?: number
  /** Stoi za imieniem, a nie przed nim */
  za?: boolean
  /** Pusty napis, gdy nazwa kraju stoi już obok */
  opis?: string
}>()
const nazwa = computed(() => props.opis ?? countryName(props.kraj ?? '', locale()))
</script>

<template>
  <img
    v-if="kraj"
    class="flaga"
    :class="{przed: !wys && !za, za}"
    :src="flagOf(kraj)"
    :alt="nazwa"
    :title="nazwa || undefined"
    :style="wys ? {height: `${wys}px`} : undefined"
    width="24"
    height="16"
    loading="lazy"
    decoding="async"
    draggable="false"
  />
</template>

<style scoped>
/* Kształt zostaje prawdziwy: żadnych zaokrągleń ani ścięć, tylko cienka ramka, bez której białe pola znikają w tle */
.flaga {
  display: inline-block;
  flex: none;
  width: auto;
  height: 0.72em;
  aspect-ratio: 3 / 2;
  vertical-align: -0.02em;
  box-shadow: 0 0 0 1px rgb(16 31 60 / 0.5);
}

/* W zdaniu sama spacja to za mało odstępu */
.przed {
  margin-inline-end: 0.18em;
}

.za {
  margin-inline-start: 0.18em;
}
</style>
