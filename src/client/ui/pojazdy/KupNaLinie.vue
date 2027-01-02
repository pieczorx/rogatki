<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {TOOL_LEVEL} from '../../../shared/balance.ts'
import type {Vehicle} from '../../../shared/catalog/types.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import {NAJWIECEJ_NARAZ} from '../../../shared/kupno.ts'
import type {Kupno} from '../../../shared/protocol.ts'
import {actions, ui} from '../../state.ts'
import Ikona from '../Ikona.vue'
import Linia from '../Linia.vue'
import Model from '../Model.vue'
import {przewijanyWBok} from '../wBok.ts'

/** Ile sztuk i na którą z moich linii. Sumę pokazuje bilet pod spodem, a serwer jeszcze raz sprawdza wszystko przed zapłatą. */
const props = defineProps<{v: Vehicle; station?: number | undefined; depot?: number | undefined}>()
const ile = defineModel<number>('ile', {required: true})
/** Pojazd, po którym nowe biorą kurs; null = bez kursu */
const linia = defineModel<number | null>('linia', {required: true})
const kupno = defineModel<Kupno | null>('kupno', {required: true})
/** Na niskim ekranie zaczyna jako jeden wiersz, żeby nie zabrać miejsca liście pojazdów */
const otwarte = defineModel<boolean>('otwarte', {required: true})

/** Tyle razy pyta się o drogę, bo serwer liczy ją na raty */
const PROB = 60
let zamkniety = false
let pytanie = 0
async function zapytaj(): Promise<void> {
  const nr = ++pytanie
  const {station, depot, v} = props
  for (let raz = 0; raz < PROB; raz++) {
    const wynik = await actions.act({
      t: 'kupno',
      vehicle: v.id,
      ...(station !== undefined && {station}),
      ...(depot !== undefined && {depot}),
      ...(linia.value !== null && {linia: linia.value})
    })
    if (zamkniety || nr !== pytanie || !wynik.ok) return
    if (!wynik.pending) return void (kupno.value = wynik.kupno ?? null)
    await new Promise(dalej => setTimeout(dalej, 60))
  }
}
/** Co tyle pyta się od nowa: mógł odjechać ktoś, kto stał przy przystanku */
const CO_MS = 8000
let zegar = 0
onMounted(() => {
  void zapytaj()
  zegar = window.setInterval(() => void zapytaj(), CO_MS)
})
watch(linia, zapytaj)
onBeforeUnmount(() => {
  zamkniety = true
  clearInterval(zegar)
})

const wolne = computed(() => (kupno.value ? Math.max(0, kupno.value.limit - kupno.value.ma) : 1))
const najwiecej = computed(() => Math.max(1, Math.min(NAJWIECEJ_NARAZ, wolne.value)))
watch(najwiecej, n => ile.value > n && (ile.value = n))
const zmien = (o: number): void => void (ile.value = Math.min(najwiecej.value, Math.max(1, ile.value + o)))

const linie = computed(() => kupno.value?.linie ?? [])
const wybrana = computed(() => linie.value.find(l => l.train === linia.value))
const sekund = computed(() => Math.round((kupno.value?.odstep ?? 0) / 1000))
const zdanie = computed(() => {
  if (!wybrana.value) return ile.value > 1 ? tr('Jeden stanie tutaj, reszta w garażu. Dowóz za darmo.') : ''
  const kto = tr('W cenie {n} {n|maszynista|maszynistów|maszynistów}.', {n: ile.value})
  return ile.value > 1 && sekund.value ? `${tr('Wyjadą po kolei, co {n} s.', {n: sekund.value})} ${kto}` : kto
})
const pasek = ref<HTMLElement>()
const {jest} = przewijanyWBok(pasek)
</script>

