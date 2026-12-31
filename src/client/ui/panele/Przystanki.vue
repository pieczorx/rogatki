<script setup lang="ts">
import {computed, ref} from 'vue'
import {canUse, TOOL_LEVEL} from '../../../shared/balance.ts'
import {stopsFor, type StopType} from '../../../shared/catalog/przystanki.ts'
import {dodatki, wymiary} from '../../../shared/cechy-przystanku.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {Layer} from '../../../shared/rail.ts'
import {ui, useTool} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Cechy from '../Cechy.vue'
import Ikona from '../Ikona.vue'
import {liczMoje} from '../ileMam.ts'
import Mam from '../Mam.vue'
import Obraz from '../Obraz.vue'
import {kwota} from '../slowa.ts'
import {przystanek} from '../sceny.ts'

/** Katalog: kolej, tramwaj i autobus mają przystanki wybierane tak samo */
const props = defineProps<{layer?: Layer | undefined}>()

liczMoje('przystanki')

const poziom = computed(() => ui.me?.level ?? 1)
const kasa = computed(() => ui.me?.money ?? 0)
const LINIE: readonly {id: Layer; ikona: string; nazwa: string}[] = [
  {id: 'rail', ikona: 'pociag', nazwa: tr('Pociąg', undefined, 'przystanek')},
  {id: 'tram', ikona: 'tramwaj', nazwa: tr('Tramwaj', undefined, 'przystanek')},
  {id: 'bus', ikona: 'droga', nazwa: tr('Autobus', undefined, 'przystanek')},
  {id: 'woda', ikona: 'kotwica', nazwa: tr('Prom', undefined, 'przystanek')}
]
const linia = ref<Layer>(props.layer ?? 'rail')
const wolno = (l: Layer): boolean => l !== 'tram' || canUse('tramwaj', poziom.value)

/** Widać to, co już wolno, i dwa następne: reszta byłaby samą listą kłódek */
const wszystkie = computed(() => stopsFor(linia.value).toSorted((a, b) => (a.level ?? 1) - (b.level ?? 1) || a.price - b.price))
const otwarte = computed(() => wszystkie.value.filter(k => (k.level ?? 1) <= poziom.value))
const lista = computed(() => wszystkie.value.slice(0, otwarte.value.length + 2))
const reszta = computed(() => wszystkie.value.length - lista.value.length)

const wez = (k: StopType): void => useTool({kind: 'stacja', layer: linia.value, ...(!k.dawny && {type: k.id})})
</script>

<template>
  <Arkusz :tytul="tr('Przystanki')" :podtytul="tr('Każdy umie co innego. Wybierz, a potem wskaż miejsce.')">
    <template #gora>
      <nav class="zakladki" data-zakladki role="tablist" :aria-label="tr('Co ma tu stawać')">
        <button
          v-for="l in LINIE"
          :key="l.id"
          type="button"
          role="tab"
          :data-karta="l.id"
          :aria-selected="linia === l.id"
          :disabled="!wolno(l.id)"
          :title="wolno(l.id) ? undefined : tr('Od poziomu {n}', {n: TOOL_LEVEL.tramwaj})"
          @click="linia = l.id"
        >
          <Ikona :znak="wolno(l.id) ? l.ikona : 'klodka'" /> {{ l.nazwa }}
        </button>
      </nav>
    </template>
    <section class="sekcja">
      <ul>
        <li v-for="k in lista" :key="k.id">
          <button
            type="button"
            class="wiersz"
            :class="{zamkniety: (k.level ?? 1) > poziom}"
            :disabled="(k.level ?? 1) > poziom || k.price > kasa"
            data-start
            :data-rzecz="`przystanek:${k.id}`"
            @click="wez(k)"
          >
            <Obraz :klucz="`przystanek ${k.id}`" :ksztalt="() => przystanek(k, 1)" widok="skos" :szer="148" :wys="100" />
            <span class="opis">
              <strong>{{ tr(k.name) }}</strong>
              <span v-if="(k.level ?? 1) > poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poz. {n}', {n: k.level!}) }}</span>
              <span v-else class="cena liczba" :class="{drogi: k.price > kasa}">
                {{ kwota(k.price) }}
                <small v-if="k.price > kasa">{{ tr('brakuje {n}', {n: Math.round(k.price - kasa)}) }}</small>
              </span>
            </span>
            <span class="po">{{ tr(k.po) }}</span>
            <Cechy class="plakietki" :cechy="[...wymiary(k).filter(c => c.ile), ...dodatki(k)]" />
          </button>
          <Mam co="przystanki" :type="k.id" class="ile" />
        </li>
      </ul>
      <p v-if="reszta" class="cicho">{{ tr('Na wyższych poziomach czeka jeszcze {n} {n|rodzaj|rodzaje|rodzajów}.', {n: reszta}) }}</p>
    </section>
  </Arkusz>
</template>

<style scoped>
.zakladki {
  --ikona: 20px;
  flex: none;
  padding: 0 8px;
}

.zakladki button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.zakladki button:disabled {
  opacity: 0.5;
}

.wiersz {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 8px 14px;
  margin: 0 -8px;
  width: calc(100% + 16px);
  padding: 10px 10px 13px;
}

li {
  position: relative;
}

.ile {
  left: -8px;
}

.opis {
  display: grid;
  justify-items: start;
  gap: 9px;
  min-width: 0;
}

strong {
  font: 760 25px/0.98 var(--napis);
}

.po {
  grid-column: 1 / -1;
  font-size: 15.5px;
  line-height: 1.3;
}

.plakietki {
  grid-column: 1 / -1;
}

.cena {
  display: flex;
  align-items: baseline;
  gap: 9px;
  padding: 6px 10px 4px;
  border-radius: 3px;
  background: var(--karton);
  box-shadow: 0 2px 0 var(--karton-c);
  font: 780 22px/1 var(--napis);
  white-space: nowrap;
}

.cena.drogi {
  background: var(--papier-c);
  box-shadow: none;
  color: var(--szary);
}

.cena small {
  color: var(--czerwien-c);
  font: 650 17px/1 var(--napis);
}

.poziom {
  --ikona: 14px;
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--szary);
  font: 650 19px/1 var(--napis);
}

.zamkniety {
  color: var(--szary);
}

.zamkniety .obraz,
.zamkniety .plakietki {
  opacity: 0.5;
  filter: grayscale(0.7);
}

.sekcja > .cicho {
  margin-top: 14px;
}
</style>
