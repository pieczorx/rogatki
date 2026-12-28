<script setup lang="ts">
import type {Krok} from '../tresc/landing.ts'
import Plakat from './Plakat.vue'

/**
 * Rozdział przypięty do ekranu: przewijanie przesuwa czas sceny, a zdania zmieniają się po kolei.
 * Bez skryptów to zwykłe obrazy z podpisami, jeden pod drugim.
 */
const {jasne = [], konto} = defineProps<{
  scena: string
  kroki: readonly Krok[]
  obrazy: readonly string[]
  jasne?: readonly number[]
  /** Stan konta w każdym kroku, gdy scena opowiada o bogaceniu się */
  konto?: readonly number[]
}>()
</script>

<template>
  <section class="rozdzial przypiety" :data-scena="scena" :style="{'--ile': kroki.length}">
    <div class="ekran">
      <div v-for="(k, i) in kroki" :key="i" class="krok" :class="{jest: i === 0, jasny: jasne.includes(i)}" :data-konto="konto?.[i]">
        <Plakat :nazwa="`${scena}-${i + 1}`" :opis="obrazy[i]!" />
        <div class="napis">
          <component :is="i ? 'h3' : 'h2'" class="wielki">{{ k.tytul }}</component>
          <p v-if="k.tekst">{{ k.tekst }}</p>
          <slot name="krok" :nr="i" />
        </div>
      </div>
      <slot />
    </div>
  </section>
</template>
