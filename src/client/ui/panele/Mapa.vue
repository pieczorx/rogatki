<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef} from 'vue'
import {CHUNK, chunkAt, chunkOf, clamp} from '../../../shared/geo.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {TrainSummary} from '../../../shared/protocol.ts'
import {actions, openPanel, phone, ster, toast, ui} from '../../state.ts'
import {odkryte} from '../../odkrywanie.ts'
import {taxiDo} from '../../taxi.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import {rysujLinieAutobusow} from '../linieAutobusow.ts'
import {rysujLiniePromow} from '../liniePromow.ts'
import {atlas, type Kadr, naSwiat, rysujZnaki} from '../mapa.ts'
import {rysujZywioly} from '../zywiolyNaMapie.ts'
import {rysujMisje} from '../misje.ts'
import {statekType} from '../../../shared/catalog/statki.ts'
import {mojeStatki, rysujStatki} from '../flotylla.ts'
import {rysujPlycizny} from '../plycizny.ts'
import {coords} from '../../../shared/wspolrzedne.ts'
import {nawiguj, nawigujDo, podroz, zakoncz} from '../../podroz.ts'
import {profile} from '../../profile.ts'
import {kopiuj, oglosZnacznik, postawZnacznik, trop, zdejmijZnacznik} from '../../trop.ts'
import {krainaNa} from '../kraina.ts'
import {mojeMiejsce, mojePociagi} from '../pamiec.ts'
import {podpisyPociagow} from '../podpisyPociagow.ts'
import {type Cel, nazwaCelu, rozmiarCelu} from '../drogowskaz.ts'
import {obok, odswiezSklepy, RODZAJE, rysujSklepy, sklepPod} from '../sklepyObok.ts'
import {odleglosc} from '../slowa.ts'
import {przesuwanie} from '../przesuwanie.ts'
import type {Wynik} from '../szukaj.ts'
import Szukaj from '../Szukaj.vue'
import {rysujTrase} from '../trasaNaMapie.ts'
import UnikajOplat from '../UnikajOplat.vue'
import {rysujZnacznik, rysujZnacznikiZnajomych} from '../znacznik.ts'
import {rysujZnajomych, znajomyPod} from '../znajomi.ts'

/** Z listy „Gdzie to mam” mapa otwiera się od razu na wskazanym budynku */
const props = defineProps<{x?: number; y?: number; nazwa?: string; rozmiar?: number; znajomy?: number}>()

const MIN = 0.25
const MAKS = 9

const plotno = ref<HTMLCanvasElement>()
const wskazano = props.x !== undefined && props.y !== undefined ? {x: props.x, y: props.y} : null
const kadr: Kadr = {...(wskazano ?? mojeMiejsce()), skala: wskazano ? 3 : 1.6, w: 0, h: 0, px: 1}
/** Kto otwiera mapę w trakcie nawigacji, ten chce zobaczyć drogę od początku do końca */
function calaTrasa(xy: readonly number[]): void {
  const x = xy.filter((_, i) => i % 2 === 0)
  const y = xy.filter((_, i) => i % 2)
  const [x0, x1, y0, y1] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)]
  Object.assign(kadr, {x: (x0 + x1) / 2, y: (y0 + y1) / 2})
  kadr.skala = clamp(Math.min(kadr.w / (x1 - x0 + 24), kadr.h / (y1 - y0 + 24)) * 0.8, MIN, 5)
}
/** Na początek widać wszystko, co odkryte w okolicy, ale nie z tak wysoka, żeby zginęły nazwy */
function dopasuj(): void {
  if (ui.me?.taxi) return calaTrasa(ui.me.taxi.trasa)
  if (trop.nawigacja && podroz.plan?.autem) return calaTrasa(podroz.plan.autem.trasa)
  if (trop.nawigacja && podroz.plan?.kroki.length) return calaTrasa(podroz.plan.kroki.flatMap(k => k.trasa))
  let zasieg = CHUNK * 1.5
  for (const {x: cx, y: cy} of [...world.explored].map(chunkOf)) {
    const d = Math.max(Math.abs((cx + 0.5) * CHUNK - kadr.x), Math.abs((cy + 0.5) * CHUNK - kadr.y)) + CHUNK / 2
    if (d < CHUNK * 9) zasieg = Math.max(zasieg, d)
  }
  kadr.skala = clamp(Math.min(kadr.w, kadr.h) / 2 / (zasieg * 1.08), 1.2, 5)
}

