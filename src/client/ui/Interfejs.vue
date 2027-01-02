<script setup lang="ts">
import {type Component, computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch} from 'vue'
import {GOALS} from '../../shared/goals.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {otworzPanelZAdresu} from '../panelZAdresu.ts'
import {aktualizuje, openPanel, type Panel, ster, ui, wheel, wOknie} from '../state.ts'
import {pilnujWiki} from '../wiki/okno.ts'
import {world} from '../world.ts'
import BanerCzeka from './BanerCzeka.vue'
import Bryla from './Bryla.vue'
import Cel from './Cel.vue'
import Celownik from './Celownik.vue'
import Czat from './Czat.vue'
import Dopalacze from './Dopalacze.vue'
import Dymki from './Dymki.vue'
import Gdzie from './Gdzie.vue'
import Ikona from './Ikona.vue'
import Zacheta from './konto/Zacheta.vue'
import Klapa from './Klapa.vue'
import Kompas from './Kompas.vue'
import Mapka from './Mapka.vue'
import Nagrody from './Nagrody.vue'
import Narzedzia from './Narzedzia.vue'
import Online from './Online.vue'
import PanelBudynki from './panele/Budynki.vue'
import PanelCele from './panele/Cele.vue'
import PanelMapa from './panele/Mapa.vue'
import PanelMiasto from './panele/Miasto.vue'
import PanelPociag from './panele/Pociag.vue'
import PanelPociagi from './panele/Pociagi.vue'
import PanelPrzejazd from './panele/Przejazd.vue'
import PanelRanking from './panele/Ranking.vue'
import PanelSklep from './panele/Sklep.vue'
import PanelStacja from './panele/Stacja.vue'
import PanelUstawienia from './panele/Ustawienia.vue'
import PanelWyglad from './panele/Wyglad.vue'
import {PANELE_NOWE} from './panele/nowe.ts'
import {PANELE_ZABAW} from './panele/zabawy.ts'
import Pasazer from './Pasazer.vue'
import Plan from './Plan.vue'
import Ladowanie from './Ladowanie.vue'
import PoWypadku from './PoWypadku.vue'
import Podpowiedzi from './Podpowiedzi.vue'
import Podroz from './Podroz.vue'
import Prowadzi from './Prowadzi.vue'
import Proba from './Proba.vue'
import Poscig from './Poscig.vue'
import Pulpit from './Pulpit.vue'
import PulpitAuta from './PulpitAuta.vue'
import Rozmowa from './Rozmowa.vue'
import PulpitStatku from './PulpitStatku.vue'
import Skroty from './Skroty.vue'
import Stan from './Stan.vue'
import SzybaAuta from './SzybaAuta.vue'
import {samouczek} from '../samouczek.ts'
import {jak, pilnujJak, tematNarzedzia, tematObok} from './jak.ts'
import JakKarta from './JakKarta.vue'
import {polka, wybrane} from './narzedzia.ts'
import NowoscObok from './NowoscObok.vue'
import {doszlo, nowyPrzycisk, sledz} from './nowosci.ts'
import KursTaxi from './KursTaxi.vue'
import {wTaxi} from '../taxi.ts'
import NowosciTu from './NowosciTu.vue'
import Premiera from './Premiera.vue'
import {skroty} from './skroty.ts'
import {uklad} from './uklad.ts'
import Utkniecie from './Utkniecie.vue'
import Wsiadanie from './Wsiadanie.vue'
import Wiki from './Wiki.vue'
import Wskaznik from './Wskaznik.vue'
import Wypadek from './Wypadek.vue'
import {mierzZaslony, zapomnijZaslony} from './zaslony.ts'
import Zabawa from './Zabawa.vue'
import Zadania from './Zadania.vue'
import Zasoby from './Zasoby.vue'
import Zegar from './Zegar.vue'
import Zywiol from './Zywiol.vue'

