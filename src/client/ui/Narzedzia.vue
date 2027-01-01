<script setup lang="ts">
import {computed, onBeforeUnmount, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {NazwaBryly} from './bryly.ts'
import Bryla from './Bryla.vue'
import Ikona from './Ikona.vue'
import {type Grupa, type Narzedzie, polka, type Szuflada, szuflady, ulozPolke, wez, wSzufladach, wybrane, zamkniete} from './narzedzia.ts'
import {doszlo, NOWE_MS, nowyPrzycisk} from './nowosci.ts'
import {uklad} from './uklad.ts'

/**
 * Półka z figurkami. Gdy jest ich dużo, narzędzia leżą w szufladach: jedna naraz wysuwa się w miejscu, więc półka nie rośnie
 * w górę. Na telefonie ten sam zestaw jest siatką, która otwiera się przyciskiem, a szuflady są jej zakładkami.
 */
const emit = defineEmits<{wybrano: []}>()

const opis = (n: Narzedzie, brzeg?: {pierwsze: boolean; ostatnie: boolean}) => ({
  n,
  poziom: zamkniete(n),
  w: wybrane() === n.id,
  nowe: doszlo.polka.includes(n.id),
  zmiana: !zamkniete(n) && nowyPrzycisk(n.id, n.panel?.kind),
  brzeg
})
/** Wsunięta szuflada odpowiada za to, co jest w środku: świeci za wybrane i za nowe */
const opisSzuflady = (s: Szuflada, w: readonly ReturnType<typeof opis>[], wysunieta: boolean) => ({
  s,
  wysunieta,
  w: !wysunieta && w.some(o => o.w),
  nowa: wysunieta ? undefined : w.findLast(o => o.nowe)?.n.nazwa,
  zmiana: !wysunieta && w.some(o => o.zmiana)
})
const pelna = computed(() => wSzufladach(polka()))
/** Na telefonie pociągi, surowce i mapa są w menu, a tutaj zostaje samo budowanie */
const miejsca = computed(() => ulozPolke(polka()).filter(m => !(pelna.value && uklad.ciasno && 'panel' in m && !m.grupa)))
/** Zakładki telefonu nigdy nie są puste, a na komputerze wszystkie szuflady mogą być wsunięte */
const otwarta = computed(
  (): Grupa | null => szuflady.otwarta ?? (uklad.ciasno ? (miejsca.value.flatMap(m => ('w' in m ? [m.id] : []))[0] ?? null) : null)
)

const lista = computed(() => {
  const out: (ReturnType<typeof opis> | ReturnType<typeof opisSzuflady>)[] = []
  const zakladki: ReturnType<typeof opis>[] = []
  for (const m of miejsca.value) {
    if (!('w' in m)) {
      out.push(opis(m))
      continue
    }
    const w = m.w.map((n, i) => opis(n, {pierwsze: i === 0, ostatnie: i === m.w.length - 1}))
    const wysunieta = otwarta.value === m.id
    out.push(opisSzuflady(m, w, wysunieta))
    if (wysunieta) (uklad.ciasno ? zakladki : out).push(...w)
  }
  return [...out, ...zakladki]
})

function przelacz(id: Grupa): void {
  szuflady.otwarta = szuflady.otwarta === id && !uklad.ciasno ? null : id
}
// Narzędzie wzięte klawiszem, padem albo z „Pokaż” wysuwa swoją szufladę, żeby było widać, co jest w ręku
watch(
  wybrane,
  id => {
    const grupa = polka().find(n => n.id === id)?.grupa
    if (grupa) szuflady.otwarta = grupa
  },
  {immediate: true}
)

// Podczas jazdy półki nie ma, więc czas nowości płynie dopiero, gdy ją widać
let zegar = 0
watch(
  () => doszlo.polka.length,
  ile => {
    clearTimeout(zegar)
    if (ile) zegar = window.setTimeout(() => (doszlo.polka = []), NOWE_MS)
  },
  {immediate: true}
)
onBeforeUnmount(() => clearTimeout(zegar))
/** Kreska oddziela budowanie od przeglądania, a pociągi dochodzą później niż mapa */
const przerwa = computed(() => polka().find(n => n.id === 'pociagi' || n.id === 'mapa')?.id)
</script>

<template>
  <nav class="narzedzia" :class="{gesto: lista.length > 13, pelna}" :aria-label="tr('Narzędzia')" data-licz>
    <template v-for="o in lista" :key="'s' in o ? `szuflada:${o.s.id}` : o.n.id">
      <button
        v-if="'s' in o"
        type="button"
        class="szuflada"
        :class="{w: o.w, wysunieta: o.wysunieta, nowe: o.nowa}"
        :aria-expanded="o.wysunieta"
        :data-krok="`szuflada:${o.s.id}`"
        @click="przelacz(o.s.id)"
      >
        <!-- Wysunięta pokazuje, jak ją wsunąć: ta sama figurka stoi już obok, w środku -->
        <Ikona v-if="o.wysunieta && !uklad.ciasno" class="wsun" znak="wstecz" />
        <Bryla v-else class="figurka" :znak="o.s.ikona as NazwaBryly" :wys="62" />
        <Ikona v-if="!o.wysunieta" class="wysun" znak="dalej" />
        <span class="nazwa" :class="{'nowosc znaczek': o.nowa}">{{ o.nowa ? tr('Nowe: {co}', {co: o.nowa}) : o.s.nazwa }}</span>
        <em v-if="o.zmiana && !o.nowa" class="zmiana znaczek">{{ tr('Nowe') }}</em>
      </button>
      <button
        v-else
        type="button"
        :class="{w: o.w, zamkniete: o.poziom, przerwa: o.n.id === przerwa, nowe: o.nowe, wSrodku: o.brzeg, ...o.brzeg}"
        :disabled="o.poziom !== null"
        :aria-pressed="o.w"
        :data-krok="`narzedzie:${o.n.id}`"
        :title="o.poziom ? tr('{co}: od poziomu {n}', {co: o.n.nazwa, n: o.poziom}) : o.n.nazwa"
        @click="(wez(o.n), emit('wybrano'))"
      >
        <Bryla class="figurka" :znak="o.n.ikona as NazwaBryly" :wys="62" :wybrana="o.w" />
        <kbd v-if="o.n.klawisz && !o.poziom" aria-hidden="true">{{ o.n.klawisz }}</kbd>
        <span v-if="o.poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poz. {n}', {n: o.poziom}) }}</span>
        <span v-else class="nazwa" :class="{'nowosc znaczek': o.nowe}">{{ o.nowe ? tr('Nowe: {co}', {co: o.n.nazwa}) : o.n.nazwa }}</span>
        <em v-if="o.zmiana && !o.nowe" class="zmiana znaczek">{{ tr('Nowe') }}</em>
      </button>
    </template>
  </nav>
</template>

<style scoped>
/* Figurki wystają ponad półkę, więc tło leży osobno, niżej niż one */
.narzedzia {
  position: relative;
  display: flex;
  gap: 1px;
  max-width: 100%;
  padding: 0 12px;
}

.narzedzia::before {
  position: absolute;
  inset: 26px 0 0;
  border-radius: 14px;
  corner-shape: bevel;
  background: var(--szklo);
  box-shadow:
    inset 0 1.5px 0 rgb(255 255 255 / 0.28),
    inset 0 -3px 0 rgb(8 16 34 / 0.45),
    var(--cien);
  backdrop-filter: var(--rozmyj);
  content: '';
}

button {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  /* Obok panelu pierwsze zwężają się krótkie nazwy, bo mają z czego */
  width: 66px;
  min-width: min-content;
  height: 84px;
  padding: 0 0 8px;
  border: 0;
  background: none;
  color: #fff;
  font: 700 18px/1 var(--napis);
}

/* Płytka pod wybraną figurką */
button::before {
  position: absolute;
  inset: 34px 3px 5px;
  border-radius: 8px;
  corner-shape: bevel;
  background: transparent;
  content: '';
  transition:
    background 0.15s,
    inset 0.4s var(--sprezyna);
}

.figurka {
  position: absolute;
  top: 0;
  filter: drop-shadow(0 3px 2px rgb(9 18 38 / 0.42));
  transition:
    translate 0.45s var(--sprezyna),
    scale 0.45s var(--sprezyna);
}

button > span,
kbd {
  position: relative;
}

.nazwa {
  padding: 0 3px;
}

button:hover:not(:disabled) .figurka,
button:focus-visible .figurka {
  scale: 1.14;
  translate: 0 -7px;
}

button:hover:not(:disabled)::before {
  background: rgb(255 255 255 / 0.13);
}

button:active:not(:disabled) .figurka {
  scale: 0.94;
  translate: 0 3px;
  transition-duration: 0.06s;
}

/* To, co w ręku, stoi wyżej na żółtej płytce: widać je kątem oka */
button.w {
  color: var(--druk);
}

button.w .figurka,
button.w:hover:not(:disabled) .figurka {
  scale: 1.22;
  translate: 0 -13px;
}

button.w::before,
button.w:hover:not(:disabled)::before {
  inset: 26px 1px 3px;
  background: var(--zolty);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.55),
    0 4px 0 var(--zolty-c);
}