const wskazane = ref<{x: number; y: number} | null>(wskazano)
/** Co stoi na wskazanym polu; `id` ma tylko sklep, a sam budynek kończy drogę już pod swoją ścianą */
interface Miejsce {
  nazwa: string
  rozmiar: number
  id?: number
  /** To osoba, a nie miejsce: nawigacja pójdzie za nią */
  znajomy?: number
}
const miejsce = shallowRef<Miejsce | null>(props.nazwa ? {nazwa: props.nazwa, rozmiar: props.rozmiar ?? 0, znajomy: props.znajomy} : null)
const zeSklepu = (cel: Cel): Miejsce => ({nazwa: nazwaCelu(cel), rozmiar: rozmiarCelu(cel), id: cel.id})
/** Nawigacja jedzie do wskazanego pola, a bez niego do znacznika, który już stoi */
const cel = computed(() => {
  const {znacznik} = trop
  if (wskazane.value) return {...wskazane.value, nazwa: miejsce.value?.nazwa ?? null, rozmiar: miejsce.value?.rozmiar ?? 0}
  return znacznik && !trop.nawigacja ? {...znacznik, nazwa: null, rozmiar: 0} : null
})
/** Osoba nie stoi w miejscu, więc nawigacja dostaje ją, a nie pole, na którym była przed chwilą */
function jedz(): void {
  const kto = wskazane.value && miejsce.value?.znajomy
  if (kto) nawigujDo(kto)
  else if (cel.value) nawiguj(cel.value.x, cel.value.y, cel.value.nazwa, cel.value.rozmiar)
}
/** Nie z pojazdu i nie na koniec świata: tam taksówkarz nie trafi */
const moznaTaxi = computed(
  () =>
    cel.value !== null &&
    odkryte('taxi', ui.me) &&
    ui.me?.auto === null &&
    ui.me.riding === null &&
    !ui.me.taxi &&
    world.explored.has(chunkAt(cel.value.x, cel.value.y))
)
function zamowTaxi(): void {
  const {x, y, nazwa} = cel.value!
  taxiDo({x, y, nazwa: nazwa ?? tr('Miejsce na mapie'), ...(wskazane.value && miejsce.value?.znajomy && {znajomy: miejsce.value.znajomy})})
}
function patrz(kto: number): void {
  openPanel(null)
  actions.patrzNa(kto)
}
function znaleziono(w: Wynik): void {
  idz(w.x, w.y, {nazwa: w.nazwa, rozmiar: w.rozmiar, znajomy: w.znajomy})
}
function prowadzDo(w: Wynik): void {
  if (w.znajomy === undefined) nawiguj(w.x, w.y, w.nazwa, w.rozmiar)
  else nawigujDo(w.znajomy)
}
const {statki} = mojeStatki(5000)
/** Pole pod wskaźnikiem albo palcem */
const pod = ref<{x: number; y: number} | null>(null)
/** Co pokazuje tabliczka: najpierw to, co pod palcem, potem wskazane pole, a na końcu miejsce, w którym stoję */
const odczyt = computed(() => pod.value ?? wskazane.value ?? mojeMiejsce())
/** Nieodkryte zostaje niespodzianką, tak samo jak na samej mapie */
const kraina = ({x, y}: {x: number; y: number}) => (world.explored.has(chunkAt(x, y)) ? krainaNa(x, y) : null)
/** Gdy tabliczka nosi nazwę wybranego miejsca, mówi o jego krainie, a nie o tej pod kursorem */
const tutaj = computed(() => kraina(miejsce.value && wskazane.value ? wskazane.value : odczyt.value))
/** Dymek z krainą chodzi za myszą. Palec by go zasłonił, więc po dotknięciu krainę mówi sama tabliczka. */
const mysz = ref<{x: number; y: number; lewo: boolean; nizej: boolean} | null>(null)
const dymek = computed(() => (mysz.value && pod.value ? kraina(pod.value) : null))
/** Znacznik staje na wskazanym polu, więc bez myszy wystarczy wybrać miejscowość z listy pod mapą */
function postaw(): void {
  const {x, y} = wskazane.value ?? mojeMiejsce()
  postawZnacznik(x, y)
  wskazane.value = miejsce.value = null
  brudne = true
}
function zdejmij(): void {
  if (trop.nawigacja) zakoncz()
  else zdejmijZnacznik()
  brudne = true
}
function pokazuj(): void {
  profile.znacznik = !profile.znacznik
  oglosZnacznik()
  toast(profile.znacznik ? tr('Znajomi widzą twój znacznik') : tr('Znacznik widzisz już tylko ty'))
}
/** Za sterem mapa pokazuje jeszcze, dokąd ten statek nie wpłynie */
const zaSterem = computed(() => {
  const s = ster.statek?.helm ? world.statki.get(ster.statek.id) : undefined
  return s ? statekType(s.info.type) : null
})
let pojazdy: TrainSummary[] = []
let pociagi: TrainSummary[] = []
let petla = 0
let zegar = 0
let ostatnio = 0
let brudne = true
let dopasowane = wskazano !== null

