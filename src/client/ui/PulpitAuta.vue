<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {autoType} from '../../shared/catalog/auta.ts'
import {locale, tr} from '../../shared/i18n/tlumacz.ts'
import {FUELS, overLimit, paceAt} from '../../shared/jazda.ts'
import {podPrad} from '../../shared/pasy.ts'
import {type Dziedzina, maPlug, powody, ZA_POLE, zasypane, zjawisko} from '../../shared/skutki.ts'
import {myto} from '../myto.ts'
import {actions, serverNow, ui, wheel} from '../state.ts'
import {world} from '../world.ts'
import {getOff} from '../wysiadka.ts'
import BramkiPrzed from './BramkiPrzed.vue'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'
import Ladowanie from './Ladowanie.vue'
import {nazwaCelu} from './pamiec.ts'
import Podpowiedzi from './Podpowiedzi.vue'
import {liczba, zl} from './slowa.ts'
import {uklad} from './uklad.ts'

/** Deska rozdzielcza: zegar, znak z ograniczeniem i bak. Reszta drogi jest za szybą. */
const jazda = computed(() => wheel.auto!)
const typ = computed(() => {
  const info = world.autos.get(jazda.value.id)?.info
  return info ? autoType(info.type) : null
})

/** Pole to dziesięć metrów, a 7 pól na sekundę to 110 km/h, jak w pociągu */
const kmh = (v: number): number => (v * 110) / 7
const predkosc = computed(() => Math.round(kmh(jazda.value.speed)))
const znak = computed(() => Math.round(kmh(jazda.value.limit) / 10) * 10)
const zaSzybko = computed(() => jazda.value.limit > 0 && overLimit(jazda.value.speed, jazda.value.limit) > 0)

const KLOCKOW = 21
const KLOCKI = Array.from({length: KLOCKOW}, (_, i) => ({t: i / (KLOCKOW - 1), kat: -120 + (i / (KLOCKOW - 1)) * 240}))
const czesc = computed(() => Math.min(1, jazda.value.speed / jazda.value.top))
/** Kreska na tarczy: odtąd zaczyna się mandat */
const kreska = computed(() => (jazda.value.limit > 0 && jazda.value.limit < jazda.value.top ? jazda.value.limit / jazda.value.top : 1))

const paliwo = computed(() => FUELS[typ.value?.fuel ?? 'benzyna'])
const ikona = computed(() => (typ.value?.fuel === 'prad' ? 'trakcja' : typ.value?.fuel === 'wodor' ? 'woda' : 'dystrybutor'))
const KRESEK = 12
const zostalo = computed(() => {
  const km = (jazda.value.fuel * jazda.value.range) / 100
  if (jazda.value.fuel <= 0) return tr('pusto')
  return km < 1
    ? `${liczba(Math.round(km * 10) * 100)} m`
    : `${km < 10 ? km.toLocaleString(locale(), {maximumFractionDigits: 1}) : liczba(km)} km`
})
const malo = computed(() => jazda.value.fuel < 0.15)