button.zamkniete {
  color: #b9c6de;
}

.zamkniete .figurka {
  opacity: 0.62;
  filter: grayscale(1) brightness(0.85) contrast(0.75);
  scale: 0.86;
  translate: 0 4px;
}

.poziom {
  --ikona: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 16px;
}

kbd {
  position: absolute;
  top: 34px;
  right: 6px;
  display: none;
  min-width: 17px;
  padding: 1px 4px 0;
  border-radius: 4px;
  corner-shape: bevel;
  background: #fff;
  color: var(--druk);
  font: 760 15px/1.05 var(--napis);
}

:root[data-wejscie='klawiatura'] kbd {
  display: block;
}

.przerwa {
  margin-left: 17px;
}

.przerwa::after {
  position: absolute;
  top: 40px;
  bottom: 12px;
  left: -10px;
  width: 2px;
  background: rgb(255 255 255 / 0.28);
  content: '';
}

/* --- Szuflady --- */

.pelna button {
  width: 74px;
}

/* Strzałka obok nazwy mówi, że coś się stąd wysuwa. Cyfra w rogu wyglądałaby jak klawisz. */
.wysun {
  --ikona: 12px;
  position: absolute;
  right: 4px;
  bottom: 10px;
  opacity: 0.8;
}

.szuflada:not(.wysunieta) .nazwa {
  padding-right: 13px;
}

