<script setup lang="ts">
import {canUse} from '../../shared/balance.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {tory, ui} from '../state.ts'
import Klawisz from './Klawisz.vue'
import Przejscie from './Przejscie.vue'

/** Jak kłaść tory kolejowe. Czego na tym poziomie jeszcze nie wolno, tego tu nie ma. */
</script>

<template>
  <div class="opcje">
    <!-- Pad i strzałki zaczynają chodzenie po interfejsie właśnie tutaj -->
    <div role="group" :aria-label="tr('Jak kłaść tory')" data-start>
      <button type="button" class="drugi" :aria-pressed="tory.para" @click="tory.para = !tory.para">
        {{ tory.para ? tr('Dwa tory') : tr('Jeden tor') }}
        <Klawisz k="R" pad="R3" />
      </button>
      <button
        v-if="tory.para"
        type="button"
        class="drugi"
        :aria-pressed="tory.semafory"
        :title="tr('Pociągi trzymają się wtedy prawej strony')"
        @click="tory.semafory = !tory.semafory"
      >
        {{ tr('Semafory') }}
      </button>
      <button
        v-if="canUse('trakcja', ui.me?.level ?? 1)"
        type="button"
        class="drugi"
        :aria-pressed="tory.drut"
        :title="tr('Drut dla pociągów elektrycznych, od razu nad nowym torem')"
        @click="tory.drut = !tory.drut"
      >
        {{ tr('Z drutem') }}
      </button>
    </div>
    <Przejscie layer="rail" />
  </div>
</template>

<style scoped src="./opcje.css"></style>
