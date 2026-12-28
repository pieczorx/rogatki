<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {AUTO_LIST, type AutoType} from '../../../shared/catalog/auta.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {carsAt, FUELS, marginFor} from '../../../shared/jazda.ts'
import {autoModel} from '../../render/auta/index.ts'
import {act, openPanel, toast, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'
import Obraz from '../Obraz.vue'
import Pasek from '../Pasek.vue'
import {kwota, liczba, naKmh} from '../slowa.ts'
import {uklad} from '../uklad.ts'

/** Plac z autami: u góry to, które się ogląda, a pod nim reszta w rzędach */
const props = defineProps<{id: number}>()

const budynek = computed(() => world.buildings.get(props.id))
const typ = computed(() => (budynek.value ? buildingType(budynek.value.type) : null))
const lista = computed(() => (typ.value ? carsAt(typ.value.id) : []))
const poziom = computed(() => ui.me?.level ?? 1)
const prowizja = computed(() => (budynek.value ? marginFor(budynek.value, ui.me?.id ?? -1) : 0))
const cena = (podstawa: number): number => Math.round(podstawa * (1 + prowizja.value))

/** Najdroższe z tych, na które wystarcza poziom i pieniędzy, bo o takim się myśli */
const wybrane = ref(
  lista.value.findLast(a => a.level <= poziom.value && cena(a.price) <= (ui.me?.money ?? 0))?.id ?? lista.value[0]?.id ?? ''
)
const auto = computed(() => lista.value.find(a => a.id === wybrane.value) ?? null)
const kolor = ref(auto.value?.colors[0] ?? '')
watch(auto, a => (kolor.value = a?.colors[0] ?? ''))

const NA_SPRZEDAZ = AUTO_LIST.filter(a => a.price !== null)
const maks = {
  speed: Math.max(...NA_SPRZEDAZ.map(a => a.speed)),
  range: Math.max(...NA_SPRZEDAZ.map(a => a.range)),
  acc: Math.max(...NA_SPRZEDAZ.map(a => a.acc))
}

/** Do setki liczy się tylko tym, które w ogóle ją osiągają */
const zryw = ({speed, acc}: AutoType): string =>
  naKmh(speed) < 100 ? tr('{n} s do pełnej', {n: Math.round(speed / acc)}) : tr('{n} s do setki', {n: Math.round(10 / acc)})

const czeka = ref(false)
async function kup(): Promise<void> {
  if (!auto.value) return
  czeka.value = true
  const wynik = await act({t: 'kup-auto', shop: props.id, type: auto.value.id, color: kolor.value})
  czeka.value = false
  if (!wynik) return
  toast(tr('Kluczyki twoje. Auto stoi przy najbliższej drodze.'), 'dobrze')
  openPanel(wynik.id === undefined ? null : {kind: 'auto', id: wynik.id})
}
</script>

<template>
  <Arkusz
    v-if="typ"
    :tytul="tr(typ.name)"
    :podtytul="prowizja ? tr('Z prowizją {n}%', {n: Math.round(prowizja * 100)}) : tr('Bez prowizji')"
  >
    <template #gora>
      <section v-if="auto" class="okaz">
        <div class="niebo">
          <Obraz
            :klucz="`auto|${auto.id}|${kolor}`"
            :ksztalt="() => autoModel(auto!.id, kolor)"
            :szer="uklad.ciasno ? 210 : 300"
            :wys="uklad.ciasno ? 100 : 150"
            widok="skos"
            :opis="tr(auto.name)"
          />
          <div class="lakiery" role="group" :aria-label="tr('Lakier')">
            <button
              v-for="(k, i) in auto.colors"
              :key="k"
              type="button"
              :aria-pressed="kolor === k"
              :aria-label="tr('Lakier {n}', {n: i + 1})"
              :style="{'--lakier': k}"
              @click="kolor = k"
            />
          </div>
        </div>
        <div class="opis">
          <h3>{{ tr(auto.name) }}</h3>
          <p>{{ tr(auto.joke) }}</p>
          <Pasek :nazwa="tr('Prędkość')" :ile="auto.speed" :maks="maks.speed" :napis="`${naKmh(auto.speed)} km/h`" />
          <Pasek :nazwa="tr('Zryw')" :ile="auto.acc" :maks="maks.acc" :napis="zryw(auto)" />
          <Pasek :nazwa="tr('Zasięg')" :ile="auto.range" :maks="maks.range" :napis="`${liczba(auto.range / 100)} km`" />
          <span class="drobne">
            <span><Ikona znak="osoba" /> {{ auto.seats }}</span>
            <span>{{ tr('Bagażnik {n}', {n: auto.trunk}) }}</span>
            <span>{{ tr(FUELS[auto.fuel].name) }}</span>
          </span>
        </div>
      </section>
    </template>

    <ul v-if="lista.length > 1" class="lista">
      <li v-for="a in lista" :key="a.id">
        <button type="button" class="karta" :class="{zamkniety: a.level > poziom}" :aria-pressed="wybrane === a.id" @click="wybrane = a.id">
          <Obraz :klucz="`auto|${a.id}|${a.colors[0]}`" :ksztalt="() => autoModel(a.id, a.colors[0]!)" :szer="150" :wys="70" widok="skos" />
          <span class="nazwa">{{ tr(a.name) }}</span>
          <span v-if="a.level > poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poz. {n}', {n: a.level}) }}</span>
          <b v-else class="liczba" :class="{drogi: cena(a.price) > (ui.me?.money ?? 0)}">{{ kwota(cena(a.price)) }}</b>
        </button>
      </li>
    </ul>

    <template v-if="auto" #dol>
      <Bilet data-start :opis="tr('Biorę to')" :cena="cena(auto.price)" :poziom="auto.level" :czeka="czeka" @kup="kup" />
    </template>
  </Arkusz>
</template>

<style scoped>
.okaz {
  flex: none;
}

.niebo {
  position: relative;
  display: grid;
  place-items: center;
  padding: 16px 12px 4px;
}

.lakiery {
  position: absolute;
  top: 12px;
  right: 10px;
  display: grid;
  gap: 2px;
}

/* Kółko ma 26 px, ale trafia się w 40 */
.lakiery button {
  display: grid;
  place-items: center;
  width: 40px;
  height: 34px;
  padding: 0;
  border: 0;
  background: none;
}

.lakiery button::before {
  width: 26px;
  height: 26px;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--lakier);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.45),
    0 2px 0 rgb(9 18 38 / 0.35);
  content: '';
  transition: scale 0.3s var(--sprezyna);
}

