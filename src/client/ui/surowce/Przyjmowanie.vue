<script setup lang="ts">
import {computed, ref, useId, watch} from 'vue'
import type {Goods} from '../../../shared/catalog/types.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {StationInfo} from '../../../shared/protocol.ts'
import {bierzeTowar} from '../../../shared/surowce.ts'
import {act} from '../../state.ts'
import Ikona from '../Ikona.vue'
import Rzecz from '../Rzecz.vue'
import {liczba} from '../slowa.ts'
import {nazwaTowaru, odswiezSurowce, TOWARY} from '../surowce.ts'

/**
 * Co pojazdy mogą na przystanku zostawić. Właściciel odklikuje te, których nie chce, a reszta widzi najwyżej, czego tu nie zostawi.
 * `pierwsze` to towary, które tu leżą albo jeżdżą: o nie chodzi prawie zawsze, więc pozostałe czekają schowane.
 */
const {s, moja, pierwsze} = defineProps<{s: StationInfo; moja: boolean; pierwsze: readonly Goods[]}>()

/** Tyle kafelków to trzy, cztery rzędy: więcej przesłoniłoby resztę panelu */
const NA_WIERZCHU = 8

const id = useId()
const wszystkie = ref(false)
const odmowy = computed(() => TOWARY.filter(g => !bierzeTowar(s, g)))

/** Kafelek, który raz się pokazał, zostaje do zamknięcia panelu: inaczej uciekałby spod palca zaraz po kliknięciu */
const wierzch = ref<Goods[]>([])
watch(
  () => [...pierwsze, ...odmowy.value],
  gs => {
    const nowe = gs.filter(g => !wierzch.value.includes(g))
    if (nowe.length) wierzch.value = [...new Set([...wierzch.value, ...nowe])].slice(0, NA_WIERZCHU)
  },
  {immediate: true}
)
const lista = computed(() =>
  (wszystkie.value ? [...new Set([...wierzch.value, ...TOWARY])] : wierzch.value).map(g => ({g, tak: bierzeTowar(s, g)}))
)

async function ustaw(g: Goods | null, tak: boolean): Promise<void> {
  // Powody przestojów zależą od tego ustawienia, więc panel nie ma czekać na nie do następnego odświeżenia
  if (await act(g ? {t: 'przyjmuj-towar', id: s.id, goods: g, tak} : {t: 'przyjmuj-wszystko', id: s.id})) await odswiezSurowce()
}

const nazwy = (gs: readonly Goods[]): string => gs.map(nazwaTowaru).join(', ')
/** Dla gościa: krótsza z dwóch list, bo „nie przyjmuje trzydziestu towarów” nikt nie przeczyta */
const slowem = computed(() => {
  const {length} = odmowy.value
  if (length === TOWARY.length) return tr('Ten przystanek nie przyjmuje żadnych towarów.')
  return length > TOWARY.length / 2
    ? tr('Przyjmuje tylko: {towary}.', {towary: nazwy(TOWARY.filter(g => bierzeTowar(s, g)))})
    : tr('Nie przyjmuje: {towary}.', {towary: nazwy(odmowy.value)})
})
</script>

<template>
  <section v-if="moja" class="sekcja">
    <h3 :id="id">
      {{ tr('Co może tu przyjechać') }}
      <small>{{
        odmowy.length
          ? tr('{n} z {z}', {n: liczba(TOWARY.length - odmowy.length), z: liczba(TOWARY.length)})
          : tr('wszystkie', undefined, 'towary')
      }}</small>
    </h3>
    <p class="cicho">{{ tr('Odkliknij towar, a żaden pojazd go tu nie zostawi. Wywozu stąd to nie zatrzyma.') }}</p>
    <div v-if="lista.length" class="towary" role="group" :aria-labelledby="id">
      <button v-for="t in lista" :key="t.g" type="button" :aria-pressed="t.tak" @click="ustaw(t.g, !t.tak)">
        <Rzecz :towar="t.g" :wys="28" /> <span>{{ nazwaTowaru(t.g) }}</span> <Ikona :znak="t.tak ? 'gotowe' : 'zamknij'" />
      </button>
    </div>
    <div class="rzad">
      <button type="button" class="guzik" :aria-expanded="wszystkie" @click="wszystkie = !wszystkie">
        {{ wszystkie ? tr('Pokaż mniej') : tr('Pokaż wszystkie towary') }}
      </button>
      <button v-if="odmowy.length" type="button" class="guzik" @click="ustaw(null, true)">{{ tr('Przyjmuj wszystko') }}</button>
    </div>
  </section>
  <section v-else-if="odmowy.length" class="sekcja">
    <h3>{{ tr('Co może tu przyjechać') }}</h3>
    <p>{{ slowem }}</p>
  </section>
</template>

<style scoped>
.towary {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 10px;
}

.towary button {
  --ikona: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 4px 11px 4px 7px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: inset 0 0 0 2px var(--linia);
  font: 680 19px/1 var(--napis);
}

.towary button:hover {
  box-shadow: inset 0 0 0 2px var(--granat);
}

.towary .ikona {
  color: var(--zielen);
}

/* Odkliknięty towar ma być widać z daleka i bez rozróżniania kolorów: szary, przekreślony i z krzyżykiem */
.towary [aria-pressed='false'] {
  background: var(--papier-c);
  color: var(--szary);
}

.towary [aria-pressed='false'] span {
  text-decoration: line-through;
  text-decoration-thickness: 2px;
}

.towary [aria-pressed='false'] :deep(:is(img, canvas)) {
  filter: grayscale(1);
  opacity: 0.55;
}

.towary [aria-pressed='false'] .ikona {
  color: var(--czerwien-c);
}

.rzad {
  margin-top: 12px;
}

small {
  color: var(--szary);
  font: 620 18px/1 var(--napis);
}
</style>
