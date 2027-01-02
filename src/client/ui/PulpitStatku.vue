<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {MORZE} from '../../shared/catalog/budynki/morze.ts'
import {statekType} from '../../shared/catalog/statki.ts'
import {locale, tr} from '../../shared/i18n/tlumacz.ts'
import {FUELS} from '../../shared/jazda.ts'
import {type Ciasno, ciasnoPod, liczbyCiasno} from '../../shared/przejscie.ts'
import {PERSON_TALL} from '../../shared/skala.ts'
import {powody, silaOf, zjawisko, type ZjawiskoId} from '../../shared/skutki.ts'
import {airOf, breaksIce, DEAD, glebokoscNa, guestRoom, przedDziobem, rows, seaAt, stuckInIce} from '../../shared/zegluga.ts'
import {isMorze} from '../../shared/worldgen.ts'
import {morze} from '../morze.ts'
import {act, actions, openPanel, serverNow, ster, ui} from '../state.ts'
import {world} from '../world.ts'
import {getOff} from '../wysiadka.ts'
import {wezly} from './flotylla.ts'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'
import Podpowiedzi from './Podpowiedzi.vue'
import {glebokoOf, liczba} from './slowa.ts'
import {uklad} from './uklad.ts'
import Zapelnienie from './Zapelnienie.vue'

/** Mostek: prędkość, róża wiatrów, żagiel i bak. Nazwa wisi na mosiężnej tabliczce, bo statek to nie numer. */
const rejs = computed(() => ster.statek!)
const teraz = ref(0)
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => teraz.value++, 1000)))
onBeforeUnmount(() => clearInterval(zegar))
/** Statki w świecie nie są reaktywne, a goście i towar wchodzą także wtedy, gdy na mostku nic się nie rusza */
const info = computed(() => (void rejs.value.fuel, void teraz.value, world.statki.get(rejs.value.id)?.info))
const typ = computed(() => (info.value ? statekType(info.value.type) : null))

/** Zejście ma obok własny przycisk */
const ZEJSCIA = ['statekwysiadz', 'statekskok']
const predkosc = computed(() => wezly(rejs.value.speed))
const KLOCKOW = 21
const KLOCKI = Array.from({length: KLOCKOW}, (_, i) => ({t: i / (KLOCKOW - 1), kat: -120 + (i / (KLOCKOW - 1)) * 240}))
const czesc = computed(() => Math.min(1, rejs.value.speed / rejs.value.top))

// --- Wiatr ---

const stopnie = (rad: number): number => (rad * 180) / Math.PI
const wNos = computed(() => !!typ.value?.sail && rejs.value.off < DEAD)
/** Bom na róży wychyla się tam, gdzie na statku: na zawietrzną, tym dalej, im bardziej wieje z tyłu */
const bom = computed(() => Math.sign(rejs.value.wind) * stopnie(Math.min(1.2, Math.max(0.06, (rejs.value.off - 0.5) * 0.5))))
const klin = ((): string => {
  const [x, y] = [Math.sin(DEAD) * 40, -Math.cos(DEAD) * 40]
  return `M0 0L${-x} ${y}A40 40 0 0 1 ${x} ${y}z`
})()
const pogoda = computed(() =>
  wNos.value
    ? tr('Wiatr w nos')
    : rejs.value.force < 0.15
      ? tr('Cisza')
      : rejs.value.force < 0.4
        ? tr('Bryza')
        : rejs.value.force < 0.7
          ? tr('Wieje')
          : tr('Sztorm')
)

const STOPNIE = [1, 0.75, 0.5, 0.25, 0] as const
function zagiel(up: number): void {
  ster.auto = false
  void act({t: 'zagiel', up})
}

// --- Pogoda i przeszkody ---

/** Wysokość w metrach, licząc człowieka za metr siedemdziesiąt pięć */
const metry = (pola: number): string => ((pola / PERSON_TALL) * 1.75).toLocaleString(locale(), {maximumFractionDigits: 1})

/** Most bywa dość wysoki albo nawet wstaje, tylko kadłub nie wejdzie między filary */
const zaWaski = (c: Ciasno, co: string): string => {
  const {a, b} = liczbyCiasno(c)
  return tr('Za wąski most: przejście ma {a}, a {co} {b}', {a, b, co})
}

