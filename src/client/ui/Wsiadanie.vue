<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {kierunek} from '../../shared/kursy.ts'
import {odwolanie, wsiadanie} from '../wsiadanie.ts'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'
import {nazwaCelu} from './pamiec.ts'

/** Pojazd stoi, a gracz czeka na peronie: za chwilę wsiądzie sam, chyba że się ruszy albo powie, że zostaje */
const teraz = computed(() => wsiadanie.teraz)
const zegar = ref(performance.now())
let miernik = 0
onMounted(() => (miernik = window.setInterval(() => (zegar.value = performance.now()), 80)))
onBeforeUnmount(() => clearInterval(miernik))

const sekund = computed(() => (teraz.value ? Math.max(1, Math.ceil((teraz.value.do - zegar.value) / 1000)) : 0))
const czesc = computed(() => {
  const t = teraz.value
  return t ? Math.min(1, Math.max(0, (zegar.value - t.od) / (t.do - t.od))) : 0
})
const dokad = computed(() => {
  const cel = teraz.value && kierunek(teraz.value.pojazd.info)
  return cel ? nazwaCelu(cel) : ''
})
</script>

<template>
  <Transition name="wsiada">
    <section v-if="teraz" class="wsiadanie tablica" role="status">
      <span class="tarcza liczba" :style="{'--czesc': czesc}" aria-hidden="true">{{ sekund }}</span>
      <div class="opis">
        <b>{{ tr('Zaraz wsiądziesz') }}</b>
        <span class="linia">
          <span class="nazwa">{{ tr(teraz.pojazd.info.name) }}</span>
          <template v-if="dokad"><Ikona znak="dalej" /> <span class="nazwa">{{ dokad }}</span></template>
        </span>
      </div>
      <button type="button" class="guzik" @click="odwolanie.odwolaj()">{{ tr('Zostaję') }} <Klawisz k="X" pad="kolko" /></button>
    </section>
  </Transition>
</template>

<style scoped>
.wsiadanie {
  display: flex;
  align-items: center;
  gap: 14px;
  max-width: 100%;
  padding: 11px 16px 9px 14px;
  pointer-events: auto;
}

/* Kółko dopełnia się razem z czekaniem, więc widać, ile zostało, bez czytania cyfry */
.tarcza {
  display: grid;
  flex: none;
  place-items: center;
  width: 54px;
  height: 54px;
  border-radius: 50%;
  background:
    radial-gradient(closest-side, var(--granat) 74%, transparent 76%),
    conic-gradient(var(--zolty) calc(var(--czesc) * 1turn), rgb(255 255 255 / 0.22) 0);
  color: var(--zolty);
  font: 800 30px/1 var(--napis);
}

.opis {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.opis b {
  font: 760 23px/1.05 var(--napis);
}

.linia {
  --ikona: 14px;
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  color: #d5e0f2;
  font: 650 18px/1.15 var(--napis);
}

.nazwa {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.guzik {
  flex: none;
}

.wsiada-enter-active,
.wsiada-leave-active {
  transition:
    translate 0.35s var(--sprezyna),
    opacity 0.2s;
}

.wsiada-enter-from,
.wsiada-leave-to {
  translate: 0 24px;
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .wsiada-enter-active,
  .wsiada-leave-active {
    transition: opacity 0.2s;
  }

  .wsiada-enter-from,
  .wsiada-leave-to {
    translate: none;
  }
}

.ciasno .wsiadanie {
  gap: 10px;
  max-width: calc(100vw - 24px);
  padding-inline: 10px 11px;
}

.ciasno .tarcza {
  width: 46px;
  height: 46px;
  font-size: 25px;
}
</style>
