<script setup lang="ts">
import {computed} from 'vue'
import {autoType} from '../../../shared/catalog/auta.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {MIN_STOPS, trybOf} from '../../../shared/kursy.ts'
import {wBaku} from '../../ladowanie.ts'
import {autoModel} from '../../render/auta/index.ts'
import {actions, openPanel} from '../../state.ts'
import {gdzieAuto, kierowca, oLadowaniu} from '../garaz.ts'
import Ikona from '../Ikona.vue'
import Linia from '../Linia.vue'
import Model from '../Model.vue'
import Obraz from '../Obraz.vue'
import {nazwaCelu} from '../pamiec.ts'
import Rejestracja from '../Rejestracja.vue'
import Rzecz from '../Rzecz.vue'
import {kwota, stanPojazdu, STATUS, zdanie} from '../slowa.ts'
import {nazwaTowaru} from '../surowce.ts'
import {uklad} from '../uklad.ts'
import Zapelnienie from '../Zapelnienie.vue'
import {type Pozycja, zamowienia, znakOf} from './lista.ts'
import Znak from './Znak.vue'

/** Pojazd w dwóch ciasnych liniach. Co wymaga słów i przycisków, chowa się za ikonką z lewej. */
const props = defineProps<{t: Pozycja; teraz: number; dymek: boolean; pierwszy?: boolean; y: number; wys: number}>()
defineEmits<{dymek: [otwarty: boolean]}>()

const znak = computed(() => znakOf(props.t, props.teraz))
/** Samochód stoi tam, gdzie się go zostawiło, więc zamiast kursu i zarobku ma odległość, tablicę i bak */
const auto = computed(() => {
  const a = props.t.samochod
  if (!a) return null
  const bak = wBaku(a)
  const {kat, napis} = gdzieAuto(a)
  // Na kablu procent rośnie, więc setka ma znaczyć pełno, a nie prawie pełno
  const procent = a.lad ? Math.floor(bak * 100) : Math.round(bak * 100)
  return {a, bak, procent, kat, gdzie: kierowca(a) ?? napis, kabel: oLadowaniu(a)}
})
/** Dokąd jedzie teraz; null, gdy stoi albo prowadzi go gracz */
const cel = computed(() => {
  const {status, driver, stops, next} = props.t
  const id = status === 'jazda' && driver ? stops[next] : undefined
  return id === undefined ? null : nazwaCelu(id)
})
const stan = computed(() => {
  const {status, layer, wrak, laweta} = props.t
  if (auto.value) return auto.value.gdzie
  if (wrak) return tr('Na dnie')
  if (laweta !== undefined) return tr('Na lawecie')
  if (cel.value === null) return stanPojazdu(status, layer)
  return layer === 'woda' ? tr('Płynie do: {cel}', {cel: cel.value}) : tr('Jedzie do: {cel}', {cel: cel.value})
})
const kurs = computed(() => {
  const {t} = props
  if (auto.value) return auto.value.kabel?.napis ?? ''
  if (!t.driver || t.stops.length < MIN_STOPS) return t.layer === 'woda' ? tr('Bez kapitana') : tr('Bez maszynisty')
  // Przy dwóch przystankach w kółko i tam z powrotem to jedno i to samo
  return trybOf(t.tryb) === 'wahadlo' || t.stops.length === 2
    ? `${t.driver}: ${nazwaCelu(t.stops[0]!)} – ${nazwaCelu(t.stops.at(-1)!)}`
    : tr('{kto}: w kółko przez {n} {n|przystanek|przystanki|przystanków}', {kto: t.driver, n: t.stops.length})
})
const ton = computed(() => (props.t.wrak ? 'zle' : STATUS[props.t.status].ton))
/** Na wąskim telefonie z kursu zostałby sam początek */
const krotko = computed(() => uklad.ciasno && !uklad.lezy)
/** To, co się nie zmieściło, i powód postoju zbyt krótkiego na ikonkę */
const calosc = computed(() =>
  [
    tr(props.t.name),
    auto.value?.a.plate,
    stan.value,
    kurs.value,
    auto.value && tr('Paliwo {n}%', {n: auto.value.procent}),
    props.t.powod && zdanie(props.t.powod.text)
  ]
    .filter(Boolean)
    .join('\n')
)
function otworz(): void {
  const {id, statek} = props.t
  openPanel(auto.value ? {kind: 'auto', id} : statek === undefined ? {kind: 'pociag', id} : {kind: 'statek', id: statek})
}
</script>

