<script setup lang="ts">
import {onBeforeUnmount, shallowRef} from 'vue'
import {ozdobaType} from '../../../shared/catalog/ozdoby.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {act, openPanel} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'

const props = defineProps<{id: number}>()
const o = shallowRef(world.ozdoby.get(props.id))
const stop = [
  world.on('ozdoba', n => void (n.id === props.id && (o.value = n))),
  world.on('ozdoba-gone', n => void (n.id === props.id && openPanel(null)))
]
onBeforeUnmount(() => stop.forEach(s => s()))
</script>

<template>
  <Arkusz v-if="o" :tytul="tr(ozdobaType(o.type).name)">
    <section class="sekcja">
      <button v-if="ozdobaType(o.type).image" type="button" class="guzik" @click="openPanel({kind: 'baner', id: o.id})">
        {{ tr('Własna grafika') }}
      </button>
      <button type="button" class="guzik" @click="act({t: 'zabierz-ozdobe', id: o.id})">{{ tr('Zabierz') }}</button>
    </section>
  </Arkusz>
</template>