function rysujLinie(ctx: CanvasRenderingContext2D): void {
  rysujLiniePromow(ctx, kadr, pojazdy)
  rysujLinieAutobusow(ctx, kadr, pociagi)
}

function klatka(teraz: number): void {
  petla = requestAnimationFrame(klatka)
  const c = plotno.value
  // Bez ruchu ręką wystarczy osiem razy na sekundę: tyle trzeba jadącym pociągom
  if (!c || (!brudne && teraz - ostatnio < 120)) return
  ostatnio = teraz
  kadr.px = Math.min(2, devicePixelRatio || 1)
  kadr.w = c.clientWidth
  kadr.h = c.clientHeight
  if (!kadr.w || !kadr.h) return
  if (!dopasowane) {
    dopasowane = true
    dopasuj()
  }
  const w = Math.round(kadr.w * kadr.px)
  const h = Math.round(kadr.h * kadr.px)
  if (c.width !== w || c.height !== h) {
    c.width = w
    c.height = h
  }
  const ctx = c.getContext('2d')!
  brudne = atlas.rysuj(ctx, kadr)
  if (zaSterem.value && rysujPlycizny(ctx, kadr, zaSterem.value)) brudne = true
  rysujZnaki(ctx, kadr, {nazwy: true, pociagi, wskazane: wskazane.value, linie: () => rysujLinie(ctx)})
  rysujSklepy(ctx, kadr)
  rysujZywioly(ctx, kadr)
  rysujMisje(ctx, kadr, 11)
  rysujTrase(ctx, kadr)
  podpisyPociagow(ctx, kadr, pociagi, pod.value ?? wskazane.value)
  if (statki.value) rysujStatki(ctx, kadr, statki.value)
  rysujZnacznikiZnajomych(ctx, kadr)
  rysujZnajomych(ctx, kadr)
  rysujZnacznik(ctx, kadr)
}

const spis = async (): Promise<void> => {
  const spis = await mojePociagi()
  if (!spis) return
  pojazdy = spis
  // Statki rysuje flotylla, każdy w swoim kolorze, a pojazdów z garażu nie ma w świecie
  pociagi = spis.filter(p => p.statek === undefined && !p.garaz)
}
onMounted(() => {
  petla = requestAnimationFrame(klatka)
  zegar = window.setInterval(spis, 5000)
  void spis()
  void odswiezSklepy()
})
onBeforeUnmount(() => {
  cancelAnimationFrame(petla)
  clearInterval(zegar)
})

// --- Przesuwanie, zbliżanie i dotknięcie ---