/** Wszystko, co leży na obrazie 3D. Myszkę łapią tylko prawdziwe przyciski, reszta przepuszcza ją do gry. */
const PANELE: Record<Panel['kind'], Component> = {
  stacja: PanelStacja,
  sklep: PanelSklep,
  pociag: PanelPociag,
  pociagi: PanelPociagi,
  miasto: PanelMiasto,
  przejazd: PanelPrzejazd,
  budynki: PanelBudynki,
  mapa: PanelMapa,
  postac: PanelWyglad,
  ranking: PanelRanking,
  cele: PanelCele,
  ustawienia: PanelUstawienia,
  ...PANELE_ZABAW,
  ...PANELE_NOWE
}

/** Inna stacja to nowy panel, a nie ten sam z podmienioną treścią: przewinięcie i wpisane nazwy zaczynają od zera */
const kluczPanelu = computed(() => {
  const p = ui.panel
  if (!p) return ''
  return [p.kind, 'id' in p && p.id, 'station' in p && p.station, 'x' in p && `${p.x},${p.y}`].join()
})

const doPanelu = computed(() => {
  const {kind: _, ...reszta} = ui.panel ?? {kind: null}
  return reszta
})

sledz(polka, 'polka')
sledz(skroty, 'ikony')

// Przed wszystkim, co niżej słucha klawiszy: gdy wiki jest otwarta, gra nie dostaje żadnego
pilnujWiki()

pilnujJak()
const temat = computed(tematNarzedzia)
const obokTemat = computed(tematObok)

const siatka = ref(false)
watch([() => ui.tool, () => ui.panel, () => ui.drive], () => (siatka.value = false))

/** Na telefonie półka jest schowana, więc nowe narzędzie przedstawia przycisk, który ją otwiera */
const nowaNaPolce = computed(() => polka().findLast(n => doszlo.polka.includes(n.id)))
const zmianaNaPolce = computed(() => polka().some(n => nowyPrzycisk(n.id, n.panel?.kind)))

/** Obok panelu i na wąskim telefonie nie ma środka: komunikaty idą pod kartę celu, bo ona ma różną wysokość */
const wKolumnie = computed(() => wOknie() || (uklad.ciasno && !uklad.lezy))

/** Tablica pasażera ma własny przycisk wyjścia */
const ZEJSCIA = ['wysiadz', 'statekwysiadz', 'statekskok']
/** Kto jedzie, a nie prowadzi, ma przed sobą tablicę z trasą. Na promie jest nim każdy oprócz tego, kto trzyma ster. */
const pasazer = computed(() => {
  const me = ui.me
  if (!me || ui.drive) return false
  return me.riding !== null || (ster.statek !== null && !ster.statek.helm && !!world.statki.get(ster.statek.id)?.info.kurs?.driver)
})

/** Panele, czat i narzędzie zamyka input/controls.ts. Tu zostaje tylko to, o czym ono nie wie. */
function klawisz(e: KeyboardEvent): void {
  if (e.key !== 'Escape') return
  siatka.value = false
  const el = document.activeElement
  // W polu tekstowym Esc najpierw oddaje klawiaturę grze, a dopiero drugi zamyka panel
  // Suwak głośności to też pole, ale nic się w nim nie pisze, więc nie zatrzymuje Esc
  if (!(el instanceof HTMLInputElement)) return
  if (el.type === 'range') openPanel(null)
  else el.blur()
}
onMounted(() => addEventListener('keydown', klawisz))
onMounted(() => otworzPanelZAdresu(PANELE))
onBeforeUnmount(() => removeEventListener('keydown', klawisz))

// Napisy świata omijają to, co stoi na ekranie
const korzen = useTemplateRef('korzen')
let miernik = 0
onMounted(() => (miernik = window.setInterval(() => korzen.value && mierzZaslony(korzen.value), 150)))
onBeforeUnmount(() => {
  clearInterval(miernik)
  zapomnijZaslony()
})

const odswiez = (): void => location.reload()
</script>