.pelna button.wysunieta {
  width: 58px;
}

.wsun {
  --ikona: 22px;
  position: absolute;
  top: 38px;
}

/* Wysunięta szuflada i to, co w niej leży, stoją na jednej jasnej tacy */
.wysunieta::after,
.wSrodku::after {
  position: absolute;
  z-index: 0;
  inset: 26px -1px 0 0;
  background: rgb(255 255 255 / 0.17);
  box-shadow: inset 0 2px 0 rgb(255 255 255 / 0.3);
  content: '';
}

.wysunieta::after {
  border-radius: 10px 0 0 10px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.32);
}

.ostatnie::after {
  right: 0;
  border-radius: 0 10px 10px 0;
  corner-shape: bevel;
}

.pelna .figurka,
.pelna button::before {
  z-index: 1;
}

.pelna button > :is(span, kbd, em, .wysun, .wsun) {
  z-index: 2;
}

.wSrodku {
  animation: wysun 0.35s var(--sprezyna) backwards;
}

@keyframes wysun {
  from {
    opacity: 0;
    translate: -26px 0;
  }
}

/* Nowa figurka wskakuje na półkę i przez chwilę mówi, kim jest. Sąsiadki się rozsuwają, więc podpis niczego nie zasłania. */
button.nowe {
  flex: none;
  width: auto;
  min-width: 66px;
  animation: wskocz 0.7s var(--sprezyna);
}

.nowosc {
  margin: 0 4px -5px;
  font-size: 18px;
}

.zmiana {
  position: absolute;
  top: 6px;
  left: 0;
  font-style: normal;
  rotate: -7deg;
}

@keyframes wskocz {
  from {
    opacity: 0;
    scale: 0.3;
  }
}

/* Otwarty panel zabiera miejsce, więc półka się ściska */
@container rece (max-width: 780px) {
  .narzedzia {
    padding: 0 8px;
  }

  button {
    width: 58px;
    font-size: 17px;
  }
}

/* Cała półka zdobyta, a obok panel na małym monitorze: bez tego ostatnie figurki wjeżdżały pod papier */
@container rece (max-width: 960px) {
  .gesto button {
    width: 44px;
    font-size: 15.5px;
  }

  .gesto .nazwa {
    padding: 0 1px;
  }
}

.ciasno .narzedzia {
  display: grid;
  grid-template-columns: repeat(4, 74px);
  gap: 2px;
  padding: 12px 8px 8px;
  animation: otworz 0.4s var(--sprezyna);
  transform-origin: 90% 100%;
}

.ciasno .narzedzia::before {
  inset: 0;
  background: rgb(17 32 62 / 0.9);
}

.ciasno button {
  width: auto;
  min-width: 0;
  height: 82px;
}

/* Zakładki stoją w pierwszym rzędzie, a zawartość otwartej zaczyna się od nowego */
.ciasno .pierwsze {
  grid-column-start: 1;
}

.ciasno .wSrodku::after,
.ciasno .wysun {
  display: none;
}

.ciasno .wysunieta::after {
  inset: 2px 0 0;
  border-radius: 10px;
  background: rgb(255 255 255 / 0.24);
}

.ciasno .szuflada .nazwa {
  padding-right: 3px;
}

.ciasno .pelna button.wysunieta,
.ciasno .pelna button {
  width: auto;
}

.ciasno .wSrodku {
  animation-name: otworz;
}

.ciasno .przerwa {
  margin-left: 0;
}

.ciasno .przerwa::after {
  display: none;
}

@keyframes otworz {
  from {
    opacity: 0;
    scale: 0.75;
  }
}

.lezy .narzedzia {
  grid-template-columns: repeat(6, 72px);
}
</style>
