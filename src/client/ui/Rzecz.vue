<script setup lang="ts">
import {computed} from 'vue'
import {isWear, tryOn} from '../../shared/catalog/rzeczy.ts'
import {garment} from '../../shared/catalog/ubrania.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {isRegional} from '../../shared/handel.ts'
import {profile} from '../profile.ts'
import {lookKey} from '../render/chars/figure.ts'
import {portrait} from '../render/chars/portrait.ts'
import type {Shape} from '../render/kit.ts'
import {goodsShape, hasShape, itemShape} from '../render/models/rzeczy.ts'
import Obraz from './Obraz.vue'
import {SKRZYNIE} from './skrzynie.ts'

/** Obrazek rzeczy ze sklepu albo towaru krainy. Ubranie pokazuje własna postać, bo na wieszaku nic by nie mówiło. */
const props = defineProps<{id?: string; towar?: Goods; wys: number; szer?: number; opis?: string}>()

const obraz = computed((): {klucz: string; ksztalt: () => Shape} | null => {
  const {id, towar} = props
  if (towar)
    return isRegional(towar)
      ? {klucz: `towar:${towar}`, ksztalt: () => goodsShape(towar)}
      : {klucz: `skrzynia:${towar}`, ksztalt: SKRZYNIE[towar]}
  if (!id) return null
  if (isWear(id)) {
    const glowa = ['glowa', 'oczy'].includes(garment(id)?.slot ?? '')
    const look = tryOn(glowa ? {...profile.look, wear: {}} : {...profile.look}, id)
    return {klucz: `strój:${glowa}:${lookKey(look)}`, ksztalt: () => portrait(look, glowa)}
  }
  return hasShape(id) ? {klucz: `rzecz:${id}`, ksztalt: () => itemShape(id)} : null
})
</script>

<template>
  <Obraz
    v-if="obraz"
    :klucz="obraz.klucz"
    :ksztalt="obraz.ksztalt"
    :widok="id && isWear(id) ? 'bok' : 'skos'"
    :wys="wys"
    :szer="szer ?? wys"
    :opis="opis"
  />
</template>
