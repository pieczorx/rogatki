<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {zolta} from '../kolejnosc.ts'
import {ui} from '../state.ts'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'

/** Co można zrobić tu, gdzie stoję. Pierwsze jest duże i ma klawisz, reszta to boczne tory. */
const props = defineProps<{
  /** Te mają już własny przycisk obok, więc tu wystarczą tylko jako pierwsze */
  bez?: readonly string[]
  /** Tych nie pokazuje wcale: na telefonie nie ma klawisza, dla którego warto by je powtarzać */
  nigdy?: readonly string[]
}>()

const lista = computed(() =>
  ui.prompts
    .map((p, i) => ({p, w: i === ui.pick}))
    .filter(({p, w}, i) => !props.nigdy?.includes(p.id) && (i === 0 || w || !props.bez?.includes(p.id)) && (!ui.eyes || w))
    .slice(0, 4)
)
/** Z oczu widać tylko jedną podpowiedź, więc musi powiedzieć, że są następne */
const wiecej = computed(() => (ui.eyes ? ui.prompts.length - 1 : 0))
</script>

<template>
  <TransitionGroup v-if="lista.length" tag="div" name="kafel" class="podpowiedzi" role="group" :aria-label="tr('Co można tu zrobić')">
    <button
      v-for="({p, w}, i) in lista"
      :key="p.id"
      type="button"
      class="sciete"
      :class="{glowna: w, szklo: !w || !zolta(p)}"
      :title="p.text"
      :data-krok="`podpowiedz:${p.id}`"
      @click="p.run()"
    >
      <Ikona :znak="p.icon" />
      <span class="napis">{{ p.text }}</span>
      <Klawisz v-if="p.icon === 'wysiadz'" k="X" pad="△" />
      <!-- Obok panelu krzyżyk i Tab należą do niego, a E dalej działa -->
      <Klawisz v-if="w" k="E" :pad="ui.panel ? undefined : 'krzyzyk'" />
      <Klawisz v-else-if="lista[i - 1]?.w && !ui.panel" k="Tab" pad="↓" />
    </button>
    <button v-if="wiecej > 0" key="wiecej" type="button" class="szklo nastepna" @click="ui.pick = (ui.pick + 1) % ui.prompts.length">
      +{{ wiecej }} <Klawisz v-if="!ui.panel" k="Tab" pad="↓" />
    </button>
  </TransitionGroup>
</template>

<style scoped>
.podpowiedzi {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
}

/* Zawsze jeden wiersz: łamane nazwy zasłaniały świat, a pełną nazwę i tak widać na tablicy stacji */
.napis {
  overflow: hidden;
  padding: 3px 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

button {
  --faza: 9px;
  --ikona: 21px;
  display: flex;
  align-items: center;
  gap: 9px;
  flex: 0 1 auto;
  min-width: 0;
  max-width: 300px;
  min-height: 46px;
  padding: 6px 15px;
  border: 0;
  font: 720 20px/1 var(--napis);
  text-align: left;
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.12s,
    background 0.12s;
}

.szklo:hover {
  background: var(--szklo-j);
}

button:hover {
  translate: 0 -2px;
}

button:active {
  translate: 0 3px;
  transition-duration: 0.05s;
}

/* Następny krok to jedyna żółta rzecz na ekranie */
.glowna {
  --faza: 13px;
  --ikona: 28px;
  flex-shrink: 0.3;
  max-width: 460px;
  min-height: 58px;
  padding: 8px 20px;
  background:
    var(--scianki) center / 100% 100%,
    var(--zolty);
  color: var(--druk);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.55),
    0 6px 0 var(--zolty-c),
    0 16px 26px -10px rgb(9 18 38 / 0.6);
  font-size: 27px;
  font-weight: 790;
}

/* Rzecz przy okazji też jest pod ręką, ale nie udaje następnego kroku */
.glowna.szklo {
  background: var(--szklo);
  color: #fff;
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.28),
    0 5px 0 rgb(8 16 34 / 0.55),
    var(--cien);
}

.glowna:not(.szklo):active {
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.55),
    0 2px 0 var(--zolty-c);
}

.nastepna {
  flex: none;
}

.kafel-enter-active {
  transition:
    translate 0.45s var(--sprezyna),
    scale 0.45s var(--sprezyna),
    opacity 0.15s;
}

.kafel-enter-from {
  translate: 0 22px;
  scale: 0.8;
  opacity: 0;
}

.kafel-leave-active {
  display: none;
}

/* Obok otwartego panelu cztery się nie mieszczą, a z uciętą nazwą żadna nie mówi, dokąd prowadzi */
@media (max-width: 1500px) {
  .panel:not(.ciasno) button {
    padding-inline: 12px;
    font-size: 18px;
  }

  .panel:not(.ciasno) .glowna {
    padding-inline: 16px;
    font-size: 23px;
  }

  .panel:not(.ciasno) button:nth-child(n + 4):not(.glowna) {
    display: none;
  }
}

.ciasno .podpowiedzi {
  flex-direction: column-reverse;
  align-items: flex-end;
  gap: 8px;
}

.ciasno button {
  max-width: 66vw;
  font-size: 19px;
}

.ciasno .glowna {
  min-height: 62px;
  max-width: 74vw;
  font-size: 24px;
}

.lezy .podpowiedzi {
  flex-flow: row-reverse wrap-reverse;
  justify-content: flex-start;
  align-items: flex-end;
  max-width: 440px;
}

.lezy button {
  max-width: 340px;
}
</style>
