<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, watch} from 'vue'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {ui, wOknie} from '../state.ts'
import {world} from '../world.ts'
import {czekaTu, obejrzane, obok, swieze} from './nowosci.ts'
import NowoscKarta from './NowoscKarta.vue'

/** Nowy budynek albo przystanek przedstawia się sam, gdy ktoś pierwszy raz do niego podejdzie. Raz i na krótko. */
const BLISKO = 6
const CZAS = 11_000

const maRzeczy = computed(() => swieze.value.some(n => n.gdzie.some(g => 'rzecz' in g)))

function rozejrzyj(): void {
  const {me} = ui
  if (!me || !maRzeczy.value || obok.value || wOknie() || ui.tool || ui.drive || me.riding !== null || me.auto !== null) return
  const blisko = (x: number, y: number, bok = 1): boolean =>
    Math.max(Math.abs(x + bok / 2 - me.x), Math.abs(y + bok / 2 - me.y)) < BLISKO + bok / 2
  const obejrzyj = (rzecz: string): boolean => {
    const [n] = czekaTu([`rzecz:${rzecz}`])
    if (n) obok.value = n
    return !!n
  }
  for (const s of world.stations.values()) if (blisko(s.x, s.y) && obejrzyj(`przystanek:${stopTypeOf(s).id}`)) return
  for (const b of world.buildings.values()) if (blisko(b.x, b.y, buildingType(b.type).size) && obejrzyj(`budynek:${b.type}`)) return
}

let krok = 0
let koniec = 0
onMounted(() => (krok = window.setInterval(rozejrzyj, 1200)))
watch(obok, n => {
  clearTimeout(koniec)
  if (!n) return
  obejrzane([n.id])
  koniec = window.setTimeout(() => (obok.value = null), CZAS)
})
onBeforeUnmount(() => {
  clearInterval(krok)
  clearTimeout(koniec)
})
</script>

<template>
  <Transition name="obok">
    <NowoscKarta v-if="obok" :key="obok.id" class="obok" :n="obok" @zamknij="obok = null" />
  </Transition>
</template>

<style scoped>
.obok {
  width: 316px;
  margin-top: 8px;
  box-shadow:
    0 4px 0 var(--linia),
    var(--cien);
}

.ciasno .obok {
  width: 100%;
}

.obok-leave-active {
  transition:
    opacity 0.25s,
    translate 0.25s;
}

.obok-leave-to {
  opacity: 0;
  translate: -30px 0;
}
</style>