const teraz = ref(0)
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => teraz.value++, 1000)))
onBeforeUnmount(() => clearInterval(zegar))
/** Na promie w rejsie auto stoi: zamiast pedałów i znaków liczy się to, dokąd płynie */
const rejs = computed(() => {
  void teraz.value
  const prom = world.autos.get(jazda.value.id)?.info.prom
  if (!prom) return null
  const kurs = world.statki.get(prom.statek)?.info.kurs
  const cel = kurs?.stops[kurs.next]
  return cel === undefined ? tr('Auto stoi na pokładzie') : tr('Płynie do: {cel}', {cel: nazwaCelu(cel)})
})
/** Co pogoda robi z autem dokładnie w tym miejscu: na odśnieżonej drodze naprawdę jest lepiej */
const droga = computed((): {ikona: string; tekst: string; zysk?: boolean}[] => {
  if (rejs.value) return [{ikona: 'kotwica', tekst: rejs.value}]
  void teraz.value
  const a = world.autos.get(jazda.value.id)
  if (!a || !typ.value) return []
  const zle =
    jazda.value.speed > 1.5 && podPrad(world.mapa, a.x, a.y, a.z, a.angle) ? [{ikona: 'krzyk', tekst: tr('Jedziesz pod prąd!')}] : []
  // Pasażer bez kierowcy naciska gaz i nic, a sama deska wygląda tak samo jak w swoim aucie
  if (!jazda.value.driver && !a.info.driver) zle.push({ikona: 'klodka', tekst: tr('Prowadzi tylko {kto}', {kto: a.info.ownerName})})
  const {sky} = paceAt(world, a.x, a.y)
  if (!sky) return zle
  const land = world.biome(Math.floor(a.x), Math.floor(a.y))
  const znakOf = (d: Dziedzina, zapas: string): string => {
    const id = powody([[d, 1]], land, serverNow())[0]?.id
    return id ? zjawisko(id).ikona : zapas
  }
  const out: {ikona: string; tekst: string; zysk?: boolean}[] = [...zle]
  // Zaproszenie stoi w kolejce za innymi podpowiedziami, więc bez tego nikt by go nie znalazł
  if (!a.info.kulig && ui.prompts.some(p => p.id === 'kulig')) out.push({ikona: 'sanki', tekst: tr('Goście czekają na kulig'), zysk: true})
  if (jazda.value.driver && maPlug(typ.value.body) && zasypane(land, serverNow()))
    out.push({ikona: 'plug', tekst: tr('Pług: gmina płaci {ile} za pole', {ile: zl(ZA_POLE)}), zysk: true})
  if (a.info.kulig) out.push({ikona: 'sanki', tekst: tr('Kulig: gości {n}. W zakręcie powoli.', {n: a.info.kulig}), zysk: true})
  const dluzej = Math.round((1 / sky.hamulec - 1) * 100)
  if (dluzej >= 10) out.push({ikona: znakOf('hamulec', 'poslizg'), tekst: tr('Ślisko: hamujesz {n}% dłużej', {n: dluzej})})
  const wolniej = Math.round((1 - sky.predkosc) * 100)
  if (wolniej >= 8) out.push({ikona: znakOf('predkosc', 'plug'), tekst: tr('Wolniej o {n}%', {n: wolniej})})
  const wiecej = Math.round((sky.spalanie[typ.value.fuel] - 1) * 100)
  if (wiecej >= 12)
    out.push({
      ikona: znakOf(typ.value.fuel === 'prad' ? 'prad' : 'paliwo', 'mroz'),
      tekst: typ.value.fuel === 'prad' ? tr('Bateria schodzi {n}% szybciej', {n: wiecej}) : tr('Bak schodzi {n}% szybciej', {n: wiecej})
    })
  return out.slice(0, uklad.ciasno ? 1 : 2)
})

/** Pedał działa, dopóki trzyma go palec, i puszcza także wtedy, gdy palec zjedzie z przycisku */
function wcisnij(co: 'brake' | 'hand', e: PointerEvent): void {
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  if (co === 'brake') wheel.brake = 1
  else wheel.hand = true
}
function pusc(co: 'brake' | 'hand'): void {
  if (co === 'brake') wheel.brake = 0
  else wheel.hand = false
}
</script>

<template>
  <section class="pulpit auto" :class="{pasazer: !jazda.driver}" :aria-label="tr('Deska rozdzielcza')">
    <Podpowiedzi class="teraz-mozna" :bez="rejs ? [] : ['auto-wysiadz']" :nigdy="uklad.ciasno && !rejs ? ['auto-wysiadz'] : []" />
    <BramkiPrzed v-if="myto.przed && !ui.panel" class="nad-deska" />
    <Ladowanie v-else-if="wheel.prad && !ui.panel" class="nad-deska" />
    <ul v-else-if="droga.length && !ui.panel" class="droga">
      <li v-for="s in droga" :key="s.tekst" class="szklo" :class="{zysk: s.zysk}"><Ikona :znak="s.ikona" /> {{ s.tekst }}</li>
    </ul>
    <div v-if="!rejs" class="blat">
      <div class="predkosc" role="img" :aria-label="tr('Prędkość {n} kilometrów na godzinę', {n: predkosc})">
        <svg viewBox="-60 -60 120 112" aria-hidden="true">
          <path class="tarcza" d="M-24-58h48L58-24v48L36 46h-72L-58 24v-48z" />
          <path fill="#fff" fill-opacity=".1" d="M-24-58h48L-58 24v-48z" />
          <path
            v-for="k in KLOCKI"
            :key="k.kat"
            :transform="`rotate(${k.kat})`"
            d="M-4-51h8l-1 12h-6z"
            :fill="k.t > kreska + 0.02 ? '#ff6f55' : '#6fd394'"
            :opacity="jazda.speed > 0.1 && czesc >= k.t - 0.02 ? 1 : 0.2"
          />
        </svg>
        <span class="liczba"><b>{{ predkosc }}</b> km/h</span>
      </div>

      <div
        class="znak"
        :class="{zaszybko: zaSzybko, brak: !jazda.limit}"
        role="img"
        :aria-label="jazda.limit ? tr('Ograniczenie do {n}', {n: znak}) : tr('Tu nie ma znaków')"
      >
        <b v-if="jazda.limit" class="liczba">{{ znak }}</b>
      </div>

      <div
        class="bak"
        :class="{malo}"
        role="img"
        :aria-label="tr('{paliwo}: {n}%, starczy na {ile}', {paliwo: tr(paliwo.name), n: Math.round(jazda.fuel * 100), ile: zostalo})"
        :title="tr(paliwo.name)"
      >
        <Ikona :znak="ikona" />
        <span class="kreski">
          <i v-for="n in KRESEK" :key="n" :class="{pelna: jazda.fuel > 0 && jazda.fuel * KRESEK > n - 1 + (n > 1 ? 0.25 : 0)}" />
        </span>
        <b class="liczba">{{ zostalo }}</b>
      </div>

      <div class="reszta">
        <button type="button" :title="uklad.ciasno ? tr('Klakson') : tr('Klakson (T)')" :aria-label="tr('Klakson')" @click="actions.honk()">
          <Ikona znak="trabka" />
        </button>
        <button
          type="button"
          class="wysiadka"
          :title="tr('Wysiądź', undefined, 'z auta')"
          :aria-label="tr('Wysiądź', undefined, 'z auta')"
          @click="getOff()"
        >
          <Ikona znak="wysiadz" /> <Klawisz k="X" pad="△" />
        </button>
      </div>

      <div v-if="uklad.ciasno && jazda.driver && !ui.panel" class="pedaly" role="group" :aria-label="tr('Pedały')">
        <button
          type="button"
          class="reczny"
          :aria-pressed="wheel.hand"
          @pointerdown="wcisnij('hand', $event)"
          @pointerup="pusc('hand')"
          @pointercancel="pusc('hand')"
          @contextmenu.prevent
        >
          {{ tr('Ręczny') }}
        </button>
        <button
          type="button"
          class="hamulec"
          :aria-pressed="wheel.brake > 0"
          @pointerdown="wcisnij('brake', $event)"
          @pointerup="pusc('brake')"
          @pointercancel="pusc('brake')"
          @contextmenu.prevent
        >
          <Ikona znak="hamulec" /> {{ tr('Hamuj') }}
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.pulpit {
  position: absolute;
  bottom: calc(var(--dol) + 4px);
  left: calc(var(--wolne) / 2);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 14px;
  width: max-content;
  max-width: calc(var(--wolne) - 24px);
  translate: -50%;
  pointer-events: none;
}

