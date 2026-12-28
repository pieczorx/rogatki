<script setup lang="ts">
import {computed} from 'vue'
import {isWear, tryOn} from '../../shared/catalog/rzeczy.ts'
import {garment} from '../../shared/catalog/ubrania.ts'
import {GOODS, type Goods, type RegionGoods} from '../../shared/catalog/types.ts'
import {isRegional} from '../../shared/handel.ts'
import {profile} from '../profile.ts'
import {lookKey} from '../render/chars/figure.ts'
import {portrait} from '../render/chars/portrait.ts'
import {Shape} from '../render/kit.ts'
import {goodsShape, hasShape, itemShape} from '../render/models/rzeczy.ts'
import Obraz from './Obraz.vue'

/** Obrazek rzeczy ze sklepu albo towaru krainy. Ubranie pokazuje własna postać, bo na wieszaku nic by nie mówiło. */
const props = defineProps<{id?: string; towar?: Goods; wys: number; szer?: number; opis?: string}>()

/** Stal i deski nie mają własnej bryły, tylko skrzynię w swoim kolorze */
function skrzynia(kolor: string): Shape {
  const s = new Shape().look({season: 'czysty'}).bevel(0, 0, 0, 0.4, 0.36, 0.4, '#c99a5f', {r: 0.03, bottom: true})
  for (const h of [0.03, 0.27]) s.box(0, h, 0, 0.424, 0.06, 0.424, '#8a5f3c')
  return s.box(0, 0.36, 0, 0.32, 0.1, 0.32, kolor)
}

const obraz = computed((): {klucz: string; ksztalt: () => Shape} | null => {
  const {id, towar} = props
  if (towar)
    return isRegional(towar)
      ? {klucz: `towar:${towar}`, ksztalt: () => goodsShape(towar as RegionGoods)}
      : {klucz: `skrzynia:${towar}`, ksztalt: () => skrzynia(GOODS[towar].color)}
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
