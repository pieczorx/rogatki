<script setup lang="ts">
import {computed} from 'vue'
import {MAX_LEVEL, type Tool, TOOL_LEVEL, xpForLevel} from '../../../shared/balance.ts'
import {VEHICLE_LIST} from '../../../shared/catalog/vehicles.ts'
import {GOALS} from '../../../shared/goals.ts'
import {ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import {ile, liczba} from '../slowa.ts'
import Stempel from '../Stempel.vue'
import Tor from '../Tor.vue'

const nr = computed(() => ui.me?.goal ?? 0)
const teraz = computed(() => GOALS[nr.value])
const mam = computed(() => (teraz.value ? Math.min(teraz.value.count, Math.floor(ui.me?.stats[teraz.value.stat] ?? 0)) : 0))
const zrobione = computed(() => GOALS.slice(0, nr.value).toReversed())
const potem = computed(() => GOALS.slice(nr.value + 1, nr.value + 3))

const NAZWY: Record<Tool, string> = {
  most: 'mosty',
  tunel: 'tunele',
  trakcja: 'trakcja',
  tramwaj: 'tramwaje',
  maszynista: 'maszyniści',
  miasto: 'miasta',
  przejazd: 'lepsze przejazdy',
  droga: 'drogi'
}
const awans = computed(() => {
  const poziom = (ui.me?.level ?? 1) + 1
  if (poziom > MAX_LEVEL) return null
  const nowe = (Object.keys(TOOL_LEVEL) as Tool[]).filter(t => TOOL_LEVEL[t] === poziom).map(t => NAZWY[t])
  const pojazdy = VEHICLE_LIST.filter(v => v.level === poziom).length
  if (pojazdy) nowe.push(ile(pojazdy, 'nowy pojazd', 'nowe pojazdy', 'nowych pojazdów'))
  const od = xpForLevel(poziom - 1)
  return {poziom, nowe: nowe.join(', '), jest: (ui.me?.xp ?? 0) - od, trzeba: xpForLevel(poziom) - od}
})
</script>

<template>
  <Arkusz tytul="Cele" :podtytul="`Zaliczone ${nr} z ${GOALS.length}`">
    <section v-if="teraz" class="sekcja teraz plakat">
      <h3>{{ teraz.text }}</h3>
      <Tor :ile="mam" :z="teraz.count" :opis="teraz.text" />
      <p class="licznik liczba">
        <span><b>{{ liczba(mam) }}</b> z {{ liczba(teraz.count) }}</span>
        <span>zostało {{ liczba(teraz.count - mam) }}</span>
      </p>
      <p>{{ teraz.hint }}</p>
      <p class="nagroda">Nagroda <b class="liczba">{{ liczba(teraz.reward) }} zł</b></p>
    </section>
    <section v-else class="sekcja teraz plakat">
      <h3>Wszystkie cele zaliczone</h3>
      <p>Rozkład się skończył. Dalej jedziesz po swojemu.</p>
    </section>

    <section v-if="potem.length" class="sekcja">
      <h3>Potem</h3>
      <ol>
        <li v-for="g in potem" :key="g.text" class="wiersz potem">
          <Ikona znak="dalej" /> <span>{{ g.text }}</span> <span class="liczba">{{ liczba(g.reward) }} zł</span>
        </li>
      </ol>
    </section>

    <section v-if="awans" class="sekcja">
      <h3>Poziom {{ awans.poziom }} <span class="cicho liczba">jeszcze {{ liczba(awans.trzeba - awans.jest) }} pkt</span></h3>
      <Tor :ile="awans.jest" :z="awans.trzeba" :opis="`Droga do poziomu ${awans.poziom}`" />
      <p v-if="awans.nowe" class="nowe">Odblokuje: {{ awans.nowe }}.</p>
    </section>

    <section class="sekcja">
      <h3>Zrobione</h3>
      <ol v-if="zrobione.length">
        <li v-for="g in zrobione" :key="g.text" class="wiersz">
          <span class="nazwa">{{ g.text }}</span> <Stempel napis="Zaliczone" maly />
        </li>
      </ol>
      <p v-else class="cicho">Tu będą pieczątki. Pierwsza za tory do sąsiedniej wsi.</p>
    </section>
  </Arkusz>
</template>

<style scoped>
.teraz {
  display: grid;
  gap: 9px;
  margin: 0 -16px;
  padding: 18px 16px 16px;
  box-shadow: none;
}

.teraz h3 {
  margin: 0;
  font-size: 32px;
  line-height: 0.95;
}

.licznik {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font: 650 21px/1 var(--napis);
}

.licznik b {
  font-size: 34px;
  font-weight: 800;
}

.nagroda b {
  font: 780 24px/1 var(--napis);
}

.wiersz {
  font: 680 21px/1.05 var(--napis);
}

.nazwa,
.potem span:nth-of-type(1) {
  flex: 1;
}

.potem {
  --ikona: 14px;
  color: var(--szary);
}

.nowe {
  margin-top: 8px;
}
</style>
