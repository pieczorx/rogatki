<script setup lang="ts">
import {computed} from 'vue'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {coDaje} from '../../shared/co-daje.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {TRACK_ERRORS, type TrackError} from '../../shared/rail.ts'
import {NAME_LIMIT} from '../../shared/nazwy.ts'
import {STOPS} from '../../shared/catalog/przystanki.ts'
import {ciagnieSie} from '../plany/ciag.ts'
import {przejscie} from '../przejscie.ts'
import {newName} from '../rozeznanie.ts'
import {actions, facing, roboty, turnable, ui, useTool} from '../state.ts'
import type {NazwaBryly} from './bryly.ts'
import AutobusOpcje from './AutobusOpcje.vue'
import Bryla from './Bryla.vue'
import Dostawy from './Dostawy.vue'
import DrogaOpcje from './DrogaOpcje.vue'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'
import {tematNarzedzia} from './jak.ts'
import {doAutobusow, opisNarzedzia} from './narzedzia.ts'
import Obraz from './Obraz.vue'
import Plakietka from './Plakietka.vue'
import PlotOpcje from './PlotOpcje.vue'
import {przystanek as obrazek} from './sceny.ts'
import {kwota} from './slowa.ts'
import TorOpcje from './TorOpcje.vue'
import Przejscie from './Przejscie.vue'
import PrzeprawaOpcje from './PrzeprawaOpcje.vue'
import PrzystanekOpcje from './PrzystanekOpcje.vue'
import TramwajOpcje from './TramwajOpcje.vue'
import {uklad} from './uklad.ts'
import Zloze from './Zloze.vue'
import ZnakZapytania from './ZnakZapytania.vue'

/** Narzędzie w ręku: co to jest, co teraz wskazać, ile to będzie kosztować i dlaczego się nie da */
const opis = computed(() => (ui.tool ? opisNarzedzia(ui.tool) : null))
const plan = computed(() => ui.plan)
const cena = computed(() => plan.value?.cost ?? opis.value?.cena ?? null)
const brakuje = computed(() => Math.max(0, (cena.value ?? 0) - (ui.me?.money ?? 0)))
/** Na telefonie cena stoi już na przycisku „Buduj”, a dwa razy ta sama zabierała miejsce mapie */
const naPrzycisku = computed(() => uklad.ciasno && !brakuje.value && ui.prompts.some(p => p.id === 'buduj'))
const blad = computed(() => {
  const e = plan.value?.error
  return e ? say(TRACK_ERRORS[e as TrackError] ?? e) : null
})
const sklad = computed(() => {
  const p = plan.value
  if (!p) return []
  return [
    {n: p.length, ikona: '', napis: tr('{n} {n|pole|pola|pól}', {n: p.length})},
    {n: p.bridges, ikona: 'most', napis: tr('{n} {n|pole mostu|pola mostu|pól mostu}', {n: p.bridges})},
    {n: p.tunnels, ikona: 'tunel', napis: tr('{n} {n|pole tunelu|pola tunelu|pól tunelu}', {n: p.tunnels})},
    {n: p.crossings, ikona: 'przejazd', napis: tr('{n} {n|przejazd|przejazdy|przejazdów}', {n: p.crossings})},
    {n: p.zlacza ?? 0, ikona: 'zwrotnica', napis: tr('{n} {n|połączenie|połączenia|połączeń} z torem', {n: p.zlacza ?? 0})},
    {n: p.znika?.drogi ?? 0, ikona: 'burz', napis: tr('zniknie {n} {n|pole|pola|pól} drogi', {n: p.znika?.drogi ?? 0})},
    {n: p.znika?.ozdoby ?? 0, ikona: 'kosz', napis: tr('zniknie {n} {n|drobiazg|drobiazgi|drobiazgów}', {n: p.znika?.ozdoby ?? 0})}
  ].filter(s => s.n > 0)
})
const tramwaj = computed(() => (ui.tool?.kind === 'tor' || ui.tool?.kind === 'stacja') && ui.tool.layer === 'tram')
const autobus = computed(() => ui.tool !== null && doAutobusow(ui.tool))
const ogrodzenie = computed(() => ciagnieSie(ui.tool))
const kolej = computed(() => ui.tool?.kind === 'tor' && ui.tool.layer === 'rail')
/** Co z tego będzie, jest ważniejsze niż instrukcja obsługi narzędzia */
const wrozba = computed(() => plan.value?.say ?? null)
/** Karta torów jest najwyższa: ze zdaniem, wyborem przejścia i liczbami naraz wepchnęłaby przycisk pod mapkę */
const pelna = computed(() => uklad.lezy && (tramwaj.value || kolej.value) && (!!wrozba.value || !!przejscie.nad))
/** Przed pierwszą linią liczy się tylko to, gdzie postawić najprostszy */
const przystanek = computed(
  () => ui.tool?.kind === 'stacja' && (ui.tool.layer === 'woda' || (ui.tool.layer === 'rail' && !!ui.me?.stats.linia))
)
/** Wybrany z katalogu pokazuje się taki, jaki stanie */
const rodzaj = computed(() => (ui.tool?.kind === 'stacja' && ui.tool.type ? STOPS.get(ui.tool.type) : undefined))
const cofanie = computed(() => roboty.cofnij && ['droga', 'wezel', 'myto', 'burz'].includes(ui.tool?.kind ?? ''))
const figurka = computed((): NazwaBryly => opis.value?.ikona as NazwaBryly)
/** Ziemia jest w cenie, więc trzeba powiedzieć, ile z niej to sama ziemia */
const ziemia = computed(() => {
  const l = plan.value?.land
  if (!l?.cost || ui.tool?.kind === 'dzialka') return null
  return l.plots === 1
    ? tr('w tym ziemia {cena}, jedna działka', {cena: kwota(l.cost)})
    : tr('w tym ziemia {cena}, {n} {n|działka|działki|działek}', {cena: kwota(l.cost), n: l.plots})
})
/** Peron dwustronny przynosi drugi tor ze sobą, więc też mówi, ile on kosztuje */
const drugiTor = computed(() => {
  const cena = plan.value?.drugiTor
  return cena ? tr('w tym drugi tor z rozjazdami {cena}', {cena: kwota(cena)}) : null
})
/** Nazwa stoi obok ceny, więc nowa osada nie potrzebuje osobnego okna */
const nazwa = computed({get: () => facing.name ?? '', set: (n: string) => (facing.name = n)})
const temat = computed(tematNarzedzia)
/** Kopalnia w ręku pyta, gdzie jest węgiel */
const zloze = computed(() => (ui.tool?.kind === 'budynek' ? buildingType(ui.tool.type).deposit : undefined))
/** Czego brakuje, widać także w złym miejscu: lepszego nie ma po co szukać, dopóki nie ma z czego budować */
const materialy = computed(() => (blad.value && !plan.value?.materialy?.wycena?.brak ? undefined : plan.value?.materialy))
</script>

