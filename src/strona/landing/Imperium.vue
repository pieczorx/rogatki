<script setup lang="ts">
import {useHere} from '../strona.ts'
import {KONTO, TRESC} from '../tresc/landing.ts'
import Przypiety from './Przypiety.vue'

/** Mały dodatek do szlabanu: od trawnika do metropolii, z kontem w rogu */
const {lang} = useHere()
const t = TRESC[lang].imperium
</script>

<template>
  <Przypiety scena="imperium" :kroki="t.kroki" :obrazy="t.obrazy" :jasne="[4]" :konto="KONTO">
    <p class="licznik" aria-hidden="true"><small>{{ t.konto }}</small> <span data-kwota>0 zł</span></p>
  </Przypiety>
</template>