.teraz-mozna {
  max-width: 100%;
}

/* Zegar wystaje z deski, więc kartki o pogodzie i o ładowaniu stoją nad nim */
.nad-deska {
  margin-bottom: 38px;
}

.ciasno .nad-deska {
  margin-bottom: 0;
}

.droga {
  --ikona: 19px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  margin-bottom: 38px;
}

.droga li {
  --faza: 7px;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px 12px 6px 9px;
  font: 690 17px/1 var(--napis);
}

.droga .zysk {
  color: var(--zolty);
}

.ciasno .droga {
  justify-content: end;
  margin-bottom: 0;
}

.blat {
  position: relative;
  display: flex;
  align-items: center;
  gap: 16px;
  height: 74px;
  padding: 0 16px 4px 12px;
}

.blat::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  border-radius: 16px;
  corner-shape: bevel;
  background:
    var(--scianki) center / 100% 100%,
    linear-gradient(rgb(29 53 96 / 0.94), rgb(20 38 72 / 0.96));
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.28),
    0 5px 0 var(--granat-c),
    var(--cien);
  content: '';
}

/* --- Zegar wystaje z deski, jak prawdziwy --- */

.predkosc {
  position: relative;
  flex: none;
  width: 142px;
  height: 118px;
  margin: -50px 0 0 -4px;
}

