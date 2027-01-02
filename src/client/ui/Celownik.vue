<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {ster, ui, wheel} from '../state.ts'

/** Romb na środku widoku z oczu, z tej samej emalii co mysz. Pierścień pokazuje, że przycisk myszy coś tu zrobi. */
const cos = computed(() => ui.prompts.length > 0 && !ui.drive)
const jak = computed(() => {
  if (!ui.wolnaMysz) return tr('Kliknij, żeby rozglądać się myszą')
  return ui.drive || wheel.auto || ster.statek
    ? tr('Przeciągnij myszą, żeby się rozejrzeć')
    : tr('Przeciągnij myszą albo przysuń ją do brzegu, żeby się rozejrzeć')
})
</script>

<template>
  <div class="celownik" :class="{cos}" aria-hidden="true">
    <i />
    <p v-if="!ui.grabbed" class="tylko-mysz" :class="{krotko: ui.wolnaMysz}">{{ jak }}</p>
  </div>
</template>

<style scoped>
.celownik {
  position: absolute;
  top: 50%;
  left: 50%;
}

i {
  position: absolute;
  width: 7px;
  height: 7px;
  background: linear-gradient(90deg, #ffe394 50%, var(--zolty) 0);
  box-shadow:
    0 0 0 2px var(--granat-c),
    0 0 0 3px #fff8e6;
  translate: -50% -50%;
  rotate: 45deg;
}

i::after {
  content: '';
  position: absolute;
  inset: -11px;
  border: 2.5px solid var(--zolty);
  border-radius: 30%;
  corner-shape: bevel;
  box-shadow:
    0 0 0 2px var(--granat-c),
    inset 0 0 0 1.5px var(--granat-c);
  opacity: 0;
  scale: 0.4;
  transition:
    opacity 0.15s,
    scale 0.15s;
}

.cos i::after {
  opacity: 1;
  scale: 1;
}

.tylko-mysz {
  position: absolute;
  top: 26px;
  width: max-content;
  padding: 5px 12px;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--szklo);
  color: #fff;
  font: 680 18px/1.1 var(--napis);
  translate: -50%;
}

/* Tu nie ma na co klikać, więc po przeczytaniu podpowiedź tylko zasłaniałaby świat */
.krotko {
  animation: znika 0.5s 7s forwards;
}

@keyframes znika {
  to {
    opacity: 0;
    visibility: hidden;
  }
}

:global(html:not([data-wejscie='mysz']):not([data-wejscie='klawiatura']) .celownik .tylko-mysz) {
  display: none;
}

@media (pointer: coarse) {
  .tylko-mysz {
    display: none;
  }
}
</style>
