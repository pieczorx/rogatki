<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch, watchEffect} from 'vue'
import {GOALS} from '../../shared/goals.ts'
import {locale, tr} from '../../shared/i18n/tlumacz.ts'
import {openPanel, ui} from '../state.ts'
import Bryla from './Bryla.vue'
import {brylaCelu} from './cele.ts'
import {doCelu, leftToPay} from '../doCelu.ts'
import {sprawy} from '../misje.ts'
import {doGlownego} from '../prowadzenie.ts'
import {NAUKA, samouczek, ustalKrok} from '../samouczek.ts'
import {trop} from '../trop.ts'
import {world} from '../world.ts'
import Ikona from './Ikona.vue'
import {sypnijZ} from './konfetti.ts'
import {kat, liczba, stad, zl} from './slowa.ts'
import Stempel from './Stempel.vue'
import Tor from './Tor.vue'
import {uklad} from './uklad.ts'

/**
 * Główny cel: jedno stałe miejsce na ekranie, a w nim to, co kliknąć teraz. Na początku gry krok stoi tu cały czas,
 * a później pokazuje się na chwilę przy nowym celu i pod kursorem.
 */
const pokazany = ref(ui.me?.goal ?? 0)
const stempel = ref(false)
const kiedy = ref('')
const swiezy = ref(true)
const karta = useTemplateRef('karta')
let budzik = 0
let zwin = 0

const zwinPozniej = (): void => {
  swiezy.value = true
  clearTimeout(zwin)
  zwin = window.setTimeout(() => (swiezy.value = false), 14_000)
}
zwinPozniej()

watch(
  () => ui.me?.goal,
  (teraz, przedtem) => {
    if (teraz === undefined) return
    clearTimeout(budzik)
    if (przedtem === undefined || teraz <= przedtem) {
      stempel.value = false
      pokazany.value = teraz
      return
    }
    // Zrobiony cel zostaje na oczach, dopóki nie wyschnie na nim tusz
    pokazany.value = teraz - 1
    kiedy.value = new Date().toLocaleDateString(locale(), {day: 'numeric', month: 'short'})
    stempel.value = true
    // Skrawki lecą w chwili, gdy pieczątka uderza w kartkę
    setTimeout(() => sypnijZ(karta.value, {ile: 54, sila: 760, rozrzut: 1.5}), 190)
    budzik = window.setTimeout(() => {
      stempel.value = false
      pokazany.value = teraz
      zwinPozniej()
    }, 3000)
  }
)
onBeforeUnmount(() => {
  clearTimeout(budzik)
  clearTimeout(zwin)
})

const cel = computed(() => GOALS[pokazany.value])
const ile = computed(() => {
  const c = cel.value
  return c ? (stempel.value ? c.count : Math.min(c.count, Math.floor(ui.me?.stats[c.stat] ?? 0))) : 0
})
/** Kto na telefonie trzyma narzędzie, musi widzieć miejsce, w które celuje */
const zaslania = computed(() => uklad.ciasno && ui.tool !== null)

/** Pierwsze cele uczą gry, więc ich krok nie znika nigdzie, także w kabinie i na telefonie */
const uczy = computed(() => pokazany.value <= NAUKA && samouczek.krok !== null)
const jak = computed(() => !stempel.value && !zaslania.value && (uczy.value || (swiezy.value && !ui.drive)))
watchEffect(() => (samouczek.widac = !stempel.value && (uczy.value || jak.value)))

let zegar = 0
onMounted(() => {
  ustalKrok()
  zegar = window.setInterval(ustalKrok, 250)
})
onBeforeUnmount(() => {
  clearInterval(zegar)
  samouczek.widac = false
})

/** Strzałka, którą zabrała sprawa poboczna, wraca jednym kliknięciem; bez tego kartka otwiera listę celów */
const gdzieIndziej = computed(() => sprawy.cel !== null && sprawy.cel !== 'wyscig' && (doCelu.at !== null || trop.nawigacja !== null))
const klik = (): void => (gdzieIndziej.value ? doGlownego() : openPanel({kind: 'cele'}))

/** Dokąd iść i jak daleko: ta sama strzałka, która leży w świecie przy nogach */
const dokad = computed(() => {
  const {at, far} = doCelu
  if (stempel.value || !at || far < 3 || !ui.me || gdzieIndziej.value) return null
  const {x, y} = ui.me
  // Strzałka na kartce patrzy tak jak kamera, a nie zawsze na północ
  return {far, kat: kat(at.x - x, at.y - y) + (ui.heading * 180) / Math.PI}
})