/** Najważniejsza rzecz, którą warto teraz wiedzieć: co zatrzymało statek albo co robi z nim pogoda */
const komunikat = computed((): {ikona: string; tekst: string} | null => {
  void teraz.value
  const s = world.statki.get(rejs.value.id)
  const t = typ.value
  if (!s || !t || s.info.sunk !== undefined) return null
  const nazwa = {co: tr(t.name)}
  const czas = serverNow()
  const {stop} = ster
  if (stop?.what === 'most' && stop.ciasno?.co === 'wasko') return {ikona: 'most', tekst: zaWaski(stop.ciasno, nazwa.co)}
  if (stop?.what === 'most' && stop.room <= 0) return {ikona: 'most', tekst: tr('Tu most stoi na dnie. Celuj w otwór obok.')}
  if (stop?.what === 'most')
    return {ikona: 'most', tekst: tr('Za niski most: {a} m, a {co} ma {b} m', {...nazwa, a: metry(stop.room), b: metry(airOf(t))})}
  if (stop?.what === 'zwodzony') return {ikona: 'most', tekst: tr('Most zaraz wstanie. Celuj w środek, kierowcy już trąbią.')}
  const dalej = rejs.value.helm ? przedDziobem(morze, t, s, Math.max(5, Math.abs(s.v) * 5)) : null
  const dno = {...nazwa, b: glebokoOf(t.zanurzenie)}
  if (stop?.what === 'mielizna') {
    const a = dalej?.what === 'mielizna' ? dalej.room : glebokoscNa(morze, Math.floor(s.x), Math.floor(s.y))
    return {ikona: 'woda', tekst: tr('Dalej za płytko: woda ma {a}, a {co} potrzebuje {b}', {...dno, a: glebokoOf(a)})}
  }
  if (dalej?.what === 'mielizna')
    return {
      ikona: 'woda',
      tekst: tr('Za {n} {n|pole|pola|pól} płycizna: woda ma {a}, a {co} potrzebuje {b}', {
        ...dno,
        n: Math.max(1, Math.round(dalej.far)),
        a: glebokoOf(dalej.room)
      })
    }
  const przed = dalej?.most && ciasnoPod(t, dalej.most)
  if (przed?.co === 'wasko') return {ikona: 'most', tekst: zaWaski(przed, nazwa.co)}
  if (dalej?.what === 'most')
    return {
      ikona: 'most',
      tekst: tr('Za {n} {n|pole|pola|pól} za niski most: {a} m, a {co} ma {b} m', {
        ...nazwa,
        n: Math.max(1, Math.round(dalej.far)),
        a: metry(dalej.room),
        b: metry(airOf(t))
      })
    }
  // Kapitan pływa cały rok, więc pasażer nie musi się martwić o lód
  const lod = rejs.value.ice && !s.info.kurs?.driver
  if (lod && breaksIce(t)) return {ikona: 'mroz', tekst: tr('Lód trzeszczy, załoga udaje, że to kra')}
  if (lod && !stuckInIce(morze, t, {x: s.x, y: s.y, angle: 0}, czas))
    return {ikona: 'mroz', tekst: tr('Lodołamacz toruje drogę. Trzymaj się blisko.')}
  if (lod || stop?.what === 'lod') return {ikona: 'mroz', tekst: tr('Lód trzyma. Zejdź i zamów lawetę albo poczekaj na lodołamacz.')}
  const land = world.biome(Math.floor(s.x), Math.floor(s.y))
  const jest = (id: ZjawiskoId): boolean => silaOf(id, land, czas) > 0.35
  const zdanie = jest('burza')
    ? t.length > 4
      ? tr('Sztorm: w bufecie latają talerze')
      : tr('Sztorm: {co} się modli', nazwa)
    : jest('zamiec')
      ? tr('Śnieżyca: pokład sam się nie odśnieży')
      : jest('mgla')
        ? tr('Mgła: syrena przydaje się bardziej niż ster')
        : jest('wichura')
          ? t.sail
            ? tr('Wichura: mniej żagla, więcej życia')
            : tr('Wichura: kapelusze zostają w kabinie')
          : jest('flauta') && t.sail
            ? tr('Flauta: wiosła to też sport')
            : ''
  if (!zdanie) return null
  const wolniej = Math.round((1 - seaAt(morze, t, s.x, s.y, czas).pace) * 100)
  const powod = powody([['statek', 1]], land, czas)[0]?.id ?? 'wichura'
  return {ikona: zjawisko(powod).ikona, tekst: wolniej >= 5 ? `${zdanie}. ${tr('Wolniej o {n}%', {n: wolniej})}` : zdanie}
})

