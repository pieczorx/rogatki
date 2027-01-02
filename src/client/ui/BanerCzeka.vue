<script setup lang="ts">
import {computed, shallowRef, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {bezMiejsca, doPokazania, magazyn, mojaGrafika, odloz, otworzMoje, postaw} from '../banery.ts'
import {openPanel, ster, ui, wheel, wOknie} from '../state.ts'
import Bryla from './Bryla.vue'
import Ikona from './Ikona.vue'
import {uklad} from './uklad.ts'

/**
 * Zapłacony baner, który nigdzie nie stoi. Kartka nie znika sama: zostaje, aż baner stanie albo gracz powie „Nie teraz”,
 * a wtedy mówi jeszcze, gdzie baner na niego czeka. Chowa się tylko na czas, gdy by zasłaniała, i zaraz wraca.
 */
const zaslania = computed(
  () => wOknie() || ui.tool !== null || (uklad.ciasno && (ui.drive !== null || wheel.auto !== null || ster.statek !== null))
)
const ile = computed(() => doPokazania.value.length)
const pierwszy = computed(() => doPokazania.value[0] ?? null)

const tytul = computed(() =>
  ile.value > 1
    ? tr('{n} {n|baner czeka|banery czekają|banerów czeka} na miejsce', {n: ile.value})
    : pierwszy.value?.state === 'pusty'
      ? tr('Twój baner jest pusty')
      : tr('Twój baner czeka na miejsce')
)
const opis = computed(() => {
  const b = pierwszy.value
  if (!b) return ''
  if (ile.value > 1) return tr('Są zapłacone, ale nigdzie nie stoją. Wybierz, który stawiasz.')
  if (b.state === 'pusty') return tr('Jest zapłacony, brakuje tylko grafiki.')
  if (b.state === 'czeka') return tr('Jest zapłacony. Postaw go na swojej działce, a inni zobaczą go po akceptacji.')
  // Miesiąc ruszył, zanim baner trafił do magazynu, i dalej leci
  if (b.until !== null) return tr('Opłacony czas leci, a nikt go nie widzi. Postaw go na swojej działce.')
  return tr('Jest zapłacony i zatwierdzony. Postaw go na swojej działce, a zobaczą go wszyscy.')
})
const guzik = computed(() =>
  ile.value > 1 ? tr('Moje banery') : pierwszy.value?.state === 'pusty' ? tr('Wybierz grafikę') : tr('Postaw baner')
)
function dalej(): void {
  const b = pierwszy.value
  if (!b) return
  if (ile.value > 1) openPanel({kind: 'baner', id: 0})
  else if (b.state === 'pusty') openPanel({kind: 'baner', id: b.id})
  else postaw(b)
}

const obrazek = shallowRef<string | null>(null)
watch(
  pierwszy,
  async b => {
    const adres = b && (await mojaGrafika(b).catch(() => null))
    if (b === pierwszy.value) obrazek.value = adres
  },
  {immediate: true}
)
</script>

<template>
  <Transition name="kartka" mode="out-in">
    <aside v-if="pierwszy && !zaslania" key="czeka" class="czeka" role="status">
      <div class="co">
        <img v-if="obrazek" :src="obrazek" alt="" />
        <Bryla v-else znak="baner" :wys="uklad.ciasno ? 48 : 64" />
        <div>
          <h3>{{ tytul }}</h3>
          <p>{{ opis }}</p>
        </div>
      </div>
      <div class="rzad">
        <button type="button" class="guzik pelny" @click="dalej">{{ guzik }}</button>
        <button type="button" class="guzik" @click="odloz()">{{ tr('Nie teraz') }}</button>
      </div>
    </aside>
    <aside v-else-if="magazyn.gdzie && bezMiejsca.length && !zaslania" key="gdzie" class="czeka" role="status">
      <h3>{{ tr('{n|Baner poczeka|Banery poczekają|Banery poczekają} w magazynie', {n: bezMiejsca.length}) }}</h3>
      <p>{{ tr('Gdy zechcesz {n|go|je|je} postawić, wejdź tutaj:', {n: bezMiejsca.length}) }}</p>
      <button type="button" class="droga" :aria-label="tr('Menu, a w nim: Moje banery')" @click="otworzMoje()">
        <span class="kafel szklo"><Ikona znak="menu" /> {{ tr('Menu') }}</span>
        <Ikona znak="dalej" />
        <span class="kafel szklo"><Bryla znak="baner" :wys="34" /> {{ tr('Moje banery') }}</span>
      </button>
      <div class="rzad">
        <button type="button" class="guzik pelny" @click="magazyn.gdzie = false">{{ tr('Jasne') }}</button>
      </div>
    </aside>
  </Transition>
</template>

<style scoped>
.czeka {
  margin: 9px 0 0;
  padding: 14px 14px 12px;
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
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 12px;
}

/* Nośniki mają różne kształty, od żagla po transparent na mostku */
img {
  width: 84px;
  height: 64px;
  object-fit: contain;
}

h3 {
  font-size: 23px;
  line-height: 1;
  text-wrap: balance;
}

p {
  margin-top: 4px;
  font-size: 15.5px;
  line-height: 1.3;
  text-wrap: pretty;
}

.rzad {
  margin-top: 11px;
}

/* Te same kafelki, których trzeba szukać na ekranie */
.droga {
  --ikona: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 9px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--szary);
}

.kafel {
  --faza: 8px;
  --ikona: 18px;
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 42px;
  padding: 3px 12px 3px 10px;
  background: rgb(17 32 62 / 0.92);
  color: #fff;
  font: 720 19px/1 var(--napis);
  white-space: nowrap;
}

.droga:hover .kafel {
  background: var(--granat-j);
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

.ciasno .czeka {
  padding: 11px 11px 10px;
}

.ciasno .co {
  gap: 9px;
}

.ciasno img {
  width: 58px;
  height: 46px;
}

.ciasno h3 {
  font-size: 20px;
}

.ciasno p {
  font-size: 15px;
  line-height: 1.22;
}

.ciasno .rzad {
  margin-top: 8px;
}

.ciasno .droga {
  gap: 5px;
}

.ciasno .kafel {
  gap: 5px;
  padding: 3px 9px 3px 8px;
  font-size: 18px;
}
</style>
