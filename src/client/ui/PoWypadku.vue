<script setup lang="ts">
import {computed, onBeforeUnmount, ref, watch} from 'vue'
import {autoType} from '../../shared/catalog/auta.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {towPrice} from '../../shared/jazda.ts'
import {autoModel} from '../render/auta/index.ts'
import {act, actions, ui, wOknie} from '../state.ts'
import {crash, zostalo} from '../wypadek.ts'
import {gdzieAuto} from './garaz.ts'
import Ikona from './Ikona.vue'
import Obraz from './Obraz.vue'
import {kwota} from './slowa.ts'
import {uklad} from './uklad.ts'

/** Po wypadku budzi się w domu sam kierowca, a auto zostaje tam, gdzie stało. Kartka mówi gdzie i od razu po nie posyła. */
const TRWA_MS = 90_000
/** Bliżej auto widać z progu i nie ma o czym mówić */
const POD_DOMEM = 4

const auto = computed(() => (crash.on ? null : zostalo.auto))
const typ = computed(() => (auto.value ? autoType(auto.value.type) : null))
const tyk = ref(0)
const gdzie = computed(() => (void tyk.value, auto.value ? gdzieAuto(auto.value) : null))

let zegar = 0
let koniec = 0
const zamknij = (): void => void (zostalo.auto = null)
watch(auto, a => {
  clearInterval(zegar)
  clearTimeout(koniec)
  if (!a) return
  if ((gdzie.value?.far ?? 0) < POD_DOMEM) return zamknij()
  zegar = window.setInterval(() => tyk.value++, 1000)
  koniec = window.setTimeout(zamknij, TRWA_MS)
})
// Kto wsiadł do auta albo sam do niego doszedł, ten już wie, gdzie stoi
watch([() => ui.me?.auto, () => gdzie.value?.far], ([wAucie, far]) => {
  if (zostalo.auto && !crash.on && (wAucie != null || (far ?? 99) < POD_DOMEM)) zamknij()
})
onBeforeUnmount(() => {
  clearInterval(zegar)
  clearTimeout(koniec)
})

const wiezie = ref(false)
async function laweta(): Promise<void> {
  if (!auto.value || wiezie.value) return
  wiezie.value = true
  if (await act({t: 'laweta', auto: auto.value.id})) zamknij()
  wiezie.value = false
}
const pokaz = (): void => {
  const a = auto.value
  if (a) actions.lookAt(a.x, a.y)
}
</script>

<template>
  <Transition name="kartka">
    <aside v-if="auto && typ && gdzie && !wOknie() && !ui.tool" class="zostalo" role="status">
      <div class="co">
        <Obraz
          :klucz="`auto|${auto.type}|${auto.color}|jazda`"
          :ksztalt="() => autoModel(auto!.type, auto!.color, true, false)"
          :szer="uklad.ciasno ? 76 : 96"
          :wys="uklad.ciasno ? 48 : 60"
          widok="skos"
          :opis="tr(typ.name)"
        />
        <div>
          <h3>{{ tr('{auto} czeka na ciebie', {auto: tr(typ.name)}) }}</h3>
          <p>
            <Ikona znak="strzalka" :style="{rotate: `${gdzie.kat}deg`}" />
            {{ auto.plonie ? tr('Pali się. Potrwa to, ale auto wróci.') : gdzie.napis }}
          </p>
        </div>
        <button type="button" class="x" :aria-label="tr('Zamknij')" @click="zamknij"><Ikona znak="zamknij" /></button>
      </div>
      <div class="rzad">
        <button type="button" class="guzik" @click="pokaz"><Ikona znak="oko" /> {{ tr('Pokaż') }}</button>
        <button v-if="!auto.plonie" type="button" class="guzik pelny" :disabled="wiezie" @click="laweta">
          <Ikona znak="laweta" /> {{ tr('Laweta: {cena}', {cena: kwota(towPrice(typ))}) }}
        </button>
      </div>
    </aside>
  </Transition>
</template>

<style scoped>
.zostalo {
  margin: 9px 0 0;
  padding: 14px 12px 12px;
  border-radius: 13px;
  corner-shape: bevel;
  background: var(--biel);
  box-shadow:
    inset 0 5px 0 var(--zolty),
    0 4px 0 var(--linia),
    var(--cien);
  color: var(--druk);
  pointer-events: auto;
}

.co {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
}

h3 {
  font-size: 22px;
  line-height: 1;
  text-wrap: balance;
}

p {
  --ikona: 16px;
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 5px;
  font: 700 18px/1.1 var(--napis);
  color: var(--szary);
}

.x {
  --ikona: 15px;
  align-self: start;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  margin: -4px -4px 0 0;
  border: 0;
  background: none;
  color: var(--szary);
  cursor: var(--mysz-dlon);
}

.x:hover {
  color: var(--druk);
}

/* Oba przyciski zawsze w jednym rzędzie, także na wąskim telefonie */
.rzad {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 8px;
  margin-top: 10px;
}

.rzad .guzik {
  justify-content: center;
  white-space: nowrap;
}

.kartka-enter-active {
  transition:
    translate 0.5s var(--sprezyna),
    opacity 0.2s;
}

.kartka-leave-active {
  transition: opacity 0.15s;
}

.kartka-enter-from {
  translate: -30px 0;
  opacity: 0;
}

.kartka-leave-to {
  opacity: 0;
}

.ciasno .zostalo {
  padding: 11px 10px 10px;
}

.ciasno h3 {
  font-size: 19px;
}

.ciasno p {
  font-size: 16px;
}

.ciasno .rzad {
  gap: 6px;
  margin-top: 8px;
}

.ciasno .rzad .guzik {
  --ikona: 17px;
  gap: 5px;
  padding-inline: 9px;
  font-size: 18px;
}
</style>