const reka = przesuwanie(plotno, kadr, {
  min: MIN,
  maks: MAKS,
  ruszono: () => (brudne = true),
  stuk: (px, py) => {
    const kto = znajomyPod(kadr, px, py)
    const trafiony = sklepPod(kadr, px, py)
    if (kto) pokaz(kto.at!.x, kto.at!.y, {nazwa: kto.name, rozmiar: 0, znajomy: kto.id})
    else if (trafiony) pokaz(trafiony.x, trafiony.y, zeSklepu(trafiony))
    else pokaz(...naSwiat(kadr, px, py))
  }
})
const {zbliz} = reka
function ruch(e: PointerEvent): void {
  const {x, y} = reka.lokalnie(e)
  const [wx, wy] = naSwiat(kadr, x, y)
  pod.value = {x: wx, y: wy}
  mysz.value = e.pointerType === 'mouse' ? {x, y, lewo: x > kadr.w / 2, nizej: y < 56} : null
  reka.ruch(e)
}
function gora(e: PointerEvent): void {
  // Palec po oderwaniu niczego już nie wskazuje, a mysz wisi dalej nad mapą
  if (e.pointerType !== 'mouse') pod.value = null
  reka.gora(e)
}
function pokaz(x: number, y: number, co: Miejsce | null = null): void {
  wskazane.value = {x, y}
  miejsce.value = co
  brudne = true
  // Biała plama na mapie sama mówi, że tam jeszcze nikogo nie było
  if (world.explored.has(chunkAt(x, y))) actions.lookAt(x, y)
}
function idz(x: number, y: number, co: Miejsce | null = null): void {
  Object.assign(kadr, {x, y, skala: Math.max(kadr.skala, 1.2)})
  pokaz(x, y, co)
}
function doMnie(): void {
  Object.assign(kadr, mojeMiejsce())
  wskazane.value = miejsce.value = null
  brudne = true
}

/** Lista najbliższych miast: dla klawiatury i pada to jedyna droga po mapie, a dla reszty skrót */
const miasta = computed(() => {
  const tu = mojeMiejsce()
  return [...world.towns.values()]
    .map(t => ({t, d: Math.hypot(t.x - tu.x, t.y - tu.y)}))
    .sort((a, b) => a.d - b.d)
    .slice(0, 14)
})
const sklepy = computed(() => {
  const tu = mojeMiejsce()
  return obok.value?.flatMap(({co, znane: [s]}) => (s ? [{co, sklep: s, d: Math.hypot(s.x - tu.x, s.y - tu.y)}] : [])) ?? []
})
</script>