<template>
  <li class="pojazd" :data-id="t.id" :style="{top: `${y}px`, height: `${wys}px`}">
    <Znak v-if="znak" class="lewy" :t="t" :znak="znak" :otwarty="dymek" @dymek="on => $emit('dymek', on)" />
    <span v-else class="lewy" aria-hidden="true"><i :class="ton" /></span>
    <button
      type="button"
      class="otworz"
      :data-start="pierwszy || undefined"
      :title="calosc"
      :aria-label="tr('Otwórz {nazwa}', {nazwa: tr(t.name)})"
      :aria-description="calosc"
      @click="otworz"
    >
      <Obraz
        v-if="auto"
        :klucz="`auto|${auto.a.type}|${auto.a.color}`"
        :ksztalt="() => autoModel(auto!.a.type, auto!.a.color)"
        :szer="uklad.ciasno ? 88 : 128"
        :wys="uklad.ciasno ? 44 : 41"
        widok="bok"
      />
      <Model
        v-else
        :pojazd="vehicle(t.type)"
        :malowanie="t.kolor ? {body: t.kolor, accent: t.kolor} : undefined"
        :ludzie="t.seats ? t.people / t.seats : 0"
        :szer="uklad.ciasno ? 88 : 128"
        :wys="uklad.ciasno ? 44 : 41"
        widok="bok"
        przytnij
      />
      <span class="opis">
        <span class="linijka">
          <Linia v-if="t.linia" :numer="t.linia" />
          <b class="nazwa">{{ tr(t.name) }}</b>
          <span v-if="t.zamowien && znak?.co !== 'zamowienia'" class="czekaja" role="img" :aria-label="zamowienia(t.zamowien)">
            <Ikona znak="towary" />{{ t.zamowien }}
          </span>
          <Rejestracja v-if="auto" class="blacha" :numer="auto.a.plate" :fuel="autoType(auto.a.type).fuel" />
          <b v-else class="liczba">{{ kwota(t.earned) }}</b>
        </span>
        <span class="linijka">
          <Ikona v-if="auto && !auto.a.driver" class="dokad" znak="strzalka" :style="{rotate: `${auto.kat}deg`}" />
          <small
            ><span :class="ton">{{ cel === null ? stan : `→ ${cel}` }}</span>{{ (krotko && t.driver) || !kurs ? '' : ` · ${kurs}` }}</small
          >
          <span v-if="auto" class="bak" :class="{malo: auto.bak < 0.15}" role="img" :aria-label="tr('Paliwo {n}%', {n: auto.procent})">
            <Ikona :znak="autoType(auto.a.type).fuel === 'prad' ? 'trakcja' : 'dystrybutor'" />{{ auto.procent }}%
          </span>
          <template v-else-if="t.cargo && !t.people">
            <Rzecz v-for="g in t.cargo.towary?.slice(0, 2) ?? []" :key="g" :towar="g" :wys="20" :opis="nazwaTowaru(g)" />
            <Zapelnienie class="pelnia" :ile="t.cargo.amount" :miejsc="t.cargo.room" towar maly />
          </template>
          <Zapelnienie v-else-if="t.seats" class="pelnia" :ile="t.people" :miejsc="t.seats" maly />
        </span>
      </span>
    </button>
    <button
      v-if="!t.garaz"
      type="button"
      class="oko"
      :title="tr('Pokaż: {nazwa}', {nazwa: tr(t.name)})"
      :aria-label="tr('Pokaż: {nazwa}', {nazwa: tr(t.name)})"
      @click="actions.lookAt(t.x, t.y)"
    >
      <Ikona znak="oko" />
    </button>
    <span v-else class="oko" />
  </li>
</template>

<style scoped>
.pojazd {
  position: absolute;
  right: 0;
  left: 0;
  display: flex;
  overflow: hidden;
  border-radius: 7px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
}

.lewy {
  display: flex;
  flex: none;
  align-items: stretch;
  width: 32px;
}

i {
  width: 9px;
  height: 9px;
  margin: auto;
  border-radius: 50%;
  background: var(--linia);
}

i.dobrze {
  background: var(--zielen);
}

i.zle {
  background: var(--czerwien);
}

.otworz {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 9px;
  min-width: 0;
  padding: 0 0 0 5px;
  border: 0;
  background: none;
  text-align: left;
}

.pojazd:has(.otworz:hover) {
  background: #fff9e6;
}

.otworz:active {
  translate: 0 1px;
}

.otworz:focus-visible,
.oko:focus-visible {
  outline-offset: -4px;
}

.opis {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
}

.linijka {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  height: 20px;
}

.linijka .linia {
  min-width: 26px;
  padding: 2px 5px 1px;
  font-size: 16px;
}

.nazwa,
small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nazwa {
  font: 740 20px/1.05 var(--napis);
}

small {
  flex: 1;
  color: var(--szary);
  font: 600 17px/1.1 var(--napis);
}

.dobrze {
  color: var(--zielen-c);
}

.zle {
  color: var(--czerwien-c);
  font-weight: 750;
}

.liczba {
  margin-left: auto;
  padding-left: 4px;
  font: 760 19px/1 var(--napis);
  white-space: nowrap;
}

.czekaja {
  --ikona: 15px;
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 3px;
  color: var(--szary);
  font: 700 16px/1 var(--napis);
}

.linijka .blacha {
  flex: none;
  height: 20px;
  margin-left: auto;
  padding-right: 6px;
  border-width: 1.5px;
  font-size: 15px;
}

.blacha :deep(i) {
  width: 13px;
  margin-right: 5px;
  font-size: 9px;
}

.dokad {
  --ikona: 13px;
  flex: none;
  color: var(--szary);
}

.bak {
  --ikona: 14px;
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 4px;
  color: var(--szary);
  font: 700 16px/1 var(--napis);
}

.bak.malo {
  color: var(--czerwien-c);
}

.linijka .pelnia {
  gap: 4px;
  padding: 2px 7px 1px 5px;
  font-size: 15px;
}

.pelnia :deep(svg) {
  height: 12px;
}

.oko {
  --ikona: 20px;
  display: grid;
  flex: none;
  place-items: center;
  width: 38px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--granat);
}

.oko:hover {
  color: var(--granat-j);
  scale: 1.12;
}

.ciasno .lewy {
  width: 36px;
}

.ciasno .otworz {
  gap: 7px;
  padding-left: 2px;
}

.ciasno .oko {
  width: 42px;
}
</style>
