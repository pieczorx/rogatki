<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import {profile} from '../profile.ts'
import Ikona from './Ikona.vue'
import Przelacznik from './Przelacznik.vue'

/** Suwaki głośności: te same przed wejściem do gry i w ustawieniach */
const SUWAKI = [
  ['glos', tr('Głośność'), 'dzwiek'],
  ['music', tr('Muzyka'), 'nuta'],
  ['sound', tr('Dźwięki'), 'megafon']
] as const

function ustaw(pole: (typeof SUWAKI)[number][0], e: Event): void {
  profile[pole] = (e.target as HTMLInputElement).valueAsNumber
  // Kto rusza suwakiem, ten chce coś usłyszeć
  profile.cisza = false
}
</script>

<template>
  <div class="dzwiek">
    <label v-for="[pole, nazwa, znak] in SUWAKI" :key="pole" class="suwak" :class="{cicho: profile.cisza}">
      <span><Ikona :znak="znak" /> {{ nazwa }}</span>
      <input
        :value="profile[pole]"
        type="range"
        min="0"
        max="1"
        step="0.05"
        :aria-valuetext="`${Math.round(profile[pole] * 100)}%`"
        @input="ustaw(pole, $event)"
      />
    </label>
    <Przelacznik :wlaczony="profile.cisza" @zmien="profile.cisza = $event">{{ tr('Wycisz grę') }}</Przelacznik>
  </div>
</template>

<style scoped>
.suwak {
  display: grid;
  grid-template-columns: 124px 1fr;
  align-items: center;
  gap: 12px;
  min-height: 50px;
  font: 700 22px/1 var(--napis);
}

.suwak span {
  --ikona: 22px;
  display: flex;
  align-items: center;
  gap: 9px;
}

.suwak input {
  min-width: 0;
}

.cicho input {
  opacity: 0.45;
}
</style>
