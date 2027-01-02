<script setup lang="ts">
import {computed} from 'vue'
import {canUse} from '../../shared/balance.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {odkryte} from '../odkrywanie.ts'
import {przejscie} from '../przejscie.ts'
import {tory, ui} from '../state.ts'
import Klawisz from './Klawisz.vue'
import Laczenie from './Laczenie.vue'
import Przejscie from './Przejscie.vue'

/** Jak kłaść tory kolejowe. Czego na tym poziomie jeszcze nie wolno, tego tu nie ma, a przy pierwszej linii nie ma niczego. */
const opcje = computed(() => odkryte('drugi-tor', ui.me))
</script>

<template>
  <div v-if="opcje || przejscie.nad" class="opcje">
    <!-- Pad i strzałki zaczynają chodzenie po interfejsie właśnie tutaj -->
    <div v-if="opcje" role="group" :aria-label="tr('Jak kłaść tory')" data-start>
      <button type="button" class="drugi" :aria-pressed="tory.para" @click="tory.para = !tory.para">
        {{ tory.para ? tr('Dwa tory') : tr('Jeden tor') }}
        <Klawisz k="R" pad="R3" />
      </button>
      <button
        v-if="tory.para"
        type="button"
        class="drugi"
        :aria-pressed="tory.semafory"
        :title="tr('Po semaforze co kawałek, żeby jeden pociąg nie wjechał w drugi')"
        @click="tory.semafory = !tory.semafory"
      >
        {{ tr('Semafory') }}
      </button>
      <button
        v-if="tory.para"
        type="button"
        class="drugi"
        :aria-pressed="tory.znaki"
        :title="tr('Na każdym torze staje znak kierunku, więc pociągi jeżdżą tylko prawym')"
        @click="tory.znaki = !tory.znaki"
      >
        {{ tr('Ruch prawostronny') }}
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
      <Laczenie />
    </div>
    <Przejscie />
  </div>
</template>

<style scoped src="./opcje.css"></style>