/** Plan pierwszej linii: dwa miejsca, tor i dopłata, z ceną, zanim gracz cokolwiek wyda */
const linia = ref<{miejsca: {nazwa: string; cena: number; stoi: boolean}[]; tor: number; doplata: number} | null>(null)
function policz(): void {
  const t = ui.me?.trasa
  const {spot, id} = GOALS[pokazany.value] ?? {}
  // Przy pierwszych szynach cena całej linii tylko by przestraszyła
  linia.value =
    t && !stempel.value && id !== 'pierwszy-tor' && (spot === 'przystanek' || spot === 'tor')
      ? {
          miejsca: [t.a, t.b].map(m => ({nazwa: m.town, cena: m.cost, stoi: m.stop !== undefined})),
          tor: spot === 'tor' ? leftToPay(t) : t.track,
          doplata: id === 'drugi' ? t.grant : 0
        }
      : null
}
watch([() => ui.me?.trasa, pokazany, stempel], policz, {immediate: true})
onBeforeUnmount(world.on('tiles', policz))
</script>

<template>
  <button ref="karta" type="button" class="cel szklo" :class="{zaliczony: stempel, jak, uczy}" @click="klik">
    <Transition name="zmiana" mode="out-in">
      <span v-if="cel" :key="pokazany" class="druk">
        <Bryla class="figurka" :znak="brylaCelu(cel.stat)" :wys="uklad.ciasno ? 46 : 58" />
        <span class="tekst">
          <small class="glowny">{{ tr('Główny cel') }}</small>
          <strong>{{ tr(cel.text) }}</strong>
          <span class="postep">
            <Tor :ile="ile" :z="cel.count" :opis="tr(cel.text)" />
            <span class="ile liczba"><b>{{ liczba(ile) }}</b>/{{ liczba(cel.count) }}</span>
          </span>
          <span v-if="dokad" class="dokad liczba">
            <Ikona znak="strzalka" :style="{rotate: `${dokad.kat}deg`}" /> {{ stad(dokad.far) }}
          </span>
        </span>
        <span v-if="linia && !zaslania" class="linia liczba">
          <template v-for="(m, i) in linia.miejsca" :key="i">
            <span v-if="i" class="szyna" :class="{gotowa: !linia.tor}">{{ linia.tor ? zl(linia.tor) : '' }}</span>
            <span class="miejsce" :class="{stoi: m.stoi}">
              <i>{{ i + 1 }}</i> <span>{{ m.nazwa }}</span> <small v-if="!m.stoi">{{ zl(m.cena) }}</small>
            </span>
          </template>
          <small v-if="linia.doplata" class="doplata">{{ tr('Do toru gmina dołoży {cena:zl}', {cena: linia.doplata}) }}</small>
        </span>
        <span class="rozwijane">
          <span class="stopka">
            <span class="krok" role="status">{{ samouczek.krok && !stempel ? samouczek.krok.tekst : tr(cel.hint) }}</span>
            <span class="nagroda liczba sciete">+{{ zl(cel.reward) }}</span>
          </span>
        </span>
      </span>
      <span v-else key="koniec" class="druk koniec">
        <Bryla class="figurka" znak="ranking" :wys="uklad.ciasno ? 46 : 58" />
        <span class="tekst"><strong>{{ tr('Wszystkie cele zaliczone') }}</strong> {{ tr('Dalej jedziesz po swojemu.') }}</span>
      </span>
    </Transition>
    <Stempel v-if="stempel" class="stempel" :napis="tr('Zaliczone')" :data="kiedy" />
  </button>
</template>

<style scoped>
.cel {
  --faza: 14px;
  position: relative;
  display: block;
  width: 316px;
  margin-top: 8px;
  padding: 8px 14px 8px 8px;
  border: 0;
  text-align: left;
  transition:
    background 0.3s,
    translate 0.35s var(--sprezyna);
}

.cel:hover {
  background: var(--szklo-j);
}

.cel:active {
  translate: 0 2px;
}

.druk {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  column-gap: 10px;
}

.tekst {
  display: grid;
  gap: 4px;
  font-size: 15px;
  line-height: 1.25;
}

strong {
  font: 760 22px/1 var(--napis);
  text-wrap: balance;
}

.glowny {
  margin-bottom: -2px;
  color: var(--zolty-j);
  font: 700 16px/1 var(--napis);
}

