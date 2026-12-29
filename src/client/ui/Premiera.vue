<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {kartka, nieznane, WERSJE} from '../../shared/nowosci/index.ts'
import {openPanel, ui} from '../state.ts'
import Ikona from './Ikona.vue'
import {obejrzane} from './nowosci.ts'
import NowoscObraz from './NowoscObraz.vue'
import {uklad} from './uklad.ts'

/**
 * Kartka po aktualizacji: raz na wersję, tylko dla kogoś, kto grał wcześniej, i dopiero wtedy, gdy ręce są wolne.
 * Niczego nie blokuje: kto ruszy budować albo jechać, zobaczy ją później.
 */
const w = WERSJE[0]!
const wielkie = computed(() => [...w.nowosci.filter(n => n.wielka), ...w.nowosci.filter(n => !n.wielka)].slice(0, uklad.ciasno ? 3 : 4))
const nalezySie = computed(() => {
  const {me} = ui
  return !!me && w.nowosci.length > 0 && nieznane(me.nowosci).includes(w) && !me.nowosci.ids.includes(kartka(w))
})
const wolneRece = computed(
  () => !ui.panel && !ui.tool && !ui.drive && !ui.chatOpen && ui.me?.riding === null && ui.me.auto === null && ui.me.statek === null
)
/** Najpierw widać świat, a dopiero po chwili kartkę */
const chwila = ref(false)
let zegar = 0
onMounted(() => (zegar = window.setTimeout(() => (chwila.value = true), 1600)))
onBeforeUnmount(() => clearTimeout(zegar))

const schowaj = (): void => obejrzane([kartka(w)])
function wszystko(): void {
  schowaj()
  openPanel({kind: 'nowosci'})
}
function klawisz(e: KeyboardEvent): void {
  if (e.key === 'Escape' && nalezySie.value && wolneRece.value && chwila.value) schowaj()
}
onMounted(() => addEventListener('keydown', klawisz))
onBeforeUnmount(() => removeEventListener('keydown', klawisz))
</script>

<template>
  <Transition name="kartka">
    <section v-if="nalezySie && wolneRece && chwila" class="premiera" role="dialog" :aria-label="tr('Co nowego')" data-nawigacja>
      <header class="tablica">
        <p>{{ tr('Nowa wersja {n}', {n: w.id}) }}</p>
        <h2>{{ tr(w.nazwa) }}</h2>
      </header>
      <div class="papier">
        <p class="opis">{{ tr(w.opis) }}</p>
        <ul :class="`po${wielkie.length}`">
          <li v-for="n in wielkie" :key="n.id">
            <NowoscObraz :obraz="n.obraz" :szer="uklad.ciasno ? 92 : 132" :wys="uklad.ciasno ? 78 : 108" />
            <h3>{{ tr(n.tytul) }}</h3>
          </li>
        </ul>
        <div class="guziki">
          <button type="button" class="guzik glowny" data-start @click="schowaj">{{ tr('Gram dalej') }}</button>
          <button type="button" class="guzik" @click="wszystko">
            {{ tr('Zobacz wszystko ({n})', {n: w.nowosci.length}) }} <Ikona znak="dalej" />
          </button>
        </div>
      </div>
    </section>
  </Transition>
</template>

<style scoped>
.premiera {
  position: absolute;
  z-index: 4;
  top: 50%;
  left: calc(var(--wolne) / 2);
  display: grid;
  width: min(640px, var(--wolne) - 24px);
  max-height: calc(100dvh - 24px);
  translate: -50% -52%;
  pointer-events: auto;
}

header {
  position: relative;
  z-index: 1;
  padding: 13px 24px 15px;
}

header p {
  color: var(--zolty);
  font: 720 20px/1 var(--napis);
}

h2 {
  margin-top: 3px;
  font-size: 46px;
  line-height: 0.92;
}

.papier {
  overflow: auto;
  min-height: 0;
  margin: -5px 10px 0;
  padding: 21px 18px 16px;
  border-radius: 0 0 16px 16px;
  corner-shape: bevel;
  background: var(--biel);
  box-shadow:
    0 5px 0 var(--linia),
    var(--cien);
}

.opis {
  font-size: 18px;
  line-height: 1.32;
  text-wrap: pretty;
}

ul {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: 12px;
  margin: 16px 0 18px;
}

li {
  display: grid;
  align-content: start;
  justify-items: center;
  gap: 8px;
  text-align: center;
}

li :deep(.okno) {
  width: 100% !important;
}

h3 {
  font-size: 21px;
  line-height: 1;
}

.guziki {
  display: flex;
  gap: 10px;
}

.guziki .guzik {
  --ikona: 15px;
  flex: 1;
  min-height: 50px;
  font-size: 22px;
}

.glowny {
  --lico: var(--zolty);
  --bok: var(--zolty-c);
  color: var(--druk);
}

.kartka-enter-active {
  transition:
    opacity 0.2s,
    scale 0.6s var(--sprezyna);
}

.kartka-leave-active {
  transition:
    opacity 0.2s,
    translate 0.25s;
}

.kartka-enter-from {
  opacity: 0;
  scale: 0.8;
}

.kartka-leave-to {
  opacity: 0;
  translate: -50% -46%;
}

.ciasno .premiera {
  top: auto;
  bottom: max(10px, env(safe-area-inset-bottom));
  translate: -50% 0;
}

.ciasno header {
  padding: 10px 18px 12px;
}

.ciasno header p {
  font-size: 18px;
}

.ciasno h2 {
  font-size: 34px;
}

.ciasno .papier {
  padding: 16px 13px 12px;
}

.ciasno .opis {
  font-size: 16px;
}

.ciasno ul {
  gap: 8px;
  margin: 12px 0;
}

.ciasno h3 {
  font-size: 18px;
}

.ciasno .guziki {
  flex-wrap: wrap;
}

.lezy .premiera {
  top: 6px;
  bottom: auto;
  width: min(560px, var(--wolne) - 24px);
}

.lezy .opis {
  display: none;
}

.lezy .guziki {
  flex-wrap: nowrap;
}
</style>
