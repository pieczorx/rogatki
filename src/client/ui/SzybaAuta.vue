<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {smooth} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import {auraAt} from '../../shared/skutki.ts'
import {serverNow, ui, wheel} from '../state.ts'

/** Szyba w widoku z auta: w mróz zarasta lodem, w chłodny deszcz paruje, a ogrzewanie powoli wygrywa */
const teraz = ref(serverNow())
const odKiedy = serverNow()
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (teraz.value = serverNow()), 1000)))
onBeforeUnmount(() => clearInterval(zegar))

const widac = computed(() => ui.view === 'oczy' && wheel.auto !== null)
const aura = computed(() => auraAt(ui.land, teraz.value))
/** Po pół minuty jazdy zostaje tylko rama z lodu */
const zimna = computed(() => 1 - 0.6 * smooth(4, 34, (teraz.value - odKiedy) / 1000))
const lod = computed(() => smooth(0, -9, aura.value.temp) * zimna.value)
const para = computed(() => smooth(0.2, 0.8, aura.value.wet) * smooth(16, 8, aura.value.temp) * zimna.value * 0.8)

/** Kryształy rosną od brzegów szyby do środka; te same przy każdym wejściu, jak rysa na lakierze */
const KRYSZTALY = Array.from({length: 46}, (_, i) => {
  const r = (n: number): number => (hash(i, n, 19) % 1000) / 1000
  const bok = i % 4
  const t = (Math.floor(i / 4) + r(1)) / 12
  // Najgrubiej w rogach
  const dlugi = 5 + r(2) * 9 + Math.abs(t - 0.5) * 16
  const szer = 3 + r(3) * 5
  const [x, y] = bok === 0 ? [t * 100, 0] : bok === 1 ? [100, t * 100] : bok === 2 ? [t * 100, 100] : [0, t * 100]
  const [dx, dy] = bok === 0 ? [0, 1] : bok === 1 ? [-1, 0] : bok === 2 ? [0, -1] : [1, 0]
  const skos = (r(4) - 0.5) * 10
  const czubek = `${x + dx * dlugi + dy * skos} ${y + dy * dlugi + dx * skos}`
  const [a, b] = [`${x - dy * szer} ${y - dx * szer}`, `${x + dy * szer} ${y + dx * szer}`]
  const srodek = `${x + dx * dlugi * 0.3} ${y + dy * dlugi * 0.3}`
  return {jasny: `M${a}L${czubek}L${srodek}z`, ciemny: `M${b}L${czubek}L${srodek}z`, prog: r(5) * 0.6}
})
</script>

<template>
  <div v-if="widac && (lod > 0.05 || para > 0.05)" class="szyba" aria-hidden="true">
    <i v-if="para > 0.05" class="para" :style="{opacity: para}" />
    <svg v-if="lod > 0.05" viewBox="0 0 100 100" preserveAspectRatio="none">
      <g v-for="(k, i) in KRYSZTALY" :key="i" class="krysztal" :style="{opacity: Math.max(0, Math.min(1, (lod - k.prog * 0.6) * 2.4))}">
        <path :d="k.jasny" fill="#fff" fill-opacity=".72" />
        <path :d="k.ciemny" fill="#cfe4f6" fill-opacity=".66" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.szyba {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.para {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 62% 58% at 50% 46%, transparent 42%, rgb(226 236 242 / 0.62) 100%);
}

svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.krysztal {
  transition: opacity 1.2s linear;
}
</style>
