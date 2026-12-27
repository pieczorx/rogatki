<script setup lang="ts">
import {computed} from 'vue'
import {CATEGORIES, SIGN_COST, TOOL_LEVEL, upgradeCost} from '../../../shared/balance.ts'
import {tileKey} from '../../../shared/geo.ts'
import type {CrossingCategory} from '../../../shared/protocol.ts'
import {act} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Rogatka from '../Rogatka.vue'
import {odmien} from '../slowa.ts'
import Stempel from '../Stempel.vue'

const props = defineProps<{x: number; y: number}>()

/** `ryzyko` to tylko długość paska: ma pokazać, że każdy szczebel naprawdę coś zmienia */
const OPISY: Record<CrossingCategory, {nazwa: string; opis: string; ryzyko: number}> = {
  D: {nazwa: 'Krzyż św. Andrzeja', opis: 'Kierowca sam ma się domyślić.', ryzyko: 1},
  C: {nazwa: 'Światła i dzwonek', opis: 'Miga na czerwono, więc część przyspiesza.', ryzyko: 0.65},
  B: {nazwa: 'Półrogatki', opis: 'Da się objechać i każdy o tym wie.', ryzyko: 0.5},
  A: {nazwa: 'Pełne rogatki i dróżnik', opis: 'Dróżnik widział już wszystko.', ryzyko: 0.18},
  W: {nazwa: 'Wiadukt', opis: 'Auta górą, pociąg dołem, święty spokój.', ryzyko: 0}
}

const c = computed(() => world.crossings.get(tileKey(props.x, props.y)))
const teraz = computed(() => (c.value ? CATEGORIES.indexOf(c.value.category) : 0))
const dalej = computed(() => (c.value ? upgradeCost(c.value.category) : null))
</script>

<template>
  <Arkusz tytul="Przejazd" :podtytul="c ? (c.accidents ? `Wypadki: ${c.accidents}` : 'Bez wypadku, na razie') : 'Już go nie ma'">
    <template v-if="c">
      <ol class="sekcja drabina">
        <li v-for="(k, i) in CATEGORIES" :key="k" :class="{minione: i < teraz, teraz: i === teraz, nastepne: i === teraz + 1}">
          <span class="kat" aria-hidden="true">{{ k }}</span>
          <Rogatka :kategoria="k" :tabliczka="c.sign && i === teraz" />
          <div class="opis">
            <h3>{{ OPISY[k].nazwa }}</h3>
            <p v-if="i === teraz || i === teraz + 1">{{ OPISY[k].opis }}</p>
            <span class="ryzyko" :aria-label="`Ryzyko ${Math.round(OPISY[k].ryzyko * 100)} na 100`" role="img"
              ><i :style="{width: `${OPISY[k].ryzyko * 100}%`}"
            /></span>
          </div>
          <Bilet
            v-if="dalej && i === teraz + 1"
            data-start
            class="bilet"
            :opis="k === 'W' ? 'Zbuduj wiadukt' : `Przebuduj na ${k}`"
            :cena="dalej.cost"
            :poziom="TOOL_LEVEL.przejazd"
            @kup="act({t: 'ulepsz-przejazd', x, y})"
          />
        </li>
      </ol>
      <section v-if="c.category !== 'W'" class="sekcja">
        <div class="tabliczka">
          <span class="wylam" aria-hidden="true">WYŁAM<br />MNIE</span>
          <p>
            {{
              c.sign
                ? 'Tabliczka wisi. Kierowcy rzadziej stoją pod szlabanem i myślą.'
                : 'Kierowca zamknięty na torach zwykle nie wie, że szlaban wolno wyłamać. Tabliczka mu powie.'
            }}
          </p>
          <Stempel v-if="c.sign" napis="Wisi" maly />
        </div>
        <Bilet
          v-if="!c.sign"
          class="bilet"
          opis="Powieś tabliczkę"
          :cena="SIGN_COST"
          :poziom="TOOL_LEVEL.przejazd"
          @kup="act({t: 'tabliczka', x, y})"
        />
        <p v-if="c.accidents" class="cicho licznik">
          {{ c.accidents }} {{ odmien(c.accidents, 'auto wylądowało', 'auta wylądowały', 'aut wylądowało') }} tu w stogu siana.
        </p>
      </section>
    </template>
    <p v-else class="sekcja">Tor albo droga zniknęły, a przejazd razem z nimi.</p>
  </Arkusz>
</template>

<style scoped>
.drabina {
  padding: 8px 0 14px;
}

/* Szczeble drabiny: kreska łączy kategorie, a przebyte są zamalowane */
li {
  position: relative;
  display: grid;
  grid-template-columns: 38px 74px 1fr;
  align-items: center;
  gap: 4px 12px;
  padding: 7px 0;
}

li::before {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 16px;
  width: 6px;
  background: var(--papier-c);
  content: '';
}

li.minione::before {
  background: var(--druk);
}

li.teraz::before {
  background: linear-gradient(var(--druk) 50%, var(--papier-c) 50%);
}

li:first-child::before {
  top: 50%;
}

li:last-child::before {
  bottom: 50%;
}

.kat {
  position: relative;
  display: grid;
  place-items: center;
  height: 38px;
  border: 3px solid var(--druk);
  background: var(--biel);
  font: 800 26px/1 var(--napis);
}

.minione .kat {
  background: var(--druk);
  color: #fff;
}

.teraz .kat {
  background: var(--zolty);
  box-shadow: 0 0 0 4px var(--zolty);
}

li:not(.teraz, .nastepne) {
  color: var(--szary);
}

li:not(.teraz, .nastepne) :deep(svg) {
  opacity: 0.5;
}

.opis {
  display: grid;
  gap: 4px;
}

h3 {
  font-size: 22px;
}

.teraz h3 {
  font-size: 26px;
}

.opis p {
  font-size: 15px;
  line-height: 1.25;
}

.ryzyko {
  display: block;
  height: 8px;
  background: var(--papier-c);
}

.ryzyko i {
  display: block;
  height: 100%;
  background: var(--czerwien);
}

li .bilet {
  grid-column: 2 / -1;
  margin: 4px 0 6px;
}

.tabliczka {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 12px;
}

.wylam {
  flex: none;
  padding: 7px 10px 5px;
  border: 3px solid var(--druk);
  background: var(--zolty);
  font: 800 23px/0.9 var(--napis);
  text-align: center;
  rotate: -3deg;
}

.tabliczka p {
  flex: 1;
  font-size: 15px;
  line-height: 1.3;
}

.licznik {
  margin-top: 10px;
}
</style>