.lakiery [aria-pressed='true']::before {
  outline: 3px solid #fff;
  scale: 1.12;
}

.opis {
  display: grid;
  gap: 2px;
  padding: 12px 16px 12px;
}

.opis h3 {
  font-size: 28px;
}

.opis p {
  margin-bottom: 6px;
  font-size: 16px;
}

.drobne {
  --ikona: 17px;
  display: flex;
  gap: 18px;
  margin-top: 6px;
  font: 700 19px/1 var(--napis);
}

.drobne span {
  display: flex;
  align-items: center;
  gap: 5px;
}

.lista {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 10px;
  padding: 12px 0 14px;
  border-top: 2px solid var(--papier-c);
}

.karta {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 6px 8px;
  width: 100%;
  height: 100%;
  padding: 7px 11px 9px;
  border: 0;
  border-radius: 11px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  text-align: left;
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.12s;
}

.karta .obraz {
  grid-column: 1 / -1;
  justify-self: center;
}

.karta:hover {
  translate: 0 -2px;
  box-shadow: 0 6px 0 var(--linia);
}

.karta[aria-pressed='true'] {
  background: var(--zolty);
  box-shadow: 0 4px 0 var(--zolty-c);
}

.karta:focus-visible {
  outline-offset: -4px;
}

.nazwa {
  font: 730 20px/0.98 var(--napis);
}

.karta b {
  font: 790 20px/1 var(--napis);
  white-space: nowrap;
}

.drogi,
.poziom {
  color: var(--szary);
}

[aria-pressed='true'] :is(.drogi, .poziom) {
  color: inherit;
}

.poziom {
  --ikona: 13px;
  display: flex;
  align-items: center;
  gap: 4px;
  font: 680 18px/1 var(--napis);
  white-space: nowrap;
}

.zamkniety .obraz {
  opacity: 0.55;
  filter: grayscale(0.75);
}

.ciasno .opis p {
  display: none;
}

.ciasno .niebo {
  padding-top: 10px;
}
</style>