<template>
  <section v-if="opis" class="plan szklo" :class="{zle: blad, czeka: przejscie.nad}" :aria-label="tr('Narzędzie w ręku')">
    <Obraz
      v-if="rodzaj"
      :key="rodzaj.id"
      class="co"
      :klucz="`przystanek ${rodzaj.id}`"
      :ksztalt="() => obrazek(rodzaj!, 1)"
      widok="skos"
      :szer="uklad.ciasno ? 74 : 106"
      :wys="uklad.ciasno ? 50 : 72"
    />
    <Bryla v-else class="co" :znak="figurka" :wys="uklad.ciasno ? 50 : 72" />
    <div class="tekst">
      <h3>{{ opis.nazwa }} <Plakietka v-if="plan?.daje" :typ="plan.daje.typ" /></h3>
      <p v-if="blad" class="blad" role="status"><Ikona znak="zamknij" /> {{ blad }}</p>
      <p v-else-if="wrozba" class="wrozba" :class="{kiepska: !wrozba.good}" role="status">{{ wrozba.text }}</p>
      <p v-else-if="!(ziemia && uklad.ciasno) && !plan?.daje">{{ opis.krok }}</p>
      <template v-if="plan && !blad">
        <p v-if="plan.odsun" class="odsun"><Ikona znak="granica" /><span>{{ plan.odsun }}</span></p>
        <p v-if="plan.daje?.kolo && !(plan.found && uklad.ciasno)" class="odsun" :class="{kiepska: !plan.daje.kolo.good}">
          <Ikona znak="kolko" /><span>{{ plan.daje.kolo.text }}</span>
        </p>
        <p v-else-if="plan.daje && !wrozba">{{ say(coDaje(plan.daje.typ).placi) }}</p>
      </template>
      <div v-if="plan?.found && !blad" class="osada">
        <input
          v-model="nazwa"
          class="pole"
          :maxlength="NAME_LIMIT.miasto"
          autocomplete="off"
          spellcheck="false"
          enterkeyhint="done"
          :aria-label="tr('Nazwa nowej osady')"
          :placeholder="tr('Nazwa osady')"
          @keydown.enter="($event.target as HTMLElement).blur()"
        />
        <button
          type="button"
          class="kostka"
          :aria-label="tr('Wylosuj nazwę')"
          :title="tr('Wylosuj nazwę')"
          @click="facing.name = newName()"
        >
          <Ikona znak="kostka" />
        </button>
      </div>
      <Zloze v-if="zloze && (blad || !plan)" :co="zloze" />
      <p v-if="ziemia && !blad && !(wrozba && uklad.ciasno) && !pelna" class="ziemia">{{ ziemia }}</p>
      <p v-if="drugiTor && !blad && !(wrozba && uklad.ciasno) && !pelna" class="ziemia">{{ drugiTor }}</p>
      <Dostawy v-if="materialy" class="materialy" :wycena="materialy.wycena" :liczy="materialy.liczy" :krotko="uklad.ciasno" ciemno />
      <ul v-if="sklad.length && !blad && !pelna">
        <li v-for="s in sklad" :key="s.napis" class="liczba"><Ikona v-if="s.ikona" :znak="s.ikona" /> {{ s.napis }}</li>
      </ul>
      <TramwajOpcje v-if="tramwaj && !uklad.ciasno" />
      <AutobusOpcje v-if="autobus && !uklad.ciasno" />
      <TorOpcje v-if="kolej && !uklad.ciasno" />
      <PlotOpcje v-if="ogrodzenie && !uklad.ciasno" />
      <PrzeprawaOpcje v-if="ui.tool?.kind === 'droga' && !blad" />
      <DrogaOpcje v-if="ui.tool?.kind === 'droga'" />
      <div v-if="ui.tool?.kind === 'droga' && przejscie.nad" class="opcje"><Przejscie /></div>
      <PrzystanekOpcje v-if="przystanek && !uklad.ciasno" />
    </div>
    <div v-if="cena && !naPrzycisku" class="cena liczba sciete" :class="{brak: brakuje}">
      {{ kwota(cena) }}
      <small v-if="brakuje">{{ tr('brakuje {n}', {n: Math.round(brakuje)}) }}</small>
    </div>
    <button
      v-if="cofanie"
      type="button"
      class="odloz"
      :aria-label="tr('Cofnij ostatnią robotę')"
      :title="tr('Cofnij')"
      @click="actions.cofnij()"
    >
      <Ikona znak="wstecz" />
      <Klawisz k="Z" />
    </button>
    <button
      v-if="turnable(ui.tool) && !tramwaj && !kolej && ui.tool?.kind !== 'droga'"
      type="button"
      class="odloz"
      :aria-label="tr('Obróć to, co stawiasz')"
      :title="tr('Obróć')"
      @click="actions.turnTool()"
    >
      <Ikona znak="zawroc" />
      <Klawisz k="R" pad="R3" />
    </button>
    <ZnakZapytania v-if="temat" class="odloz" :o="temat" />
    <button
      type="button"
      class="odloz anuluj"
      data-krok="odloz"
      :aria-label="tr('Anuluj budowanie')"
      :title="tr('Anuluj budowanie: Esc albo prawy przycisk myszy')"
      @click="useTool(null)"
    >
      <Ikona znak="zamknij" />
      <b v-if="!uklad.ciasno">{{ tr('Anuluj') }}</b>
      <Klawisz k="Esc" pad="kolko" />
    </button>
    <TramwajOpcje v-if="tramwaj && uklad.ciasno" />
    <AutobusOpcje v-if="autobus && uklad.ciasno" />
    <TorOpcje v-if="kolej && uklad.ciasno" />
    <PlotOpcje v-if="ogrodzenie && uklad.ciasno" />
    <PrzystanekOpcje v-if="przystanek && uklad.ciasno" />
  </section>
