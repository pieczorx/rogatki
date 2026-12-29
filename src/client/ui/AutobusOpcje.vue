<script setup lang="ts">
import {computed} from 'vue'
import {TOOL_LEVEL} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {type BuildTool, toast, ui, useTool} from '../state.ts'
import Ikona from './Ikona.vue'
import PrzystanekOpcje from './PrzystanekOpcje.vue'

/** Wszystko, co stawia się dla autobusów i trolejbusów, pod jednym narzędziem. Same ulice już są. */
interface Rzecz {
  id: string
  nazwa: string
  reka: BuildTool
  poziom: number
}
const dom = (id: string, nazwa: string): Rzecz => ({id, nazwa, reka: {kind: 'budynek', type: id}, poziom: buildingType(id).level})
const RZECZY: readonly Rzecz[] = [
  {id: 'stacja', nazwa: tr('Przystanek'), reka: {kind: 'stacja', layer: 'bus'}, poziom: 1},
  {id: 'siec', nazwa: tr('Druty'), reka: {kind: 'siec'}, poziom: TOOL_LEVEL.trolejbus},
  dom('zajezdnia-autobusowa', tr('Zajezdnia')),
  dom('zajezdnia-trolejbusowa', tr('Trolejbusowa'))
]
const co = computed(() => (ui.tool?.kind === 'budynek' ? ui.tool.type.replace('-duza', '') : ui.tool?.kind))
const duza = computed(() => ui.tool?.kind === 'budynek' && ui.tool.type.endsWith('-duza'))

function wez({reka, poziom}: Rzecz): void {
  if (poziom > (ui.me?.level ?? 1)) toast(tr('Od poziomu {n}', {n: poziom}))
  else useTool({...reka})
}

function rozmiar(): void {
  if (ui.tool?.kind !== 'budynek') return
  const type = duza.value ? co.value! : `${co.value!}-duza`
  const {level} = buildingType(type)
  if (level > (ui.me?.level ?? 1)) toast(tr('Od poziomu {n}', {n: level}))
  else useTool({kind: 'budynek', type})
}
</script>

<template>
  <div class="opcje">
    <div role="group" :aria-label="tr('Co stawiasz')" data-start>
      <button v-for="r in RZECZY" :key="r.id" type="button" :aria-pressed="co === r.id" @click="wez(r)">
        <Ikona v-if="r.poziom > (ui.me?.level ?? 1)" znak="klodka" /> {{ r.nazwa }}
      </button>
      <button v-if="ui.tool?.kind === 'budynek'" type="button" class="drugi" @click="rozmiar">
        {{ duza ? tr('10 miejsc') : tr('4 miejsca') }}
      </button>
    </div>
    <PrzystanekOpcje v-if="co === 'stacja'" />
  </div>
</template>

<style scoped src="./opcje.css"></style>
