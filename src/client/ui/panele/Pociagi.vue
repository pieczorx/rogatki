<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {MIN_STOPS, trybOf} from '../../../shared/kursy.ts'
import type {TrainSummary} from '../../../shared/protocol.ts'
import {actions, openPanel, tabor, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import Linia from '../Linia.vue'
import Model from '../Model.vue'
import {mojePociagi, nazwaCelu} from '../pamiec.ts'
import PowodPostoju from '../Powod.vue'
import Rzecz from '../Rzecz.vue'
import {kwota, stanPojazdu, STATUS} from '../slowa.ts'
import WGarazu from '../WGarazu.vue'
import {nazwaTowaru} from '../surowce.ts'
import Wjazd from '../Wjazd.vue'
import Zapelnienie from '../Zapelnienie.vue'

const lista = ref<TrainSummary[] | null>(null)
const blad = ref(false)
let zegar = 0

async function odswiez(): Promise<void> {
  const nowa = await mojePociagi()
  blad.value = nowa === null
  if (nowa) lista.value = nowa
}
onMounted(() => {
  void odswiez()
  zegar = window.setInterval(odswiez, 4000)
})
onBeforeUnmount(() => clearInterval(zegar))
// Sprzedany, odstawiony albo dowieziony pojazd ma zniknąć z listy albo zmienić na niej miejsce od razu, choćby zrobiła to druga karta
watch(() => tabor.zmiana, odswiez)

/** Kłopoty na górze: to jedyne wiersze, które czegoś chcą od gracza. Zaraz po nich garaż i brak drutu, bo tam nic samo nie ruszy. */
const WAGA = {zle: 0, stoi: 2, dobrze: 3} as const
const waga = (t: TrainSummary): number => (t.garaz || (t.powod && !t.driver) ? 1 : WAGA[STATUS[t.status].ton])
const rzedy = computed(() => (lista.value ?? []).toSorted((a, b) => waga(a) - waga(b) || b.earned - a.earned))
/** Dokąd jedzie teraz, a gdy stoi, co się z nim dzieje. Dłuższy postój tłumaczy osobny wiersz. */
function opis(t: TrainSummary): string {
  const cel = t.stops[t.next]
  if (t.status === 'jazda' && t.driver && cel !== undefined)
    return t.layer === 'woda' ? tr('Płynie do: {cel}', {cel: nazwaCelu(cel)}) : tr('Jedzie do: {cel}', {cel: nazwaCelu(cel)})
  return stanPojazdu(t.status, t.layer)
}
function kurs(t: TrainSummary): string {
  if (!t.driver || t.stops.length < MIN_STOPS) return t.layer === 'woda' ? tr('Bez kapitana') : tr('Bez maszynisty')
  // Przy dwóch przystankach w kółko i tam z powrotem to jedno i to samo
  return trybOf(t.tryb) === 'wahadlo' || t.stops.length === 2
    ? `${t.driver}: ${nazwaCelu(t.stops[0]!)} – ${nazwaCelu(t.stops.at(-1)!)}`
    : tr('{kto}: w kółko przez {n} {n|przystanek|przystanki|przystanków}', {kto: t.driver, n: t.stops.length})
}
const razem = computed(() => rzedy.value.reduce((s, t) => s + t.earned, 0))
const klopoty = computed(() => rzedy.value.filter(t => STATUS[t.status].ton === 'zle').length)
</script>

<template>
  <Arkusz :tytul="tr('Moje pojazdy')" :podtytul="lista?.length ? tr('Razem zarobiły {cena}', {cena: kwota(razem)}) : undefined">
    <section class="sekcja">
      <p v-if="klopoty" class="uwaga odstep">
        <Ikona znak="narzedzia" /> {{ tr('{n} {n|pojazd potrzebuje|pojazdy potrzebują|pojazdów potrzebuje} pomocy', {n: klopoty}) }}
      </p>
      <ul v-if="rzedy.length">
        <li v-for="(t, i) in rzedy" :key="t.id">
          <button
            type="button"
            class="wiersz"
            :data-start="i === 0 || undefined"
            :aria-label="tr('Otwórz {nazwa}', {nazwa: tr(t.name)})"
            @click="openPanel(t.statek === undefined ? {kind: 'pociag', id: t.id} : {kind: 'statek', id: t.statek})"
          >
            <Model
              :pojazd="vehicle(t.type)"
              :malowanie="t.kolor ? {body: t.kolor, accent: t.kolor} : undefined"
              :ludzie="t.seats ? t.people / t.seats : 0"
              :szer="108"
              :wys="54"
              przytnij
            />
            <span class="nazwa">
              <Linia v-if="t.linia" :numer="t.linia" />
              {{ tr(t.name) }}
              <small :class="STATUS[t.status].ton">{{ opis(t) }}</small>
              <small>{{ kurs(t) }}</small>
              <span v-if="t.cargo && !t.people" class="pelnia wiezie">
                <Zapelnienie :ile="t.cargo.amount" :miejsc="t.cargo.room" towar maly />
                <Rzecz v-for="g in t.cargo.towary ?? []" :key="g" :towar="g" :wys="28" :opis="nazwaTowaru(g)" />
              </span>
              <Zapelnienie v-else-if="t.seats" class="pelnia" :ile="t.people" :miejsc="t.seats" maly />
            </span>
            <b class="liczba">{{ kwota(t.earned) }}</b>
          </button>
          <button
            v-if="!t.garaz"
            type="button"
            class="wejdz"
            :title="tr('Pokaż: {nazwa}', {nazwa: tr(t.name)})"
            :aria-label="tr('Pokaż: {nazwa}', {nazwa: tr(t.name)})"
            @click="actions.lookAt(t.x, t.y)"
          >
            <Ikona znak="oko" />
          </button>
          <WGarazu v-if="t.garaz" :id="t.id" class="powod" :garaz="t.garaz" :layer="t.layer" :stops="t.stops" />
          <PowodPostoju v-else-if="t.powod" class="powod" :powod="t.powod" :layer="t.layer" />
          <p v-if="t.zamowien" class="cicho powod">
            {{ tr('{n} {n|rzecz czeka|rzeczy czekają|rzeczy czeka} na najbliższy przystanek.', {n: t.zamowien}) }}
          </p>
        </li>
      </ul>
      <p v-else-if="blad">{{ tr('Lista nie przyszła. Spróbujemy znowu za chwilę.') }}</p>
      <p v-else-if="lista">
        {{
          !ui.me?.stats.linia
            ? tr('Połącz torem dwa przystanki, a pierwsza drezyna przyjedzie sama i za darmo.')
            : tr('Żaden pociąg teraz nie jeździ. Następny czeka w kasie na przystanku.')
        }}
      </p>
      <p v-else class="cicho">{{ tr('Szukamy pociągów…') }}</p>
    </section>
    <section v-if="rzedy.length" class="sekcja">
      <Wjazd />
    </section>
  </Arkusz>
</template>

<style scoped>
.odstep {
  margin-bottom: 6px;
}

li {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
}

li + li {
  margin-top: 12px;
}

/* Powód należy do karty nad nim, więc podchodzi pod nią */
.powod {
  flex-basis: 100%;
  margin-top: 6px;
}

.wiersz {
  flex: 1;
  min-width: 0;
  min-height: 72px;
  margin: 0;
  padding: 6px 12px 7px 9px;
}

.nazwa {
  flex: 1;
  min-width: 0;
  font: 720 22px/1 var(--napis);
}

small {
  display: block;
  margin-top: 4px;
  color: var(--szary);
  font: 600 18px/1.05 var(--napis);
}

.pelnia {
  margin-top: 6px;
}

.wiezie {
  display: flex;
  align-items: center;
  gap: 5px;
}

small.dobrze {
  color: var(--zielen-c);
}

small.zle {
  color: var(--czerwien-c);
  font-weight: 750;
}

b {
  font: 760 21px/1 var(--napis);
  white-space: nowrap;
}

.wejdz {
  --ikona: 22px;
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  margin-right: -10px;
  border: 0;
  background: none;
  color: var(--granat);
}

.wejdz:hover {
  scale: 1.12;
}
</style>