</template>

<style scoped src="./opcje.css"></style>
<style scoped>
.plan {
  --faza: 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: min(680px, 100vw - 24px);
  min-height: 68px;
  padding: 7px 8px 7px 14px;
  pointer-events: none;
  animation: wejdz 0.45s var(--sprezyna);
}

/* Karta łapie mysz, gdy jest w niej wiadukt do kliknięcia: trasa pod spodem już się nie zmienia, więc przycisk stoi w miejscu */
:root[data-wejscie='mysz'] .plan.czeka {
  pointer-events: auto;
}

@keyframes wejdz {
  from {
    opacity: 0;
    translate: 0 20px;
  }
}

/* Przyciski autobusów i tramwajów układają się w dwa wiersze, a nie w trzy */
.plan:has(.opcje) {
  max-width: min(770px, 100vw - 24px);
}

/* Figurka jest większa niż płytka i wychyla się do góry */
.co {
  margin: -22px 0 -2px;
  filter: drop-shadow(0 4px 3px rgb(9 18 38 / 0.45));
}

.tekst {
  display: grid;
  flex: 1;
  gap: 3px;
  min-width: 170px;
}

h3 {
  font-size: 25px;
  line-height: 0.95;
}

p {
  font-size: 16px;
  font-weight: 480;
  line-height: 1.25;
}