.predkosc svg {
  position: absolute;
  bottom: -6px;
  left: 0;
  width: 142px;
  filter: drop-shadow(0 4px 0 #0b1730) drop-shadow(0 6px 8px rgb(9 18 38 / 0.45));
}

.tarcza {
  fill: #14233f;
  stroke: #fff4d9;
  stroke-width: 3;
}

.predkosc > span {
  position: absolute;
  right: 0;
  bottom: 13px;
  left: 0;
  display: grid;
  justify-items: center;
  color: #b9c6de;
  font: 680 16px/1 var(--napis);
}

.predkosc b {
  color: #fff;
  font-size: 50px;
  font-weight: 840;
  line-height: 0.88;
}

/* --- Znak drogowy --- */

.znak {
  display: grid;
  flex: none;
  place-items: center;
  width: 56px;
  height: 56px;
  border: 7px solid #d8342a;
  border-radius: 50%;
  background: #fff;
  box-shadow:
    0 0 0 2px #fff,
    0 4px 0 1px rgb(9 18 38 / 0.5);
  color: #15151a;
  font: 850 27px/1 var(--napis);
  transition: scale 0.3s var(--sprezyna);
}

/* Koniec wszelkich zakazów, bo w polu znaków nie stawiają */
.brak {
  border-color: #fff;
  background: linear-gradient(135deg, #fff 44%, #4a4d57 45% 49%, #fff 50% 53%, #4a4d57 54% 58%, #fff 59%);
}

.zaszybko {
  background: #ffe1db;
  scale: 1.14;
  animation: ostrzez 0.45s ease-in-out infinite alternate;
}

@keyframes ostrzez {
  to {
    background: #ff8f7c;
    box-shadow:
      0 0 0 5px rgb(255 111 85 / 0.55),
      0 4px 0 1px rgb(9 18 38 / 0.5);
  }
}

/* --- Bak --- */

.bak {
  --ikona: 26px;
  display: grid;
  grid-template-columns: auto auto;
  align-items: center;
  gap: 5px 10px;
  color: #fff;
}

.bak .ikona {
  grid-row: span 2;
}

.kreski {
  display: flex;
  gap: 3px;
}

.kreski i {
  width: 9px;
  height: 17px;
  background: rgb(255 255 255 / 0.16);
  clip-path: polygon(25% 0, 100% 0, 75% 100%, 0 100%);
}

.kreski .pelna {
  background: #6fd394;
}

.bak b {
  font: 760 20px/1 var(--napis);
}

.malo .kreski .pelna {
  background: #ff6f55;
}

.malo .ikona,
.malo b {
  color: #ffb3a4;
}

.malo .ikona {
  animation: mrugaj 0.7s steps(2, jump-none) infinite alternate;
}

@keyframes mrugaj {
  to {
    opacity: 0.25;
  }
}

/* --- Klawisze --- */

.reszta,
.pedaly {
  display: flex;
  gap: 6px;
}

.reszta button,
.pedaly button {
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  color: #fff;
  font: 790 20px/1 var(--napis);
}

.reszta button {
  --ikona: 22px;
  width: 48px;
  height: 48px;
  background: rgb(255 255 255 / 0.13);
  box-shadow: inset 0 1.5px 0 rgb(255 255 255 / 0.22);
}

.wysiadka {
  grid-auto-flow: column;
  gap: 5px;
}

.reszta .wysiadka {
  width: auto;
  min-width: 48px;
  padding: 0 9px;
}

.reszta button:hover {
  background: rgb(255 255 255 / 0.24);
}

.reszta button:active {
  box-shadow: none;
}

/* --- Telefon: lewy kciuk pokazuje, dokąd jechać, prawy hamuje --- */

.ciasno .pulpit.auto {
  inset: auto var(--prawo) calc(var(--dol) + 4px) auto;
  justify-items: end;
  width: auto;
  max-width: 74vw;
  translate: none;
}

.ciasno .blat {
  display: grid;
  grid-template-areas:
    'reszta predkosc'
    'bak znak'
    'pedaly pedaly';
  justify-content: end;
  justify-items: end;
  gap: 8px 10px;
  height: auto;
  padding: 0;
}

.ciasno .blat::before {
  display: none;
}

.ciasno .predkosc {
  grid-area: predkosc;
  width: 104px;
  height: 92px;
  margin: 0;
}

.ciasno .predkosc svg {
  bottom: -4px;
  width: 104px;
}

.ciasno .predkosc > span {
  bottom: 9px;
  font-size: 14px;
}

.ciasno .predkosc b {
  font-size: 37px;
}

.ciasno .znak {
  grid-area: znak;
  justify-self: center;
  width: 48px;
  height: 48px;
  border-width: 6px;
  font-size: 23px;
}

.ciasno .bak {
  --ikona: 22px;
  grid-area: bak;
  padding: 7px 11px;
  border-radius: 10px;
  corner-shape: bevel;
  background: var(--szklo);
}

.ciasno .kreski i {
  width: 7px;
  height: 13px;
}

.ciasno .reszta {
  grid-area: reszta;
  align-self: end;
}

.ciasno .reszta button {
  background: var(--szklo);
}

.pedaly {
  grid-area: pedaly;
}

.pedaly button {
  --ikona: 26px;
  --lico: #35588f;
  --bok: #162a50;
  gap: 3px;
  align-content: center;
  width: 88px;
  height: 66px;
  background: var(--lico);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.3),
    0 5px 0 var(--bok);
  touch-action: none;
}

.pedaly .hamulec {
  --lico: #b93a29;
  --bok: #6d1c11;
  width: 104px;
}

.pedaly [aria-pressed='true'] {
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.3),
    0 1px 0 var(--bok);
  filter: brightness(1.25);
  translate: 0 4px;
}

.lezy .blat {
  grid-template-areas:
    'bak znak predkosc'
    'reszta pedaly pedaly';
  align-items: end;
}

.ciasno.panel .pulpit,
.ciasno:has(.czat.otwarty) .pulpit {
  visibility: hidden;
}
</style>