<template>
  <button v-if="kupno && !otwarte && (najwiecej > 1 || linie.length)" type="button" class="zwiniete" @click="otwarte = true">
    <Ikona znak="pociagi" /> {{ linie.length ? tr('Kup kilka albo od razu na linię') : tr('Kup kilka naraz') }} <Ikona znak="dalej" />
  </button>
  <div v-else-if="kupno && (najwiecej > 1 || linie.length)" class="kupno">
    <div class="ile">
      <button type="button" :aria-label="tr('Mniej')" :disabled="ile <= 1" @click="zmien(-1)"><Ikona znak="minus" /></button>
      <output class="liczba" :aria-label="tr('Ile sztuk')">{{ ile }}</output>
      <button type="button" :aria-label="tr('Więcej')" :disabled="ile >= najwiecej" @click="zmien(1)"><Ikona znak="plus" /></button>
      <!-- Cała kolejka, która wyjedzie, zderzak w zderzak -->
      <span class="kolejka" aria-hidden="true">
        <Model v-for="n in Math.min(ile, 6)" :key="n" :pojazd="v" widok="bok" :szer="52" :wys="24" przytnij />
      </span>
      <small
        ><b class="liczba">{{ kupno.ma + ile }}</b> {{ tr('z {n} pojazdów', {n: kupno.limit}) }}</small
      >
    </div>
    <div v-if="linie.length" ref="pasek" class="linie" :class="{dalej: jest.prawo}" role="group" :aria-label="tr('Na którą linię')">
      <button type="button" :aria-pressed="linia === null" @click="linia = null">{{ tr('Bez linii') }}</button>
      <button v-for="l in linie" :key="l.train" type="button" :aria-pressed="linia === l.train" @click="linia = l.train">
        <Linia v-if="l.linia" :numer="l.linia" />
        <span>
          {{ l.skad }} – {{ l.dokad }}
          <small>{{ tr('{n} {n|pojazd|pojazdy|pojazdów}', {n: l.pojazdow}) }}</small>
        </span>
      </button>
    </div>
    <p v-else-if="(ui.me?.level ?? 1) >= TOOL_LEVEL.maszynista && ile > 1" class="cicho">
      {{ tr('Gdy ułożysz tu pierwszy kurs, następne kupisz od razu na linię.') }}
    </p>
    <p v-if="wybrana && kupno.zle" class="zle" role="status"><Ikona znak="krzyk" /> {{ say(kupno.zle.text) }}</p>
    <p v-else-if="zdanie" class="cicho">{{ zdanie }}</p>
  </div>
</template>

<style scoped>
.kupno {
  display: grid;
  gap: 9px;
  margin: 3px -16px 11px;
  padding: 11px 16px 12px;
  background: var(--papier-c);
}

.zwiniete {
  --ikona: 20px;
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 44px;
  margin: 2px -16px 9px;
  padding: 0 16px;
  border: 0;
  background: var(--papier-c);
  color: var(--granat);
  font: 720 19px/1 var(--napis);
  text-align: left;
}

.zwiniete .ikona:last-child {
  --ikona: 16px;
  margin-left: auto;
}

.ile {
  display: flex;
  align-items: center;
  gap: 4px;
}

.ile button {
  --ikona: 17px;
  display: grid;
  flex: none;
  place-items: center;
  width: 46px;
  height: 42px;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: #fff;
  color: var(--granat);
  box-shadow: 0 4px 0 var(--linia);
}

.ile button:active:not(:disabled) {
  translate: 0 3px;
  box-shadow: 0 1px 0 var(--linia);
}

.ile button:disabled {
  opacity: 0.4;
}

output {
  min-width: 44px;
  font: 830 32px/1 var(--napis);
  text-align: center;
}

.kolejka {
  display: flex;
  flex: 1;
  justify-content: flex-end;
  min-width: 0;
  overflow: hidden;
  padding: 2px 4px 2px 10px;
}

/* Przy większej liczbie następny wystaje zza poprzedniego, więc rząd zawsze się mieści */
.kolejka .model {
  flex: 0 1 52px;
  min-width: 14px;
}

.ile small {
  flex: none;
  color: var(--szary);
  font: 640 18px/1 var(--napis);
  white-space: nowrap;
}

.ile small b {
  color: var(--druk);
  font-weight: 800;
}

.linie {
  display: flex;
  gap: 7px;
  overflow-x: auto;
  margin: 0 -16px;
  padding: 2px 16px 6px;
  scroll-padding-inline: 16px;
  scrollbar-width: none;
}

.linie.dalej {
  mask-image: linear-gradient(-90deg, transparent, #000 44px);
}

.linie button {
  display: flex;
  flex: none;
  align-items: center;
  gap: 9px;
  max-width: 250px;
  min-height: 48px;
  padding: 5px 13px 5px 9px;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  font: 700 19px/1 var(--napis);
  text-align: left;
}

.linie span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.linie small {
  display: block;
  margin-top: 3px;
  color: var(--szary);
  font: 620 17px/1 var(--napis);
}

.linie [aria-pressed='true'] {
  background: var(--zolty);
  box-shadow: 0 4px 0 var(--zolty-c);
}

.linie [aria-pressed='true'] small {
  color: inherit;
}

.zle {
  --ikona: 20px;
  display: flex;
  align-items: center;
  gap: 9px;
  color: var(--czerwien-c);
  font: 700 19px/1.1 var(--napis);
}
</style>