.blad {
  --ikona: 13px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #ffb3a4;
  font-weight: 620;
}

.zle .co {
  filter: grayscale(0.7) drop-shadow(0 4px 3px rgb(9 18 38 / 0.45));
}

.wrozba {
  max-width: 430px;
  color: #c9f5d6;
  font-weight: 560;
  text-wrap: balance;
}

.kiepska {
  color: #ffd0a4;
}

h3 .plakietka {
  margin-left: 6px;
  vertical-align: 3px;
}

.odsun {
  --ikona: 15px;
  display: flex;
  gap: 8px;
  max-width: 470px;
  font-size: 15px;
}

.odsun .ikona {
  margin-top: 1px;
}

/* Tablica przy wjeździe, na której od razu się pisze */
.osada {
  display: flex;
  gap: 6px;
  margin: 3px 0 2px;
  pointer-events: auto;
}

.osada .pole {
  flex: 1;
  width: 100%;
  min-width: 0;
  max-width: 270px;
  min-height: 44px;
  padding: 4px 12px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: #2b8056;
  color: #fff;
  box-shadow:
    inset 0 0 0 2px #2b8056,
    inset 0 0 0 3.5px #fff;
  font: 780 23px/1 var(--napis);
}

.kostka {
  --ikona: 20px;
  display: grid;
  flex: none;
  place-items: center;
  width: 46px;
  min-height: 44px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.16);
  color: #fff;
}

ul {
  --ikona: 17px;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 14px;
  color: var(--zolty-j);
  font: 720 19px/1.1 var(--napis);
}

.ziemia {
  color: var(--zolty-j);
}

.materialy {
  --braki: #ffd0a4;
  max-width: 470px;
}

li {
  display: flex;
  align-items: center;
  gap: 6px;
}

.cena {
  --faza: 7px;
  display: grid;
  flex: none;
  justify-items: center;
  min-width: 84px;
  padding: 9px 13px 7px;
  background: var(--karton);
  color: var(--druk);
  box-shadow: 0 3px 0 var(--karton-c);
  font: 800 27px/1 var(--napis);
  white-space: nowrap;
}

.cena.brak {
  background: #f6d2c8;
  box-shadow: 0 3px 0 #b8705f;
}

.cena small {
  margin-top: 3px;
  color: var(--czerwien-c);
  font: 720 17px/1 var(--napis);
}

.odloz {
  --ikona: 18px;
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 46px;
  min-height: 52px;
  padding: 0 6px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: none;
  color: #fff;
}

.anuluj b {
  font: 720 17px/1 var(--napis);
}

.odloz:hover {
  background: rgb(255 255 255 / 0.15);
}

.ciasno .plan {
  flex-wrap: wrap;
  gap: 4px 8px;
  width: 284px;
  padding: 7px 6px 7px 10px;
}

/* Trzeci przycisk nie może spaść pod nazwę */
.ciasno .plan:has(.pytajnik) {
  width: 318px;
}

.ciasno .co {
  margin: -14px 0 0;
}

/* Nazwa stoi obok przycisków, a zdanie ma całą szerokość pod nimi */
.ciasno .tekst {
  display: contents;
}

.ciasno .tekst > * {
  flex: 1 0 100%;
  order: 1;
  max-width: none;
}

.ciasno .tekst > h3 {
  flex: 1 1 80px;
  order: 0;
  min-width: 0;
  font-size: 22px;
}

.ciasno h3 .plakietka {
  margin-left: 0;
}

.ciasno p {
  font-size: 15px;
}

.ciasno .cena {
  order: 2;
  flex: 1 0 100%;
  grid-auto-flow: column;
  justify-content: center;
  gap: 8px;
  min-width: 0;
  min-height: 42px;
  align-items: center;
  font-size: 23px;
}

.ciasno .cena small {
  margin: 0;
}

.ciasno .odloz {
  align-self: flex-start;
  min-height: 46px;
}

.lezy .plan {
  width: 330px;
}

/* Niski ekran: cena ziemi i liczba pól stoją w jednym wierszu */
.lezy .tekst > :is(.ziemia, ul) {
  flex: 0 1 auto;
}
</style>