.zaliczony .glowny {
  color: inherit;
}

/* Krok nauki to najważniejsze zdanie na ekranie, więc jest większy od opisu celu */
.uczy .krok {
  font-size: 17px;
  font-weight: 620;
}

.postep {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
}

.ile {
  font: 660 19px/1 var(--napis);
}

.ile b {
  color: var(--zolty);
  font-size: 24px;
  font-weight: 820;
}

.dokad {
  --ikona: 17px;
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--zolty-j);
  font: 700 18px/1 var(--napis);
}

/* Dwa przystanki i tor między nimi: plan, który da się przeczytać jednym spojrzeniem */
.linia {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: minmax(0, 1fr) minmax(56px, auto) minmax(0, 1fr);
  align-items: start;
  gap: 4px 6px;
  margin: 8px 0 2px 6px;
  font: 680 17px/1.05 var(--napis);
}

.miejsce {
  display: grid;
  justify-items: center;
  gap: 3px;
  text-align: center;
  text-wrap: balance;
}

.miejsce i {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 13px;
  corner-shape: bevel;
  background: var(--zolty);
  color: var(--druk);
  font: 820 18px/1 var(--napis);
}

.miejsce.stoi i {
  background: #4fe07a;
}

.miejsce small,
.doplata {
  color: var(--zolty-j);
  font: 700 16px/1 var(--napis);
}

.szyna {
  min-height: 26px;
  padding: 0 2px;
  background: linear-gradient(90deg, var(--zolty) 60%, #0000 0) 0 100% / 11px 3px repeat-x;
  font: 740 17px/20px var(--napis);
  text-align: center;
  white-space: nowrap;
}

.szyna.gotowa {
  background: linear-gradient(#4fe07a 0 0) 0 100% / 100% 3px no-repeat;
}

.doplata {
  grid-column: 1 / -1;
  text-align: center;
}

/* Wysokość od zera do pełnej bez liczenia pikseli */
.rozwijane {
  display: grid;
  grid-column: 1 / -1;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.stopka {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  overflow: hidden;
  min-height: 0;
  padding-left: 6px;
  font-size: 15px;
  font-weight: 480;
  line-height: 1.28;
}

.jak .rozwijane,
.cel:not(.zaliczony):hover .rozwijane,
.cel:not(.zaliczony):focus-visible .rozwijane {
  grid-template-rows: 1fr;
}

.stopka > * {
  margin-block: 7px 3px;
}

/* Nagroda to też pieniądz, więc też kartonik */
.nagroda {
  --faza: 5px;
  flex: none;
  padding: 5px 9px 4px;
  background: var(--karton);
  color: var(--druk);
  font: 780 19px/1 var(--napis);
}

/* Szkło zamienia się w żółtą płytkę, na której zostaje pieczątka */
.zaliczony {
  background:
    var(--scianki) center / 100% 100%,
    var(--zolty);
  color: var(--druk);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.5),
    0 5px 0 var(--zolty-c),
    var(--cien);
  animation: tupnij 0.5s 0.15s var(--sprezyna);
}

.zaliczony .ile b {
  color: inherit;
}

@keyframes tupnij {
  12% {
    translate: 0 5px;
    rotate: -1.2deg;
  }
}

.stempel {
  position: absolute;
  right: 12px;
  bottom: -34px;
  z-index: 1;
  background: rgb(255 214 104 / 0.95);
}

.zmiana-enter-active,
.zmiana-leave-active {
  transition:
    opacity 0.2s,
    translate 0.2s;
}

.zmiana-enter-from {
  translate: 0 12px;
  opacity: 0;
}

.zmiana-leave-to {
  translate: 0 -8px;
  opacity: 0;
}

.ciasno .stopka {
  gap: 8px;
}

.ciasno .uczy .krok {
  font-size: 16px;
}

/* Nagrodę widać na liście celów, a tu liczy się każdy wiersz */
.ciasno .nagroda {
  display: none;
}

.ciasno .cel {
  width: 100%;
  max-width: 300px;
  margin-top: 6px;
  padding: 5px 11px 5px 5px;
}

.ciasno .druk {
  column-gap: 7px;
}

.ciasno strong {
  font-size: 19px;
}

.ciasno .tekst {
  gap: 2px;
}

.ciasno .ile b {
  font-size: 21px;
}

.ciasno .postep {
  gap: 8px;
}

.ciasno .linia {
  margin-top: 5px;
  font-size: 16px;
}
</style>
