<script setup lang="ts">
import {computed} from 'vue'
import {garment} from '../../shared/catalog/ubrania.ts'
import {profile} from '../profile.ts'
import {loneGarment} from '../render/chars/ubrania.ts'
import Obraz from './Obraz.vue'
import Rzecz from './Rzecz.vue'

/** Samo ubranie na niewidzialnym manekinie w rozmiarze własnej postaci */
const props = defineProps<{id: string; wys: number; szer?: number}>()

const g = computed(() => garment(props.id))
</script>

<template>
  <Obraz
    v-if="g && g.cut !== 'dawne'"
    :klucz="`ubranie:${id}:${profile.look.body}`"
    :ksztalt="() => loneGarment(profile.look, g!)"
    :widok="g.slot === 'stopy' ? 'skos' : 'bok'"
    :wys="wys"
    :szer="szer ?? wys"
  />
  <Rzecz v-else :id="id" :wys="wys" :szer="szer ?? wys" />
</template>