<template>
  <Arkusz
    :tytul="tr('Mapa')"
    :podtytul="tr('{n} {n|ułożona płytka|ułożone płytki|ułożonych płytek}, reszta czeka na odkrycie', {n: world.explored.size})"
    szeroki
    class="mapa"
  >
    <template #gora>
      <div class="arkusz-mapy">
        <canvas
          ref="plotno"
          @pointerdown="reka.dol"
          @pointermove="ruch"
          @pointerup="gora"
          @pointercancel="gora"
          @pointerleave="pod = null"
          @wheel.prevent="reka.kolko"
        />
        <span
          v-if="dymek && mysz"
          class="dymek kraina szklo"
          :class="{lewo: mysz.lewo, nizej: mysz.nizej}"
          :style="{'--kraina': dymek.kolor, left: `${mysz.x}px`, top: `${mysz.y}px`}"
          aria-hidden="true"
          >{{ dymek.nazwa }}</span
        >
        <Szukaj class="szukaj" nawiguj @wybor="znaleziono" @nawiguj="prowadzDo" />
        <div class="odczyt szklo">
          <b v-if="miejsce">{{ miejsce.nazwa }}</b>
          <template v-else>
            <b class="liczba">{{ coords(odczyt.x, odczyt.y) }}</b>
            <small>{{ pod ? tr('pod wskaźnikiem') : wskazane ? tr('wskazane pole') : tr('tu stoisz') }}</small>
          </template>
          <span class="kraina" :style="{'--kraina': tutaj?.kolor}">{{ tutaj?.nazwa ?? tr('Jeszcze nieodkryte') }}</span>
          <span class="rzad">
            <button v-if="cel" type="button" class="guzik nawiguj" @click="jedz"><Ikona znak="strzalka" /> {{ tr('Nawiguj') }}</button>
            <button v-else-if="trop.nawigacja" type="button" class="guzik" @click="zdejmij">
              <Ikona znak="zamknij" /> {{ tr('Zakończ nawigację') }}
            </button>
            <button v-if="moznaTaxi" type="button" class="guzik taxi" :title="tr('Zamów taksówkę')" @click="zamowTaxi">
              <Ikona znak="taxi" /> {{ tr('Taxi', undefined, 'aplikacja w telefonie') }}
            </button>
            <button
              v-if="wskazane && miejsce?.znajomy"
              type="button"
              class="guzik"
              :title="tr('Patrz na żywo')"
              @click="patrz(miejsce.znajomy)"
            >
              <Ikona znak="oko" /> {{ tr('Patrz') }}
            </button>
            <button
              v-else
              type="button"
              class="guzik"
              :aria-label="tr('Postaw znacznik')"
              :title="tr('Postaw znacznik')"
              @click="postaw"
            >
              <Ikona znak="cel" /> <template v-if="!cel && !trop.nawigacja">{{ tr('Postaw znacznik') }}</template>
            </button>
            <button
              v-if="trop.znacznik && !trop.nawigacja"
              type="button"
              class="guzik"
              :aria-label="tr('Zdejmij znacznik')"
              :title="tr('Zdejmij znacznik')"
              @click="zdejmij"
            >
              <Ikona znak="kosz" />
            </button>
            <button
              type="button"
              class="guzik"
              :aria-label="tr('Kopiuj współrzędne')"
              :title="tr('Kopiuj współrzędne')"
              @click="kopiuj((wskazane ?? odczyt).x, (wskazane ?? odczyt).y)"
            >
              <Ikona znak="kopiuj" />
            </button>
            <button
              v-if="phone.state?.friends.length"
              type="button"
              class="guzik"
              :class="{pelny: profile.znacznik}"
              :aria-pressed="profile.znacznik"
              :aria-label="tr('Znajomi widzą mój znacznik')"
              :title="tr('Znajomi widzą mój znacznik')"
              @click="pokazuj"
            >
              <Ikona znak="ludzie" />
            </button>
          </span>
          <UnikajOplat v-if="cel || trop.nawigacja" class="oplaty" />
        </div>
        <p v-if="zaSterem" class="plytko szklo">{{ tr('W czerwone kreski: za płytko dla {co}', {co: tr(zaSterem.name)}) }}</p>
        <div class="lupa">
          <button type="button" :aria-label="tr('Przybliż')" @click="zbliz(1.6)"><Ikona znak="plus" /></button>
          <button type="button" :aria-label="tr('Oddal')" @click="zbliz(1 / 1.6)"><Ikona znak="minus" /></button>
          <button type="button" :aria-label="tr('Pokaż, gdzie jestem')" data-start @click="doMnie"><Ikona znak="strzalka" /></button>
        </div>
      </div>
      <nav v-if="sklepy.length" class="miasta sklepy" :aria-label="tr('Sklepy w okolicy')">
        <button
          v-for="{co, sklep, d} in sklepy"
          :key="co"
          type="button"
          :aria-pressed="miejsce?.id === sklep.id"
          :style="{'--kolor': RODZAJE[co].kolor}"
          @click="idz(sklep.x, sklep.y, zeSklepu(sklep))"
        >
          <Ikona :znak="RODZAJE[co].ikona" /> {{ RODZAJE[co].nazwa }} <small class="liczba">{{ odleglosc(d) }}</small>
        </button>
      </nav>
      <nav v-if="miasta.length" class="miasta" :aria-label="tr('Najbliższe miejscowości')">
        <button v-for="{t, d} in miasta" :key="t.id" type="button" @click="idz(t.x, t.y, {nazwa: t.name, rozmiar: 0})">
          {{ t.name }} <small class="liczba">{{ odleglosc(d) }}</small>
        </button>
      </nav>
    </template>
  </Arkusz>
</template>

<style scoped>
.arkusz-mapy {
  position: relative;
  flex: 1;
  min-height: 0;
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background: #17294d;
  cursor: var(--mysz-chwyt);
  touch-action: none;
}

canvas:active {
  cursor: var(--mysz-trzyma);
}

.odczyt {
  --faza: 12px;
  position: absolute;
  bottom: 14px;
  left: 12px;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 9px;
  max-width: min(330px, 100% - 86px);
  padding: 9px 12px 7px 14px;
  pointer-events: none;
}