/** Za sterem półka z narzędziami ustępuje pulpitowi, a na palach buduje się przecież ze statku */
const OD_POZIOMU = Math.min(...MORZE.filter(b => b.naMorzu).map(b => b.level))
const buduje = computed(() => {
  void teraz.value
  const s = world.statki.get(rejs.value.id)
  return !!s && rejs.value.helm && (ui.me?.level ?? 0) >= OD_POZIOMU && isMorze(world.kind(Math.floor(s.x), Math.floor(s.y)))
})

// --- Bak ---

const ikona = computed(() => (typ.value?.fuel === 'prad' ? 'trakcja' : typ.value?.fuel === 'wodor' ? 'woda' : 'dystrybutor'))
const KRESEK = 12
const zostalo = computed(() => {
  const km = (rejs.value.fuel * (typ.value?.range ?? 0)) / 100
  if (rejs.value.fuel <= 0) return tr('pagaj')
  return `${km < 10 ? km.toLocaleString(locale(), {maximumFractionDigits: 1}) : liczba(km)} km`
})

const wiosluje = computed(() => !!typ.value && rows(typ.value) && rejs.value.sail < 0.1)

function wstecz(e: PointerEvent, trzyma: boolean): void {
  if (trzyma) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  ster.back = trzyma
}
</script>

