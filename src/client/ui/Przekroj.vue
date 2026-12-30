<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {osieTorow, PAS, type Przekroj} from '../../shared/pasy.ts'
import {przekrojWezla} from '../../shared/wezly.ts'

/** Droga z góry, narysowana z tych samych liczb co ta w świecie: pasy, strzałki i to, co rozdziela kierunki */
const props = defineProps<{id: number}>()

const p = computed((): Przekroj => przekrojWezla(props.id)!)
const wide = computed(() => p.value.half * 2 + 0.16)
const x0 = computed(() => p.value.wide / 2 - p.value.half - 0.08)
const linie = computed(() =>
  p.value.pasy.slice(1).flatMap((q, i) => {
    const a = p.value.pasy[i]!
    return a.way === q.way ? [(a.at + q.at) / 2] : []
  })
)
const srodek = computed(() => {
  const i = p.value.pasy.findIndex((q, j) => j > 0 && q.way !== p.value.pasy[j - 1]!.way)
  if (i < 0) return null
  const [a, b] = [p.value.pasy[i - 1]!.at + PAS / 2, p.value.pasy[i]!.at - PAS / 2]
  return {a, b, mid: (a + b) / 2}
})
const tory = computed(() => osieTorow(p.value))
const strzalka = (at: number, way: number): string =>
  way > 0
    ? `M${at} .3 L${at + 0.075} .46 H${at + 0.026} V.78 H${at - 0.026} V.46 H${at - 0.075}Z`
    : `M${at} .8 L${at - 0.075} .64 H${at - 0.026} V.32 H${at + 0.026} V.64 H${at + 0.075}Z`
</script>

<template>
  <svg :viewBox="`${x0} 0 ${wide} 1.1`" preserveAspectRatio="none" role="img" :aria-label="tr(p.name)">
    <rect :x="x0" y="0" :width="wide" height="1.1" fill="#86b84a" />
    <rect :x="p.wide / 2 - p.half" y="0" :width="p.half * 2" height="1.1" fill="#565b69" />
    <template v-if="srodek">
      <g v-if="p.srodek === 'linia'" fill="#f6f3ea">
        <rect :x="srodek.mid - 0.022" y="0" width=".014" height="1.1" />
        <rect :x="srodek.mid + 0.008" y="0" width=".014" height="1.1" />
      </g>
      <rect v-else-if="p.srodek === 'bariera'" :x="srodek.mid - 0.03" y="0" width=".06" height="1.1" fill="#dcd8cd" />
      <template v-else>
        <rect :x="srodek.a" y="0" :width="srodek.b - srodek.a" height="1.1" fill="#e2dccf" />
        <rect :x="srodek.a + 0.03" y="0" :width="srodek.b - srodek.a - 0.06" height="1.1" fill="#7fb24b" />
        <g v-if="p.srodek === 'torowisko'">
          <template v-for="c in tory" :key="c">
            <rect v-for="i in 5" :key="i" :x="srodek.mid + c - 0.16" :y="i * 0.22 - 0.16" width=".32" height=".06" fill="#8a6a4a" />
            <rect :x="srodek.mid + c - 0.11" y="0" width=".03" height="1.1" fill="#e8eef5" />
            <rect :x="srodek.mid + c + 0.08" y="0" width=".03" height="1.1" fill="#e8eef5" />
          </template>
        </g>
      </template>
    </template>
    <template v-for="(q, i) in p.pasy" :key="i">
      <rect v-if="q.rodzaj === 'bus'" :x="q.at - PAS / 2 + 0.01" y="0" :width="PAS - 0.02" height="1.1" fill="#a5544a" />
      <path :d="strzalka(q.at, q.way)" fill="#f6f3ea" />
    </template>
    <template v-for="x in linie" :key="x">
      <rect :x="x - 0.011" y="0" width=".022" height=".2" fill="#f6f3ea" />
      <rect :x="x - 0.011" y=".4" width=".022" height=".3" fill="#f6f3ea" />
      <rect :x="x - 0.011" y=".9" width=".022" height=".2" fill="#f6f3ea" />
    </template>
    <g v-if="p.awaryjny" fill="#f6f3ea">
      <rect :x="p.pasy[0]!.at - PAS / 2 - 0.018" y="0" width=".018" height="1.1" />
      <rect :x="p.pasy.at(-1)!.at + PAS / 2" y="0" width=".018" height="1.1" />
    </g>
  </svg>
</template>
