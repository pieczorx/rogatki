<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {poSzynach} from '../../shared/wypadek.ts'
import {profile} from '../profile.ts'
import {crash} from '../wypadek.ts'

const rachunek = computed(() => (crash.bill ? tr('Składanie w całość: {ile:zl}', {ile: crash.bill}) : tr('Składanie na koszt gminy')))
const tory = computed(() => poSzynach(crash.czym))
const reszta = computed(() =>
  !profile.blood ? tr('Pierze posprzątane') : tory.value ? tr('Reszta wsiąkła w podsypkę') : tr('Resztę zmyje najbliższy deszcz')
)
</script>

<template>
  <Transition name="ciemno">
    <div v-if="crash.dark" class="ciemnosc" />
  </Transition>
  <Transition name="podpis">
    <div v-if="crash.on && !crash.dark" class="wypadek" role="status">
      <h2>{{ crash.line }}</h2>
      <ul>
        <li>{{ rachunek }}</li>
        <li v-if="crash.dropped">
          {{
            tory
              ? tr('Towar rozsypany po torach: {n} szt.', {n: crash.dropped})
              : tr('Towar rozsypany po ulicy: {n} szt.', {n: crash.dropped})
          }}
        </li>
        <li>{{ reszta }}</li>
      </ul>
    </div>
  </Transition>
</template>

<style scoped>
.ciemnosc {
  position: absolute;
  z-index: 14;
  inset: 0;
  background: #0b1020;
}

.ciemno-enter-active {
  transition: opacity 0.38s ease-in;
}

.ciemno-leave-active {
  transition: opacity 0.7s ease-out;
}

.ciemno-enter-from,
.ciemno-leave-to {
  opacity: 0;
}

.wypadek {
  position: absolute;
  z-index: 13;
  top: calc(var(--gora) + 4px);
  right: 16px;
  left: 16px;
  display: grid;
  justify-items: center;
  gap: 10px;
  text-align: center;
}

.wypadek h2 {
  padding: 9px 26px 11px;
  background: #c8141f;
  color: #fff;
  clip-path: polygon(14px 0, 100% 0, calc(100% - 14px) 100%, 0 100%);
  font: 800 clamp(34px, 4.6vw, 58px) / 1 var(--napis);
  text-wrap: balance;
  rotate: -2deg;
}

.wypadek ul {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 2px 18px;
  max-width: 620px;
  margin: 0;
  padding: 7px 20px 9px;
  border-radius: 10px;
  corner-shape: bevel;
  background: rgb(12 26 51 / 0.86);
  color: #fff;
  list-style: none;
  font: 680 20px/1.2 var(--napis);
}

/* Na telefonie u góry stoją pieniądze i cel, więc podpis schodzi pod nie */
.ciasno:not(.lezy) .wypadek {
  top: 26%;
}

.podpis-enter-active {
  transition:
    opacity 0.12s 0.35s,
    scale 0.32s 0.35s cubic-bezier(0.2, 1.6, 0.4, 1);
}

.podpis-leave-active {
  transition: opacity 0.25s;
}

.podpis-enter-from {
  opacity: 0;
  scale: 1.7;
}

.podpis-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .podpis-enter-from {
    scale: 1;
  }
}
</style>
