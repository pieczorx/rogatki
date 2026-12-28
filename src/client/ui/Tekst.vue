<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {splitCoords} from '../../shared/wspolrzedne.ts'
import {postawZnacznik} from '../trop.ts'

/** Czyjaś wypowiedź, w której współrzędne są przyciskiem: klik stawia znacznik i prowadzi tam strzałka */
const props = defineProps<{t: string}>()
const ZNAKI = /^[.,;:!?)]+/
/** Kropka albo przecinek zaraz po współrzędnych idzie z nimi, bo sama potrafi spaść do nowej linijki */
const kawalki = computed(() =>
  splitCoords(props.t).map(({at, text}, i, wszystkie) => ({
    at,
    text: wszystkie[i - 1]?.at ? text.replace(ZNAKI, '') : text,
    ogon: at ? (ZNAKI.exec(wszystkie[i + 1]?.text ?? '')?.[0] ?? '') : ''
  }))
)
</script>

<template>
  <template v-for="(k, i) in kawalki" :key="i"
    ><span v-if="k.at" class="razem"
      ><button
        type="button"
        class="gdzie liczba"
        :title="tr('Postaw tu znacznik')"
        :aria-label="tr('Postaw znacznik: {gdzie}', {gdzie: k.text})"
        @click.stop="postawZnacznik(k.at.x, k.at.y)"
      >
        {{ k.text }}</button
      >{{ k.ogon }}</span
    ><template v-else>{{ k.text }}</template></template
  >
</template>

<style scoped>
.razem {
  white-space: nowrap;
}

.gdzie {
  display: inline-block;
  margin: 0 1px;
  padding: 3px 9px 2px;
  border: 0;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--zolty);
  box-shadow: 0 2px 0 var(--zolty-c);
  color: var(--druk);
  font: 760 18px/1.1 var(--napis);
  pointer-events: auto;
}

.gdzie:hover {
  filter: brightness(1.07);
}

.gdzie:active {
  translate: 0 2px;
  box-shadow: none;
}

/* Palec potrzebuje więcej miejsca niż mysz, ale linijka ma zostać tej samej wysokości */
@media (pointer: coarse) {
  .gdzie {
    position: relative;
  }

  .gdzie::after {
    position: absolute;
    inset: -9px -4px;
    content: '';
  }
}
</style>
