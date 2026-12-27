<script setup lang="ts">
import {type Component, computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {act, openPanel, type Panel, ui} from '../state.ts'
import Cel from './Cel.vue'
import Czat from './Czat.vue'
import Dymki from './Dymki.vue'
import Ikona from './Ikona.vue'
import Mapka from './Mapka.vue'
import Narzedzia from './Narzedzia.vue'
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
import PanelZaloz from './panele/Zaloz.vue'
import Plan from './Plan.vue'
import Podpowiedzi from './Podpowiedzi.vue'
import Pulpit from './Pulpit.vue'
import Stan from './Stan.vue'
import {uklad} from './uklad.ts'

/** Wszystko, co leży na obrazie 3D. Myszkę łapią tylko prawdziwe przyciski, reszta przepuszcza ją do gry. */
const PANELE: Record<Panel['kind'], Component> = {
  stacja: PanelStacja,
  sklep: PanelSklep,
  pociag: PanelPociag,
  pociagi: PanelPociagi,
  miasto: PanelMiasto,
  przejazd: PanelPrzejazd,
  budynki: PanelBudynki,
  zaloz: PanelZaloz,
  mapa: PanelMapa,
  postac: PanelWyglad,
  ranking: PanelRanking,
  cele: PanelCele,
  ustawienia: PanelUstawienia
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

const siatka = ref(false)
watch([() => ui.tool, () => ui.panel, () => ui.drive], () => (siatka.value = false))

const pasazer = computed(() => ui.me?.riding != null && !ui.drive && !ui.prompts.some(p => p.icon === 'wysiadz'))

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
onBeforeUnmount(() => removeEventListener('keydown', klawisz))

const odswiez = (): void => location.reload()
</script>

<template>
  <div
    class="interfejs"
    :data-nawigacja="ui.hud || undefined"
    :class="{ciasno: uklad.ciasno, lezy: uklad.lezy, panel: ui.panel, mapa: ui.panel?.kind === 'mapa', jazda: ui.drive}"
  >
    <div class="ja">
      <Stan />
      <Cel />
      <!-- Cel ma na telefonie różną wysokość, więc komunikaty idą zaraz pod nim -->
      <Dymki v-if="uklad.ciasno && !uklad.lezy" />
    </div>

    <div class="okolica" :inert="!!ui.panel && !uklad.ciasno">
      <Mapka />
      <div class="skroty">
        <template v-if="!uklad.ciasno">
          <button type="button" title="Ranking" aria-label="Ranking" @click="openPanel({kind: 'ranking'})"><Ikona znak="ranking" /></button>
          <button type="button" title="Postać" aria-label="Zmień postać" @click="openPanel({kind: 'postac'})">
            <Ikona znak="osoba" />
          </button>
        </template>
        <button type="button" title="Czat" aria-label="Czat" @click="ui.chatOpen = !ui.chatOpen"><Ikona znak="czat" /></button>
        <button type="button" title="Ustawienia" aria-label="Ustawienia" @click="openPanel({kind: 'ustawienia'})">
          <Ikona znak="ustawienia" />
        </button>
      </div>
    </div>

    <Dymki v-if="!uklad.ciasno || uklad.lezy" />
    <Czat />

    <Pulpit v-if="ui.drive" />
    <div v-else class="rece">
      <Podpowiedzi v-if="!siatka" />
      <button v-if="pasazer" type="button" class="guzik" @click="act({t: 'wysiadz'})">
        <Ikona znak="wysiadz" /> Jedziesz jako pasażer. Wysiądź
      </button>
      <Plan v-if="ui.tool" />
      <template v-if="uklad.ciasno">
        <Narzedzia v-if="siatka" data-nawigacja @wybrano="siatka = false" />
        <button
          v-if="!ui.tool"
          type="button"
          class="buduj tablica"
          :class="{wola: !siatka && (ui.me?.goal ?? 9) < 2}"
          :aria-expanded="siatka"
          @click="siatka = !siatka"
        >
          <Ikona :znak="siatka ? 'zamknij' : 'narzedzia'" /> {{ siatka ? 'Schowaj' : 'Buduj' }}
        </button>
      </template>
      <Narzedzia v-else />
    </div>

    <component :is="PANELE[ui.panel.kind]" v-if="ui.panel" :key="kluczPanelu" v-bind="doPanelu" />

    <div v-if="ui.phase === 'rozlaczono'" class="przerwa" role="alertdialog" aria-label="Utracono połączenie" data-nawigacja>
      <div class="plakat">
        <h2>Utracono połączenie</h2>
        <p>Łączymy ponownie. Wszystko, co stoi, jest zapisane.</p>
        <button type="button" class="guzik" data-start @click="odswiez">Odśwież stronę</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.interfejs {
  position: absolute;
  z-index: 2;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  --wolne: 100vw;
}

/* Panel zabiera prawą stronę, więc wszystko na dole przesuwa się na środek tego, co zostało */
.interfejs.panel:not(.ciasno) {
  --wolne: calc(100vw - 432px);
}

.interfejs :deep(:is(button, input, select, a)) {
  pointer-events: auto;
}

.interfejs :deep([inert] *) {
  pointer-events: none;
}

.ja {
  position: absolute;
  top: var(--gora);
  left: var(--lewo);
  width: 356px;
}

.okolica {
  position: absolute;
  top: var(--gora);
  right: var(--prawo);
  display: grid;
  justify-items: end;
  gap: 6px;
}

.skroty {
  display: flex;
  gap: 4px;
}

.skroty button {
  --ikona: 23px;
  display: grid;
  place-items: center;
  width: 43px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: var(--granat);
  color: #fff;
  box-shadow: 0 2px 0 rgb(12 26 51 / 0.35);
}

.skroty button:hover {
  background: var(--granat-j);
}

.dymki {
  position: absolute;
  top: var(--gora);
  left: 50%;
  width: max-content;
  max-width: min(480px, var(--wolne) - 2 * 384px);
  min-width: 200px;
  translate: -50%;
}

.czat {
  position: absolute;
  bottom: calc(var(--dol) + 96px);
  left: var(--lewo);
}

.rece {
  position: absolute;
  bottom: var(--dol);
  left: calc(var(--wolne) / 2);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  width: max-content;
  max-width: calc(var(--wolne) - 24px);
  justify-items: center;
  gap: 14px;
  translate: -50%;
}

.pulpit {
  position: absolute;
  bottom: var(--dol);
  left: calc(var(--wolne) / 2);
  width: min(980px, var(--wolne) - 24px);
  translate: -50%;
}

.buduj {
  --ikona: 26px;
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 60px;
  padding: 8px 20px;
  border: 0;
  font: 750 24px/1 var(--napis);
}

/* Pierwsze dwa cele każą budować, a narzędzia są na telefonie schowane pod tym przyciskiem */
.buduj.wola {
  animation: wola 1.6s ease-in-out infinite;
}

@keyframes wola {
  50% {
    background: var(--zolty);
    color: var(--druk);
    scale: 1.05;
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
  padding: 24px 28px;
  border-top: 10px solid var(--druk);
}

.przerwa h2 {
  font-size: 44px;
}

.przerwa p {
  font-size: 18px;
}

.dymki {
  left: calc(var(--wolne) / 2);
}

.jazda .czat {
  bottom: calc(var(--dol) + 128px);
}

.interfejs.panel:not(.ciasno) .rece {
  z-index: 1;
}

/* Mapkę i skróty zasłania panel, a duża mapa także pasek narzędzi */
.interfejs.panel:not(.ciasno) .okolica,
.interfejs.mapa:not(.ciasno) :is(.rece, .pulpit) {
  visibility: hidden;
}

@media (max-width: 1240px) {
  .interfejs.panel:not(.ciasno) .rece {
    visibility: hidden;
  }
}

/* --- Telefon --- */

.ciasno .ja {
  width: calc(100% - var(--lewo) - var(--prawo) - 112px);
  max-width: 340px;
}

.ciasno .ja .dymki {
  position: static;
  width: calc(100vw - var(--lewo) - var(--prawo));
  max-width: none;
  margin-top: 8px;
  translate: none;
}

.ciasno .czat {
  right: var(--prawo);
  bottom: auto;
  top: calc(var(--gora) + 364px);
  width: auto;
}

.ciasno .czat.otwarty {
  z-index: 6;
  top: auto;
  right: 0;
  bottom: 0;
  left: 0;
  padding-bottom: calc(env(safe-area-inset-bottom) + 10px);
}

.ciasno .rece {
  right: var(--prawo);
  left: auto;
  justify-items: end;
  gap: 10px;
  translate: none;
}

.ciasno .pulpit {
  left: var(--lewo);
  width: auto;
  translate: none;
}

.ciasno.panel .rece,
.ciasno.panel .pulpit,
.ciasno.panel .czat {
  visibility: hidden;
}

.lezy .ja {
  width: 300px;
}

.lezy.panel .okolica {
  visibility: hidden;
}

.lezy .skroty {
  flex-direction: column;
}

.lezy .okolica {
  grid-auto-flow: column;
  direction: rtl;
}

.lezy .dymki {
  top: var(--gora);
  left: calc(var(--lewo) + 312px);
  width: calc(100vw - var(--lewo) - var(--prawo) - 312px - 160px);
  max-width: none;
  translate: none;
}

/* Górę zajmuje wtedy pasek z pasażerami */
.lezy.jazda .dymki {
  top: calc(var(--gora) + 68px);
}

.lezy .czat {
  top: calc(var(--gora) + 130px);
  right: auto;
  width: 300px;
}
</style>