<template>
  <div
    ref="korzen"
    class="interfejs"
    :data-nawigacja="ui.hud || undefined"
    :class="{
      ciasno: uklad.ciasno,
      lezy: uklad.lezy,
      panel: ui.panel,
      mapa: ui.panel?.kind === 'mapa',
      czyta: ui.wiki,
      jazda: ui.drive || wheel.auto || (ster.statek && !ui.tool),
      sciga: ui.me?.wanted || wheel.verdict,
      oczy: ui.eyes && !ui.tool,
      wybiera: siatka,
      schowany: aktualizuje()
    }"
  >
    <SzybaAuta v-if="wheel.auto" />
    <Celownik v-if="ui.eyes && !ui.tool && !wOknie()" />

    <div class="ja">
      <Stan />
      <Zasoby />
      <Dopalacze />
      <Cel />
      <PoWypadku />
      <BanerCzeka />
      <KursTaxi />
      <!-- W taksówce drogę zna kierowca, a dwa paski o tym samym tylko by się kłóciły -->
      <Podroz v-if="!wTaxi" />
      <Prowadzi v-if="!wTaxi" />
      <Zywiol />
      <Zadania />
      <NowoscObok />
      <JakKarta v-if="obokTemat && jak.otwarte === obokTemat.id" class="obok-jak" :o="obokTemat" @zamknij="jak.otwarte = null" />
      <Zacheta />
      <Dymki v-if="wKolumnie" />
    </div>

    <div class="okolica" :inert="wOknie() && !uklad.ciasno">
      <div class="wieza">
        <Mapka />
        <Online />
        <Gdzie />
        <Zegar klikalny @otworz="openPanel({kind: 'kalendarz'})" />
      </div>
      <!-- Przyciski nowych paneli dopisuje się w skroty.ts -->
      <Skroty />
      <Kompas />
    </div>

    <Dymki v-if="!wKolumnie" />
    <Czat />
    <Nagrody />
    <Zabawa />
    <Wypadek />
    <Rozmowa />

    <Poscig />
    <Proba />
    <Klapa />
    <Pulpit v-if="ui.drive" />
    <PulpitAuta v-else-if="wheel.auto" />
    <!-- Kto stawia coś na morzu, potrzebuje ceny i przycisku bardziej niż róży wiatrów -->
    <PulpitStatku v-else-if="ster.statek && !pasazer && !ui.tool" />
    <div v-else class="rece">
      <Wsiadanie />
      <Utkniecie />
      <Ladowanie v-if="wheel.prad && !siatka && !ui.tool" />
      <Podpowiedzi v-if="!siatka" :nigdy="pasazer ? ZEJSCIA : []" />
      <Pasazer v-if="pasazer" />
      <JakKarta v-if="temat && jak.otwarte === temat.id" class="jak" :o="temat" @zamknij="jak.otwarte = null" />
      <NowosciTu v-if="ui.tool" :key="wybrane() ?? ''" :miejsca="[`przycisk:${wybrane()}`]" luzem />
      <Plan v-if="ui.tool" />
      <template v-if="uklad.ciasno">
        <Narzedzia v-if="siatka" data-nawigacja @wybrano="siatka = false" />
        <button
          v-if="!ui.tool"
          type="button"
          class="buduj sciete"
          data-krok="buduj"
          :class="{wola: !siatka && GOALS[ui.me?.goal ?? -1]?.spot === 'dzialka'}"
          :aria-expanded="siatka"
          @click="siatka = !siatka"
        >
          <Ikona v-if="siatka" znak="zamknij" /><Bryla v-else znak="burz" :wys="46" />
          {{ siatka ? tr('Schowaj', undefined, 'narzędzia') : tr('Buduj') }}
          <em v-if="!siatka && (nowaNaPolce || zmianaNaPolce)" class="nowosc znaczek">{{
            nowaNaPolce ? tr('Nowe: {co}', {co: nowaNaPolce.nazwa}) : tr('Nowe')
          }}</em>
        </button>
      </template>
      <Narzedzia v-else />
    </div>

    <component :is="PANELE[ui.panel.kind]" v-if="ui.panel" :key="kluczPanelu" v-bind="doPanelu" />
    <Wskaznik :widac="samouczek.widac" />
    <Premiera />
    <Wiki />

    <div v-if="ui.phase === 'rozlaczono'" class="przerwa" role="alertdialog" :aria-label="tr('Utracono połączenie')" data-nawigacja>
      <div class="plakat">
        <h2>{{ tr('Utracono połączenie') }}</h2>
        <p>{{ tr('Łączymy ponownie. Wszystko, co stoi, jest zapisane.') }}</p>
        <button type="button" class="guzik" data-start @click="odswiez">{{ tr('Odśwież stronę') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.interfejs {
  position: absolute;
  z-index: 2;
  inset: 0 var(--reklama, 0px) 0 0;
  overflow: hidden;
  pointer-events: none;
  --wolne: calc(100vw - var(--reklama, 0px));
}

/* Plansza z aktualizacją stoi na samym świecie, a przyciski i tak by nie działały */
.interfejs.schowany {
  opacity: 0;
  transition: opacity 0.4s;
}

/* Panel zabiera prawą stronę, więc wszystko na dole przesuwa się na środek tego, co zostało */
.interfejs.panel:not(.ciasno) {
  --wolne: calc(100vw - var(--reklama, 0px) - 440px);
}

/* Lista pojazdów: ta sama szerokość co w Pociagi.vue */
.interfejs.panel:not(.ciasno, .czyta):has(.arkusz.flota) {
  --wolne: calc(100vw - var(--reklama, 0px) - min(568px, 100vw - var(--reklama, 0px) - 400px) - 8px);
}

.interfejs.panel:not(.ciasno, .czyta):has(.arkusz.szeroki) {
  --wolne: calc(100vw - var(--reklama, 0px) - min(860px, 100vw - var(--reklama, 0px) - 400px) - 8px);
}

/* Panel pod wiki czeka na swoją kolej. Cień wystawałby spod jej ściętych rogów. */
.interfejs.czyta :deep(:is(.arkusz, .telefon)) {
  visibility: hidden;
}

.interfejs.czyta:not(.ciasno) {
  --wolne: calc(100vw - var(--reklama, 0px) - min(980px, 100vw - var(--reklama, 0px) - 400px) - 8px);
}

.interfejs :deep(:is(button, input, select, a)) {
  pointer-events: auto;
}

.interfejs :deep([inert] *) {
  pointer-events: none;
}

.ja {
  position: absolute;
  z-index: 1;
  top: var(--gora);
  left: var(--lewo);
  width: 316px;
}

.okolica {
  position: absolute;
  z-index: 1;
  top: var(--gora);
  right: var(--prawo);
  display: grid;
  gap: 9px;
  width: 172px;
}

.wieza {
  display: grid;
  gap: 12px;
}

/* Tabliczka wisi na dolnej krawędzi mapki */
.wieza .online {
  position: relative;
  justify-self: center;
  margin: -28px 0 -4px;
}

.oczy .wieza .online {
  margin: 0;
}

/* Kompas stoi obok mapki, a na telefonie na końcu kolumny */
.okolica > :deep(.kompas) {
  position: absolute;
  top: -4px;
  right: calc(100% + 10px);
}

.dymki {
  position: absolute;
  top: var(--gora);
  left: calc(var(--wolne) / 2);
  width: max-content;
  max-width: min(480px, var(--wolne) - 2 * 344px);
  min-width: 200px;
  translate: -50%;
}

.obok-jak {
  margin-top: 8px;
}

/* Lewa kolumna telefonu jest wąska, a zdanie ważniejsze od obrazka */
.ciasno .ja .obok-jak {
  grid-template-columns: 88px minmax(0, 1fr);
}

.rece .jak {
  width: 340px;
  max-width: 100%;
}

.ja .dymki {
  position: relative;
  top: 0;
  left: 0;
  width: 100%;
  max-width: none;
  margin-top: 8px;
  justify-items: start;
  translate: none;
}

/* W tym miejscu wisi pasek pościgu */
.sciga > .dymki {
  margin-top: 100px;
}

.czat {
  position: absolute;
  bottom: calc(var(--dol) + 104px);
  left: var(--lewo);
}

.rece {
  position: absolute;
  bottom: calc(var(--dol) + 2px);
  left: calc(var(--wolne) / 2);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  width: max-content;
  max-width: calc(var(--wolne) - 24px);
  justify-items: center;
  gap: 12px;
  translate: -50%;
}

/* Bez kontenera półka nie wie, ile miejsca zostawił jej panel */
.interfejs:is(.panel, .czyta):not(.ciasno) .rece {
  z-index: 1;
  container: rece / inline-size;
  width: calc(var(--wolne) - 24px);
}

.pulpit {
  position: absolute;
  bottom: calc(var(--dol) + 4px);
  left: calc(var(--wolne) / 2);
  translate: -50%;
}

.buduj {
  position: relative;
  --faza: 13px;
  --ikona: 26px;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 60px;
  padding: 7px 20px 7px 12px;
  border: 0;
  background:
    var(--scianki) center / 100% 100%,
    var(--granat);
  color: #fff;
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.25),
    0 5px 0 var(--granat-c),
    var(--cien);
  font: 780 24px/1 var(--napis);
}

.buduj:active {
  translate: 0 3px;
}

.buduj .nowosc {
  position: absolute;
  right: calc(100% + 8px);
  font-size: 18px;
  font-style: normal;
}

.buduj .bryla {
  margin: -10px 0 -4px;
}

/* Pierwsze dwa cele każą budować, a narzędzia są na telefonie schowane pod tym przyciskiem */
.buduj.wola {
  animation: wola 1.6s ease-in-out infinite;
}

@keyframes wola {
  50% {
    filter: brightness(1.35);
    scale: 1.07;
  }
}

.przerwa {
  position: absolute;
  z-index: 20;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgb(12 26 51 / 0.55);
  pointer-events: auto;
}

.przerwa .plakat {
  display: grid;
  justify-items: start;
  gap: 12px;
  max-width: 460px;
  padding: 26px 32px 30px;
}

.przerwa h2 {
  font-size: 44px;
}

.przerwa p {
  font-size: 18px;
}

.jazda .czat {
  bottom: calc(var(--dol) + 150px);
}

/* Karta planu bywa szeroka i na 1280 px dosięga czatu */
.interfejs:not(.ciasno):has(.rece .plan) .czat {
  bottom: calc(var(--dol) + 190px);
}

/* Długie podpowiedzi zasłaniały „Wyślij”, a przy pisaniu i tak nie działa ich klawisz */
.interfejs:not(.ciasno):has(.czat.otwarty) .rece :deep(.podpowiedzi) {
  visibility: hidden;
}

/* Mapkę i skróty zasłania panel, a duża mapa także pasek narzędzi */
.interfejs:is(.panel, .czyta):not(.ciasno) .okolica,
.interfejs.mapa:not(.ciasno) :is(.rece, .pulpit) {
  visibility: hidden;
}

@media (max-width: 1140px) {
  .interfejs.panel:not(.ciasno) .rece {
    visibility: hidden;
  }
}

/* Obok szerokiego panelu podpowiedzi i półka mieszczą się dopiero na dużym monitorze */
@media (max-width: 1900px) {
  .interfejs:not(.ciasno):is(.czyta, :has(.arkusz.szeroki)) :is(.rece, .pulpit) {
    visibility: hidden;
  }
}

/* --- Widok ze świata: zostaje to, bez czego nie da się grać, a reszta odsuwa się za krawędź --- */

.ja :deep(.cel),
.okolica,
.rece :deep(.narzedzia) {
  transition:
    opacity 0.3s,
    translate 0.4s cubic-bezier(0.3, 0, 0.2, 1),
    visibility 0.3s;
}

/* Kto dopiero się uczy, nie może stracić zdania o tym, co dalej, tylko dlatego, że zmienił widok */
.oczy .ja :deep(.cel:not(.zaliczony, .uczy)) {
  visibility: hidden;
  opacity: 0;
  translate: -40px 0;
}

.oczy .wieza :deep(.mapka) {
  display: none;
}

/* Mysz trzyma wtedy kamera, więc przycisków i tak nie ma czym kliknąć. Klawisz V wraca do góry. */
.oczy:not(.ciasno) .okolica :deep(.skroty) {
  visibility: hidden;
}

.oczy:not(.ciasno) .rece :deep(.narzedzia) {
  visibility: hidden;
  position: absolute;
  bottom: 0;
  opacity: 0;
  translate: 0 60px;
}

.oczy .buduj {
  display: none;
}

/* --- Telefon --- */

.ciasno .ja {
  width: calc(100% - var(--lewo) - var(--prawo) - 104px);
}

.ciasno .okolica {
  width: 96px;
  justify-items: end;
}

.ciasno .okolica > :deep(.kompas) {
  position: static;
}

/* Mapka zbiera na swojej ramce to, co na komputerze stoi pod nią: w rogu osoby w grze, na dole współrzędne */
.ciasno .wieza {
  position: relative;
  width: 100%;
  gap: 8px;
}

.ciasno .wieza .online {
  position: absolute;
  z-index: 1;
  top: -4px;
  left: -8px;
  gap: 4px;
  margin: 0;
  padding: 3px 7px 4px 6px;
  font-size: 16px;
}

.ciasno .wieza > :deep(.gdzie) {
  margin: -22px 0 -1px;
}

.ciasno.oczy .wieza .online {
  position: static;
  justify-self: end;
}

.ciasno.oczy .wieza > :deep(.gdzie) {
  justify-self: end;
  margin: 0;
}

/* Otwarty panel zabiera pół ekranu, więc cel oddaje swoją podpowiedź komunikatom, a one leżą nad panelem */
.ciasno.panel .ja {
  z-index: auto;
}

.ciasno.panel .ja .dymki {
  z-index: 6;
}

.ciasno.panel .ja :deep(.rozwijane) {
  grid-template-rows: 0fr;
}

.ciasno.panel .okolica > :deep(.kompas) {
  visibility: hidden;
}

.ciasno .ja {
  anchor-name: --ja;
}

/* Rozmowa zaczyna się tam, gdzie kończą się cel i komunikaty, i trzyma się tej samej kolumny */
.ciasno .czat {
  right: calc(var(--prawo) + 104px);
  bottom: auto;
  top: calc(var(--gora) + 226px);
  width: auto;
}

@supports (anchor-name: --ja) {
  .ciasno .czat:not(.otwarty) {
    position-anchor: --ja;
    top: calc(anchor(bottom) + 8px);
  }
}

.ciasno .czat.otwarty {
  z-index: 6;
  top: auto;
  right: 0;
  bottom: 0;
  left: 0;
  padding-bottom: calc(env(safe-area-inset-bottom) + 12px);
}

.ciasno .rece {
  right: var(--prawo);
  left: auto;
  justify-items: end;
  gap: 11px;
  translate: none;
}

.ciasno .pulpit {
  left: var(--lewo);
  width: auto;
  translate: none;
}

.ciasno.panel .rece,
.ciasno:has(.premiera) .rece,
.ciasno.panel .pulpit,
.ciasno.panel .czat,
.ciasno:has(.czat.otwarty) .rece {
  visibility: hidden;
}

.lezy .ja {
  width: 300px;
}

.lezy.panel .okolica,
.lezy.wybiera .okolica {
  visibility: hidden;
}

/* W poziomie karta planu z przyciskiem sięga pod samą mapkę, a pogoda poczeka do końca budowy */
.lezy:has(.rece .plan) .wieza :deep(.zegar) {
  display: none;
}

.lezy .rece:has(.plan) {
  gap: 7px;
}

.lezy .rece:has(.plan) :deep(.podpowiedzi .glowna) {
  min-height: 48px;
}

.lezy .okolica {
  display: flex;
  flex-direction: row-reverse;
  align-items: start;
  gap: 6px;
  width: auto;
}

.lezy .wieza {
  gap: 5px;
  width: 92px;
}

.lezy:not(.oczy) .wieza > :deep(.gdzie) {
  margin-top: -30px;
}

.lezy > .dymki {
  top: var(--gora);
  left: calc(var(--lewo) + 312px);
  width: calc(100vw - var(--lewo) - var(--prawo) - 312px - 160px);
  max-width: none;
  translate: none;
}

.lezy:has(.kompas) > .dymki {
  width: calc(100vw - var(--lewo) - var(--prawo) - 312px - 260px);
}

.lezy .czat {
  right: auto;
  width: 300px;
}
</style>