.szukaj {
  position: absolute;
  z-index: 2;
  top: 12px;
  left: 12px;
  width: min(330px, 100% - 24px);
}

.plytko {
  --faza: 9px;
  position: absolute;
  top: 70px;
  left: 12px;
  padding: 8px 14px;
  font: 700 19px/1.1 var(--napis);
  pointer-events: none;
}

.odczyt b {
  font: 800 27px/1 var(--napis);
}

.odczyt small {
  font: 640 18px/1 var(--napis);
  opacity: 0.85;
}

/* Kwadrat w kolorze ziemi z mapy, więc nazwa jest zarazem legendą */
.kraina {
  display: flex;
  align-items: center;
  gap: 7px;
  font: 740 20px/1 var(--napis);
  white-space: nowrap;
}

.kraina::before {
  flex: none;
  width: 14px;
  height: 14px;
  border: 2px solid #fff4d9;
  border-radius: 4px;
  corner-shape: bevel;
  background: var(--kraina, #17294d);
  content: '';
}

.odczyt .kraina {
  flex-basis: 100%;
  margin-top: 3px;
}

.dymek {
  --faza: 7px;
  position: absolute;
  z-index: 1;
  padding: 6px 11px 7px 9px;
  pointer-events: none;
  translate: var(--w-bok, 16px) var(--w-pion, -130%);
}

.dymek.lewo {
  --w-bok: calc(-100% - 12px);
}

.dymek.nizej {
  --w-pion: 22px;
}

.odczyt .rzad {
  flex-basis: 100%;
  gap: 5px 7px;
  margin-top: 5px;
}

.odczyt .nawiguj {
  --lico: var(--zolty);
  --bok: var(--zolty-c);
  color: var(--druk);
}

.odczyt .taxi {
  --lico: #24262f;
  --bok: #0f1015;
  color: #ffcb3d;
}

.odczyt .oplaty {
  max-width: 230px;
  pointer-events: auto;
}

.odczyt .guzik {
  --ikona: 19px;
  padding-inline: 12px;
  white-space: nowrap;
}

.lupa {
  position: absolute;
  right: 12px;
  bottom: 14px;
  display: grid;
  gap: 8px;
}

.lupa button {
  --ikona: 21px;
  display: grid;
  place-items: center;
  width: 48px;
  height: 46px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  color: var(--granat);
  box-shadow:
    0 4px 0 #b3bfd4,
    var(--cien);
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.1s;
}

.lupa button:hover {
  translate: 0 -1px;
}

.lupa button:active {
  translate: 0 3px;
  box-shadow: 0 1px 0 #b3bfd4;
}

/* Zielone tablice jak przy drodze: ta sama miejscowość wygląda tak samo na mapie i w spisie */
.miasta {
  display: flex;
  flex: none;
  gap: 8px;
  overflow-x: auto;
  padding: 10px 16px 14px;
  background: var(--papier-c);
  scrollbar-width: none;
}

.miasta button {
  flex: none;
  min-height: 44px;
  padding: 4px 13px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: #2b8056;
  color: #fff;
  box-shadow: 0 4px 0 #134a30;
  font: 740 21px/1 var(--napis);
  transition: translate 0.35s var(--sprezyna);
}

/* Ten sam kolor i znak co na mapie, więc rząd jest zarazem legendą */
.sklepy {
  padding-bottom: 4px;
}

.sklepy button {
  --ikona: 19px;
  display: flex;
  align-items: center;
  gap: 7px;
  background: var(--kolor);
  box-shadow: 0 4px 0 color-mix(in srgb, var(--kolor), #0a1226 45%);
}

.sklepy button[aria-pressed='true'] {
  outline: 3px solid var(--zolty);
  outline-offset: -3px;
}

.miasta.sklepy small {
  color: #fff;
}

.miasta button:hover {
  translate: 0 -2px;
}

.miasta button:active {
  translate: 0 3px;
}

.miasta small {
  margin-left: 3px;
  color: #cdeedb;
  font: 620 18px/1 var(--napis);
}

.mapa :deep(.tresc) {
  display: none;
}
</style>