<template>
  <section v-if="typ && info" class="pulpit statek" :aria-label="tr('Mostek')">
    <Podpowiedzi class="teraz-mozna" :bez="ZEJSCIA" :nigdy="uklad.ciasno ? ZEJSCIA : []" />
    <div v-if="!ui.panel && (komunikat || info.guests || info.cargo)" class="nad">
      <p v-if="komunikat" class="komunikat szklo"><Ikona :znak="komunikat.ikona" /> {{ komunikat.tekst }}</p>
      <Zapelnienie v-if="info.guests" :ile="info.guests.n" :miejsc="guestRoom(typ)" slowo />
      <Zapelnienie v-if="info.cargo" :ile="info.cargo.n" :miejsc="typ.hold ?? 0" towar />
    </div>
    <div class="blat">
      <button type="button" class="tabliczka" :title="tr('Papiery statku')" @click="openPanel({kind: 'statek', id: rejs.id})">
        {{ info.name }}
      </button>

      <div class="predkosc" role="img" :aria-label="tr('Prędkość {n} {n|węzeł|węzły|węzłów}', {n: predkosc})">
        <svg viewBox="-60 -60 120 112" aria-hidden="true">
          <path class="tarcza" d="M-24-58h48L58-24v48L36 46h-72L-58 24v-48z" />
          <path fill="#fff" fill-opacity=".1" d="M-24-58h48L-58 24v-48z" />
          <path
            v-for="k in KLOCKI"
            :key="k.kat"
            :transform="`rotate(${k.kat})`"
            d="M-4-51h8l-1 12h-6z"
            :fill="k.t > 0.82 ? '#ffc83d' : '#7cc4e0'"
            :opacity="rejs.speed > 0.1 && czesc >= k.t - 0.02 ? 1 : 0.2"
          />
        </svg>
        <span class="liczba"><b>{{ predkosc }}</b> {{ tr('w.', undefined, 'węzły') }}</span>
      </div>

      <div class="wiatr" role="img" :aria-label="tr('Wiatr: {jaki}, siła {n} na 10', {jaki: pogoda, n: Math.round(rejs.force * 10)})">
        <svg viewBox="-50 -50 100 100" aria-hidden="true">
          <path class="tarcza" d="M-20-47h40L47-20v40L20 47h-40L-47 20v-40z" />
          <g :transform="`rotate(${stopnie(rejs.wind)})`" class="skad">
            <path v-if="typ.sail" :d="klin" :fill="wNos ? '#ff6f55' : '#ff6f55'" :fill-opacity="wNos ? 0.75 : 0.28" />
            <path :d="`M0-19 ${7 + rejs.force * 5}-38h-${14 + rejs.force * 10}z`" fill="#fff" />
            <path v-if="rejs.force > 0.35" d="M0-12 6-21H-6z" fill="#fff" fill-opacity=".75" />
          </g>
          <path d="M0-17C7-9 8 3 6 16H-6C-8 3-7-9 0-17z" fill="#c99a5f" stroke="#14233f" stroke-width="2" />
          <g v-if="typ.sail" :transform="`translate(0 -4) rotate(${bom})`">
            <path
              :d="`M0 0Q${-Math.sign(rejs.wind) * 8 * rejs.sail} 12 0 25`"
              fill="none"
              stroke="#fff"
              :stroke-width="1.5 + rejs.sail * 4"
            />
          </g>
        </svg>
        <span :class="{zle: wNos}">{{ pogoda }}</span>
      </div>

      <div v-if="typ.sail && rejs.helm" class="zagle" role="group" :aria-label="tr('Żagiel')">
        <div class="maszt">
          <button
            v-for="(s, i) in STOPNIE"
            :key="s"
            type="button"
            :class="{stoi: s > 0 && rejs.sail >= s - 0.13}"
            :aria-pressed="Math.abs(rejs.sail - s) < 0.13"
            :title="tr('Żagiel {n}%', {n: s * 100}) + (uklad.ciasno ? '' : ` (${5 - i})`)"
            :aria-label="tr('Żagiel {n}%', {n: s * 100})"
            :style="{'--dlugosc': `${38 + i * 13}%`}"
            @click="zagiel(s)"
          />
        </div>
        <button
          type="button"
          class="automat"
          :aria-pressed="ster.auto"
          :title="uklad.ciasno ? tr('Załoga sama dobiera żagiel') : tr('Załoga sama dobiera żagiel (0)')"
          @click="ster.auto = !ster.auto"
        >
          {{ tr('Auto', undefined, 'żagiel') }}
        </button>
      </div>

      <div v-if="wiosluje && rejs.helm" class="rytm" role="img" :aria-label="tr('Rytm wioseł {n}%', {n: Math.round(ster.rytm * 100)})">
        <span class="tor"><i :style="{left: `${ster.faza * 100}%`}" /></span>
        <b>{{ ster.rytm > 0.7 ? tr('Równo!') : tr('Rytm') }}</b>
        <span class="moc"><i :style="{width: `${ster.rytm * 100}%`}" /></span>
      </div>

      <div
        v-if="typ.fuel"
        class="bak"
        :class="{malo: rejs.fuel < 0.15}"
        role="img"
        :aria-label="
          tr('{paliwo}: {n}%, starczy na {ile}', {paliwo: tr(FUELS[typ.fuel].name), n: Math.round(rejs.fuel * 100), ile: zostalo})
        "
        :title="tr(FUELS[typ.fuel].name)"
      >
        <Ikona :znak="ikona" />
        <span class="kreski">
          <i v-for="n in KRESEK" :key="n" :class="{pelna: rejs.fuel > 0 && rejs.fuel * KRESEK > n - 1 + (n > 1 ? 0.25 : 0)}" />
        </span>
        <b class="liczba">{{ zostalo }}</b>
      </div>

      <div class="reszta">
        <button
          v-if="buduje && !ui.panel"
          type="button"
          :title="tr('Buduj na morzu')"
          :aria-label="tr('Buduj na morzu')"
          @click="openPanel({kind: 'budynki', grupa: 'morze'})"
        >
          <Ikona znak="budynki" />
        </button>
        <button
          v-if="rejs.helm"
          type="button"
          :title="uklad.ciasno ? tr('Syrena') : tr('Syrena (spacja)')"
          :aria-label="tr('Syrena')"
          @click="actions.honk()"
        >
          <Ikona znak="trabka" />
        </button>
        <button type="button" class="wysiadka" :title="tr('Zejdź z pokładu')" :aria-label="tr('Zejdź z pokładu')" @click="getOff()">
          <Ikona znak="wysiadz" /> <Klawisz k="X" pad="△" />
        </button>
        <button
          v-if="uklad.ciasno && rejs.helm && !ui.panel"
          type="button"
          class="wstecz"
          :aria-pressed="ster.back"
          @pointerdown="wstecz($event, true)"
          @pointerup="wstecz($event, false)"
          @pointercancel="wstecz($event, false)"
          @contextmenu.prevent
        >
          {{ tr('Wstecz') }}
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
  gap: 12px;
  width: max-content;
  max-width: calc(var(--wolne) - 24px);
  translate: -50%;
  pointer-events: none;
}

