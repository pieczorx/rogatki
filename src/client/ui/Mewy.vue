<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {ESKORTA, nurkowanie, okno, PRZY_RELINGU} from '../../shared/zajecia.ts'
import {serverNow} from '../state.ts'
import {rejs} from '../zajecia.ts'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'

/** Karmienie mew: mewa leci wzdłuż relingu, a bułkę rzuca się wtedy, gdy jest nad zielonym polem */
const gdzie = ref(0)
let klatka = 0
function tyka(): void {
  if (rejs.karmi !== null) gdzie.value = nurkowanie(rejs.karmi, serverNow())
  klatka = requestAnimationFrame(tyka)
}
onMounted(tyka)
onBeforeUnmount(() => cancelAnimationFrame(klatka))

const w = computed(() => rejs.wynik)
const pol = computed(() => okno(w.value.seria))
/** Schodzi do relingu i wraca do stada */
const nisko = computed(() => Math.max(0, 1 - Math.abs(gdzie.value - PRZY_RELINGU) / 0.4) ** 2)
const teraz = computed(() => Math.abs(gdzie.value - PRZY_RELINGU) <= pol.value)
const napis = computed(() => {
  if (!rejs.rzut) return tr('Rzuć, gdy mewa jest nad zielonym')
  if (!rejs.rzut.trafiona) return tr('Do wody. Ryby dziękują.')
  return w.value.seria > 2 ? tr('Z rzędu: {n}', {n: w.value.seria}) : tr('Złapała w locie!')
})
</script>

<template>
  <div v-if="rejs.karmi !== null" class="mewy szklo" role="status">
    <div class="niebo" :class="{teraz}">
      <i class="okno" :style="{left: `${(PRZY_RELINGU - pol) * 100}%`, width: `${pol * 200}%`}" />
      <span class="mewa" :style="{left: `${gdzie * 100}%`, top: `${4 + nisko * 26}px`}"><Ikona znak="mewa" /></span>
      <i class="reling" />
    </div>
    <p :key="rejs.rzut?.numer ?? 0" :class="rejs.rzut && (rejs.rzut.trafiona ? 'tak' : 'nie')">
      <strong>{{ napis }}</strong> <Klawisz :k="tr('Spacja')" pad="krzyzyk" />
    </p>
    <div class="ile">
      <span>{{ tr('Twoje: {n}', {n: w.zlapane}) }}</span>
      <span v-if="w.razem < ESKORTA">{{ tr('Eskorta mew: {n} z {m}', {n: w.razem, m: ESKORTA}) }}</span>
      <span v-else>{{ tr('Eskorta mew: komplet!') }}</span>
    </div>
  </div>
</template>

<style scoped>
.mewy {
  --faza: 14px;
  /* U góry, bo pod spodem są zegary statku i podpowiedzi, a w środku ekranu ma być widać mewę */
  position: absolute;
  top: 86px;
  left: 50%;
  display: grid;
  gap: 9px;
  width: min(480px, 100vw - 24px);
  padding: 13px 18px 12px;
  pointer-events: none;
  translate: -50%;
  animation: wyskocz 0.45s var(--sprezyna);
}

@keyframes wyskocz {
  from {
    opacity: 0;
    scale: 0.7;
  }
}

.niebo {
  position: relative;
  overflow: hidden;
  height: 74px;
  border-radius: 9px;
  corner-shape: bevel;
  background: linear-gradient(180deg, #8fd0ee 0 68%, #3f8fbc 68%);
}

.okno {
  position: absolute;
  top: 0;
  bottom: 0;
  background: rgb(69 167 114 / 0.75);
  transition:
    left 0.25s,
    width 0.25s;
}

.teraz .okno {
  background: #45c07a;
}

.mewa {
  --ikona: 38px;
  position: absolute;
  color: #fff;
  filter: drop-shadow(0 2px 0 rgb(20 40 80 / 0.55));
  translate: -50%;
}

.reling {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 12px;
  background: repeating-linear-gradient(90deg, #f4f1e8 0 5px, transparent 5px 34px), linear-gradient(#f4f1e8 0 4px, transparent 4px);
}

.mewy p {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  font: 780 24px/1 var(--napis);
}

.tak {
  color: #a8f0c4;
  animation: wyskocz 0.3s var(--sprezyna);
}

.nie {
  color: #ffc9b8;
}

.ile {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font: 640 18px/1 var(--napis);
}

/* Na telefonie góra należy do celu i mapki, a dół do kciuka */
.ciasno .mewy {
  top: 28dvh;
}

.lezy .mewy {
  top: 8px;
  width: min(400px, 46vw);
}
</style>
