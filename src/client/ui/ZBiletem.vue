<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {oBilecieZ} from '../bilet.ts'
import {ui} from '../state.ts'
import Ikona from './Ikona.vue'
import {kwota} from './slowa.ts'

/** Stoi tam, gdzie zwykle cena: tej rzeczy bez biletu się nie kupi. Mówi też, czego jeszcze brakuje, i prowadzi do panelu biletu. */
const props = defineProps<{
  cena: number
  poziom: number
  /** Klucz do statystyk, taki jak przy zakupach: `auto:maluch`, a budynek sam swój typ */
  rzecz: string
}>()
const zaWczesnie = computed(() => props.poziom > (ui.me?.level ?? 1))
</script>

<template>
  <button type="button" class="z-biletem" @click="oBilecieZ(rzecz)">
    <Ikona znak="bilet" />
    <span class="opis">
      {{ tr('Z biletem miesięcznym') }}
      <small v-if="zaWczesnie"><Ikona znak="klodka" /> {{ tr('i od poziomu {n}', {n: poziom}) }}</small>
      <small v-else>{{ tr('w grze kosztuje {cena}', {cena: kwota(cena)}) }}</small>
    </span>
    <span class="dalej">{{ tr('Zobacz bilet') }}</span>
  </button>
</template>

<style scoped>
.z-biletem {
  --ikona: 34px;
  display: flex;
  align-items: stretch;
  width: 100%;
  min-height: 56px;
  padding: 0;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: var(--granat);
  color: #fff;
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.18),
    0 4px 0 var(--granat-c);
  font: 700 23px/1 var(--napis);
  text-align: left;
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.1s;
}

.z-biletem > .ikona {
  align-self: center;
  margin-left: 12px;
  color: var(--zolty);
  rotate: -9deg;
}

.opis {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  min-width: 0;
  padding: 8px 10px;
}

small {
  --ikona: 14px;
  display: flex;
  align-items: center;
  gap: 5px;
  color: #cfdcf3;
  font: 620 17px/1 var(--napis);
}

.dalej {
  display: grid;
  flex: none;
  place-items: center;
  padding: 8px 15px;
  border-left: 2px dashed rgb(255 255 255 / 0.5);
  border-radius: 0 9px 9px 0;
  corner-shape: bevel;
  background: var(--zolty);
  color: var(--druk);
  text-align: center;
}

.z-biletem:hover {
  translate: 0 -1px;
}

.z-biletem:hover .dalej {
  background: var(--zolty-j);
}

.z-biletem:active {
  translate: 0 4px;
  box-shadow: none;
  transition-duration: 0.05s;
}
</style>