.teraz-mozna {
  max-width: 100%;
}

.nad {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
}

.komunikat {
  --ikona: 19px;
  --faza: 7px;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px 13px;
  font: 700 18px/1.05 var(--napis);
}

.blat {
  position: relative;
  /* Zegary wystają z deski o tyle */
  margin-top: 36px;
  display: flex;
  align-items: center;
  gap: 16px;
  height: 74px;
  padding: 0 16px 4px 12px;
}

/* Teak zamiast blachy: to mostek, a nie kokpit */
.blat::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  border-radius: 16px;
  corner-shape: bevel;
  background:
    var(--scianki) center / 100% 100%,
    repeating-linear-gradient(rgb(0 0 0 / 0.2) 0 2px, transparent 2px 18px),
    linear-gradient(#94592f, #6f3f20);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.3),
    0 5px 0 #40210f,
    var(--cien);
  content: '';
}

.tabliczka {
  --ikona: 15px;
  position: absolute;
  z-index: 1;
  right: 18px;
  bottom: calc(100% - 10px);
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: 52%;
  height: 32px;
  padding: 0 16px;
  overflow: clip;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: linear-gradient(#f6d67c, #cf9a35);
  box-shadow:
    inset 0 1.5px 0 rgb(255 255 255 / 0.6),
    0 3px 0 #7d5614;
  color: #3a2408;
  font: 800 20px/1 var(--napis);
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: auto;
}

/* --- Zegary wystają z deski --- */

.predkosc,
.wiatr {
  position: relative;
  flex: none;
  width: 132px;
  height: 112px;
  margin: -44px 0 0 -4px;
}

.predkosc svg {
  position: absolute;
  bottom: -6px;
  left: 0;
  width: 132px;
}

.wiatr {
  width: 106px;
  margin-left: 0;
}

.wiatr svg {
  position: absolute;
  top: 2px;
  left: 0;
  width: 106px;
}

svg {
  filter: drop-shadow(0 4px 0 #3a1d0c) drop-shadow(0 6px 8px rgb(9 18 38 / 0.45));
}

.tarcza {
  fill: #14233f;
  stroke: #f6d67c;
  stroke-width: 3;
}

.skad {
  transition: transform 0.25s linear;
}

.predkosc > span {
  position: absolute;
  right: 0;
  bottom: 11px;
  left: 0;
  display: grid;
  justify-items: center;
  color: #b9c6de;
  font: 680 16px/1 var(--napis);
}

.predkosc b {
  color: #fff;
  font-size: 46px;
  font-weight: 840;
  line-height: 0.88;
}

.wiatr > span {
  position: absolute;
  bottom: -9px;
  left: 50%;
  padding: 3px 9px;
  border-radius: 6px;
  corner-shape: bevel;
  background: #14233f;
  color: #fff;
  font: 740 16px/1 var(--napis);
  white-space: nowrap;
  translate: -50%;
}

.wiatr .zle {
  background: #c93c28;
}

/* --- Żagiel: pięć pasów płótna, szerszych u dołu --- */

.zagle {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 100%;
}

.maszt {
  position: relative;
  display: grid;
  width: 58px;
  height: 100px;
  margin-top: -34px;
  padding-left: 5px;
  border-left: 5px solid #f6d67c;
}

.maszt button {
  position: relative;
  width: 100%;
  min-height: 0;
  padding: 0;
  border: 0;
  background: none;
  pointer-events: auto;
}

.maszt button::before {
  position: absolute;
  inset: 1px auto 1px 0;
  width: var(--dlugosc);
  background: rgb(255 255 255 / 0.2);
  content: '';
  transition: background 0.2s;
}

.maszt .stoi::before {
  background: #fff6dd;
}

.maszt button:hover::before {
  background: var(--zolty);
}

.maszt button:last-child::before {
  height: 6px;
  margin: auto 0;
  background: #c98a3f;
}

.automat,
.reszta button {
  --ikona: 22px;
  display: grid;
  place-items: center;
  min-width: 48px;
  height: 48px;
  padding: 0 10px;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.15);
  box-shadow: inset 0 1.5px 0 rgb(255 255 255 / 0.25);
  color: #fff;
  font: 780 19px/1 var(--napis);
  pointer-events: auto;
}

.automat[aria-pressed='true'] {
  background: var(--zielen);
}

.wysiadka {
  grid-auto-flow: column;
  gap: 5px;
}

.reszta button:hover {
  background: rgb(255 255 255 / 0.28);
}

.reszta {
  display: flex;
  gap: 6px;
}

/* --- Wiosła --- */

.rytm {
  display: grid;
  gap: 5px;
  width: 104px;
  color: #fff;
  font: 760 18px/1 var(--napis);
}

/* Jasne pole to chwila, w której warto pociągnąć znowu */
.tor {
  position: relative;
  height: 16px;
  background: linear-gradient(90deg, #6fd394 12%, rgb(0 0 0 / 0.35) 12% 80%, #6fd394 80%);
}

.tor i {
  position: absolute;
  top: -3px;
  width: 5px;
  height: 22px;
  margin-left: -2px;
  background: #fff;
}

.moc {
  height: 5px;
  background: rgb(0 0 0 / 0.35);
}

.moc i {
  display: block;
  height: 100%;
  background: #6fd394;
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
  width: 8px;
  height: 17px;
  background: rgb(0 0 0 / 0.3);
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

.malo b {
  color: #ffd0c5;
}

/* --- Telefon: lewy kciuk pokazuje, dokąd płynąć, prawy ma żagiel, syrenę i wstecz --- */

.ciasno .pulpit.statek {
  inset: auto var(--prawo) calc(var(--dol) + 4px) auto;
  justify-items: end;
  gap: 8px;
  width: auto;
  max-width: 78vw;
  translate: none;
}

.ciasno .blat {
  margin: 0;
  display: grid;
  grid-template-columns: auto auto auto;
  align-items: end;
  justify-content: end;
  justify-items: end;
  gap: 8px;
  height: auto;
  padding: 0;
}

.ciasno .blat::before {
  display: none;
}

.ciasno .tabliczka {
  position: static;
  grid-column: 1 / -1;
  max-width: 100%;
}

.ciasno .nad {
  justify-content: end;
}

.ciasno .komunikat {
  max-width: 62vw;
  font-size: 16px;
}

.ciasno .predkosc {
  order: 3;
  width: 92px;
  height: 80px;
  margin: 0;
}

.ciasno .predkosc svg {
  bottom: -4px;
  width: 92px;
}

.ciasno .predkosc > span {
  bottom: 8px;
  font-size: 13px;
}

.ciasno .predkosc b {
  font-size: 32px;
}

.ciasno .wiatr {
  order: 2;
  width: 82px;
  height: 84px;
  margin: 0;
}

.ciasno .wiatr svg {
  width: 82px;
}

.ciasno .wiatr > span {
  bottom: -3px;
  font-size: 14px;
}

.ciasno :is(.zagle, .rytm, .bak) {
  order: 1;
  padding: 7px 9px;
  border-radius: 10px;
  corner-shape: bevel;
  background: var(--szklo);
}

.ciasno .zagle {
  height: auto;
}

.ciasno .maszt {
  height: 92px;
  margin: 0;
}

.ciasno .rytm {
  width: 84px;
}

.ciasno .bak {
  --ikona: 20px;
}

.ciasno .kreski i {
  width: 5px;
  height: 13px;
}

.ciasno .reszta {
  order: 4;
  grid-column: 1 / -1;
}

.ciasno .reszta button {
  height: 56px;
  min-width: 56px;
  background: var(--szklo);
}

.ciasno .reszta .wstecz {
  min-width: 96px;
  background: #35588f;
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.3),
    0 4px 0 #162a50;
  touch-action: none;
}

.ciasno .reszta .wstecz[aria-pressed='true'] {
  filter: brightness(1.25);
  translate: 0 3px;
}

.lezy .blat {
  grid-template-columns: repeat(4, auto);
}

/* W poziomie nad zegarami nie ma już miejsca, więc podpowiedzi stają obok */
.lezy .pulpit.statek {
  grid-template-columns: minmax(0, auto) auto;
  align-items: end;
}

.lezy .pulpit.statek > .teraz-mozna {
  grid-area: 2 / 1;
}

.lezy .pulpit.statek > .nad {
  grid-area: 1 / 1;
  align-self: end;
}

.lezy .pulpit.statek > .blat {
  grid-area: 1 / 2 / span 2;
}

.ciasno.panel .pulpit,
.ciasno:has(.czat.otwarty) .pulpit {
  visibility: hidden;
}
</style>
