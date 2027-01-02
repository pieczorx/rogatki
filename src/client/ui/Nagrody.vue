<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, ref, shallowRef, useTemplateRef, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {ui} from '../state.ts'
import Bryla from './Bryla.vue'
import {nowosci} from './cele.ts'
import {sypnijZ} from './konfetti.ts'
import Model from './Model.vue'
import {uklad} from './uklad.ts'

/** Awans: jedyna chwila, w której interfejs wychodzi na środek. Trwa parę sekund i nic nie blokuje. */
const awans = shallowRef<{poziom: number} | null>(null)
const odznaka = useTemplateRef('odznaka')
const nr = ref(0)
let budzik = 0

watch(
  () => ui.me?.level,
  (teraz, przedtem) => {
    if (teraz === undefined || przedtem === undefined || teraz <= przedtem) return
    clearTimeout(budzik)
    awans.value = {poziom: teraz}
    nr.value++
    budzik = window.setTimeout(() => (awans.value = null), 5200)
    void nextTick(() =>
      setTimeout(() => {
        sypnijZ(odznaka.value, {ile: 70, sila: 820, rozrzut: 3.1})
      }, 220)
    )
  }
)
onBeforeUnmount(() => clearTimeout(budzik))

const nowe = computed(() => (awans.value ? nowosci(awans.value.poziom) : null))
</script>

<template>
  <Transition name="awans">
    <div v-if="awans" :key="nr" class="awans" role="status">
      <div class="promienie" aria-hidden="true" />
      <div ref="odznaka" class="odznaka">
        <Bryla znak="poziom" :wys="uklad.ciasno ? 112 : 148" wybrana />
        <b class="liczba" :class="{dlugi: awans.poziom > 99}">{{ awans.poziom }}</b>
      </div>
      <h2 class="tablica">{{ tr('Poziom {n}', {n: awans.poziom}) }}</h2>
      <div v-if="nowe" class="nowe szklo">
        <span v-for="n in nowe.narzedzia" :key="n.nazwa" class="rzecz"><Bryla :znak="n.bryla" :wys="52" /> {{ n.nazwa }}</span>
        <span v-if="nowe.pojazdy[0]" class="rzecz">
          <Model :pojazd="nowe.pojazdy[0]" :szer="104" :wys="48" przytnij />
          {{ tr('{n} {n|nowy pojazd|nowe pojazdy|nowych pojazdów}', {n: nowe.pojazdy.length}) }}
        </span>
        <span v-for="l in nowe.limity" :key="l.bryla" class="rzecz"><Bryla :znak="l.bryla" :wys="52" /> {{ l.nazwa }}</span>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.awans {
  position: absolute;
  z-index: 6;
  top: 15%;
  left: calc(var(--wolne) / 2);
  display: grid;
  justify-items: center;
  /* Bez tego ma tylko połowę ekranu, bo tyle zostaje na prawo od środka, i rzeczy stają w słupku */
  width: max-content;
  max-width: calc(var(--wolne) - 24px);
  pointer-events: none;
  translate: -50%;
}

/* Klin światła za gwiazdą, kręci się powoli */
.promienie {
  position: absolute;
  top: -76px;
  z-index: -1;
  width: 300px;
  height: 300px;
  background: repeating-conic-gradient(rgb(255 224 138 / 0.55) 0 15deg, transparent 15deg 30deg);
  mask: radial-gradient(closest-side, #000 20%, transparent);
  animation: kreci 14s linear infinite;
}

@keyframes kreci {
  to {
    rotate: 1turn;
  }
}

.odznaka {
  position: relative;
  display: grid;
  place-items: center;
  filter: drop-shadow(0 8px 8px rgb(9 18 38 / 0.45));
  animation: wpadnij 0.8s var(--sprezyna);
}

@keyframes wpadnij {
  from {
    rotate: -120deg;
    scale: 0.1;
  }
}

.odznaka b {
  position: absolute;
  top: 47%;
  left: 48%;
  color: #7a4a06;
  font: 850 46px/1 var(--napis);
  translate: -50% -50%;
}

.odznaka b.dlugi {
  font-size: 36px;
}

h2 {
  margin-top: -20px;
  padding: 11px 30px 10px;
  font-size: 36px;
  font-weight: 820;
  animation: wskocz 0.6s 0.12s var(--sprezyna) backwards;
}

.nowe {
  --faza: 12px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px 20px;
  margin-top: 13px;
  padding: 8px 20px 11px;
  animation: wskocz 0.6s 0.3s var(--sprezyna) backwards;
}

.rzecz {
  display: grid;
  justify-items: center;
  gap: 2px;
  font: 720 18px/1 var(--napis);
}

@keyframes wskocz {
  from {
    opacity: 0;
    translate: 0 34px;
    scale: 0.7;
  }
}

.awans-leave-active {
  transition:
    opacity 0.35s,
    scale 0.35s;
}

.awans-leave-to {
  opacity: 0;
  scale: 0.9;
}

.ciasno .awans {
  top: 24%;
}

.ciasno .odznaka b {
  font-size: 36px;
}

.ciasno .rzecz {
  font-size: 16px;
}

.ciasno .odznaka b.dlugi {
  font-size: 28px;
}

.lezy .awans {
  top: 6%;
}

.lezy .nowe {
  margin-top: 8px;
}
</style>
