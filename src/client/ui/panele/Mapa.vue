<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef} from 'vue'
import {CHUNK, chunkAt, chunkOf, clamp, LIMIT} from '../../../shared/geo.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {TrainSummary} from '../../../shared/protocol.ts'
import {actions, phone, toast} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import {atlas, type Kadr, naSwiat, rysujZnaki} from '../mapa.ts'
import {rysujMisje} from '../misje.ts'
import {mojeStatki, rysujStatki} from '../flotylla.ts'
import {coords} from '../../../shared/wspolrzedne.ts'
import {profile} from '../../profile.ts'
import {kopiuj, oglosZnacznik, postawZnacznik, trop, zdejmijZnacznik} from '../../trop.ts'
import {mojeMiejsce, mojePociagi} from '../pamiec.ts'
import {type Cel, nazwaCelu, prowadz} from '../drogowskaz.ts'
import {obok, odswiezSklepy, RODZAJE, rysujSklepy, sklepPod} from '../sklepyObok.ts'
import {odleglosc} from '../slowa.ts'
import {rysujZnacznik, rysujZnacznikiZnajomych} from '../znacznik.ts'
import {rysujZnajomych} from '../znajomi.ts'

const MIN = 0.25
const MAKS = 9

const plotno = ref<HTMLCanvasElement>()
const kadr: Kadr = {...mojeMiejsce(), skala: 1.6, w: 0, h: 0, px: 1}
/** Na początek widać wszystko, co odkryte w okolicy, ale nie z tak wysoka, żeby zginęły nazwy */
function dopasuj(): void {
  let zasieg = CHUNK * 1.5
  for (const {x: cx, y: cy} of [...world.explored].map(chunkOf)) {
    const d = Math.max(Math.abs((cx + 0.5) * CHUNK - kadr.x), Math.abs((cy + 0.5) * CHUNK - kadr.y)) + CHUNK / 2
    if (d < CHUNK * 9) zasieg = Math.max(zasieg, d)
  }
  kadr.skala = clamp(Math.min(kadr.w, kadr.h) / 2 / (zasieg * 1.08), 1.2, 5)
}

const wskazane = ref<{x: number; y: number} | null>(null)
/** Wskazany sklep: tabliczka mówi, co to, i ma „Prowadź” zamiast znacznika */
const sklep = shallowRef<Cel | null>(null)
const {statki} = mojeStatki(5000)
/** Pole pod wskaźnikiem albo palcem */
const pod = ref<{x: number; y: number} | null>(null)
/** Co pokazuje tabliczka: najpierw to, co pod palcem, potem wskazane pole, a na końcu miejsce, w którym stoję */
const odczyt = computed(() => pod.value ?? wskazane.value ?? mojeMiejsce())
/** Znacznik staje na wskazanym polu, więc bez myszy wystarczy wybrać miejscowość z listy pod mapą */
function postaw(): void {
  const {x, y} = wskazane.value ?? mojeMiejsce()
  postawZnacznik(x, y)
  wskazane.value = null
  brudne = true
}
function zdejmij(): void {
  zdejmijZnacznik()
  brudne = true
}
function pokazuj(): void {
  profile.znacznik = !profile.znacznik
  oglosZnacznik()
  toast(profile.znacznik ? tr('Znajomi widzą twój znacznik') : tr('Znacznik widzisz już tylko ty'))
}
let pociagi: TrainSummary[] = []
let petla = 0
let zegar = 0
let ostatnio = 0
let brudne = true
let dopasowane = false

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
  rysujZnaki(ctx, kadr, {nazwy: true, pociagi, wskazane: wskazane.value})
  rysujSklepy(ctx, kadr)
  rysujMisje(ctx, kadr, 11)
  if (statki.value) rysujStatki(ctx, kadr, statki.value)
  rysujZnacznikiZnajomych(ctx, kadr)
  rysujZnajomych(ctx, kadr)
  rysujZnacznik(ctx, kadr)
}

const spis = async (): Promise<void> => {
  pociagi = (await mojePociagi()) ?? pociagi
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

const palce = new Map<number, {x: number; y: number}>()
let przejechane = 0
let rozstaw = 0

const lokalnie = (e: MouseEvent): {x: number; y: number} => {
  const r = plotno.value!.getBoundingClientRect()
  return {x: e.clientX - r.left, y: e.clientY - r.top}
}
/** Zbliża tak, żeby punkt pod kursorem został na swoim miejscu */
function zbliz(razy: number, x = kadr.w / 2, y = kadr.h / 2): void {
  const [wx, wy] = naSwiat(kadr, x, y)
  kadr.skala = clamp(kadr.skala * razy, MIN, MAKS)
  const [nx, ny] = naSwiat(kadr, x, y)
  przesun(wx - nx, wy - ny)
}
function przesun(dx: number, dy: number): void {
  kadr.x = clamp(kadr.x + dx, -LIMIT, LIMIT)
  kadr.y = clamp(kadr.y + dy, -LIMIT, LIMIT)
  brudne = true
}
function dol(e: PointerEvent): void {
  plotno.value!.setPointerCapture(e.pointerId)
  palce.set(e.pointerId, lokalnie(e))
  if (palce.size === 1) przejechane = 0
  rozstaw = 0
}
function ruch(e: PointerEvent): void {
  const nowy = lokalnie(e)
  const [wx, wy] = naSwiat(kadr, nowy.x, nowy.y)
  pod.value = {x: wx, y: wy}
  const stary = palce.get(e.pointerId)
  if (!stary) return
  palce.set(e.pointerId, nowy)
  przejechane += Math.hypot(nowy.x - stary.x, nowy.y - stary.y)
  przesun(-(nowy.x - stary.x) / kadr.skala / palce.size, -(nowy.y - stary.y) / kadr.skala / palce.size)
  if (palce.size === 2) {
    const [a, b] = [...palce.values()] as [{x: number; y: number}, {x: number; y: number}]
    const teraz = Math.hypot(a.x - b.x, a.y - b.y)
    if (rozstaw) zbliz(teraz / rozstaw, (a.x + b.x) / 2, (a.y + b.y) / 2)
    rozstaw = teraz
  }
}
function gora(e: PointerEvent): void {
  const byl = palce.delete(e.pointerId)
  rozstaw = 0
  // Palec po oderwaniu niczego już nie wskazuje, a mysz wisi dalej nad mapą
  if (e.pointerType !== 'mouse') pod.value = null
  if (!byl || palce.size || przejechane > 8 || e.type === 'pointercancel') return
  const {x, y} = lokalnie(e)
  const trafiony = sklepPod(kadr, x, y)
  const [wx, wy] = trafiony ? [trafiony.x, trafiony.y] : naSwiat(kadr, x, y)
  pokaz(wx, wy, trafiony)
}
function pokaz(x: number, y: number, co: Cel | null = null): void {
  wskazane.value = {x, y}
  sklep.value = co
  brudne = true
  // Biała plama na mapie sama mówi, że tam jeszcze nikogo nie było
  if (world.explored.has(chunkAt(x, y))) actions.lookAt(x, y)
}
function idz(x: number, y: number, co: Cel | null = null): void {
  Object.assign(kadr, {x, y, skala: Math.max(kadr.skala, 1.2)})
  pokaz(x, y, co)
}
function doMnie(): void {
  Object.assign(kadr, mojeMiejsce())
  wskazane.value = sklep.value = null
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
  return obok.value?.flatMap(({co, znane: [cel]}) => (cel ? [{co, cel, d: Math.hypot(cel.x - tu.x, cel.y - tu.y)}] : [])) ?? []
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
          @pointerdown="dol"
          @pointermove="ruch"
          @pointerup="gora"
          @pointercancel="gora"
          @pointerleave="pod = null"
          @wheel.prevent="e => zbliz(Math.exp(-e.deltaY * 0.0016), lokalnie(e).x, lokalnie(e).y)"
        />
        <div class="odczyt szklo">
          <b v-if="sklep">{{ nazwaCelu(sklep) }}</b>
          <template v-else>
            <b class="liczba">{{ coords(odczyt.x, odczyt.y) }}</b>
            <small>{{ pod ? tr('pod wskaźnikiem') : wskazane ? tr('wskazane pole') : tr('tu stoisz') }}</small>
          </template>
          <span class="rzad">
            <button v-if="sklep" type="button" class="guzik pelny" @click="prowadz(sklep)">
              <Ikona znak="mapa" /> {{ tr('Prowadź') }}
            </button>
            <button v-else type="button" class="guzik" @click="postaw"><Ikona znak="cel" /> {{ tr('Postaw znacznik') }}</button>
            <button
              v-if="trop.znacznik"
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
        </div>
        <div class="lupa">
          <button type="button" :aria-label="tr('Przybliż')" @click="zbliz(1.6)"><Ikona znak="plus" /></button>
          <button type="button" :aria-label="tr('Oddal')" @click="zbliz(1 / 1.6)"><Ikona znak="minus" /></button>
          <button type="button" :aria-label="tr('Pokaż, gdzie jestem')" data-start @click="doMnie"><Ikona znak="strzalka" /></button>
        </div>
      </div>
      <nav v-if="sklepy.length" class="miasta sklepy" :aria-label="tr('Sklepy w okolicy')">
        <button
          v-for="{co, cel, d} in sklepy"
          :key="co"
          type="button"
          :aria-pressed="sklep?.id === cel.id"
          :style="{'--kolor': RODZAJE[co].kolor}"
          @click="idz(cel.x, cel.y, cel)"
        >
          <Ikona :znak="RODZAJE[co].ikona" /> {{ RODZAJE[co].nazwa }} <small class="liczba">{{ odleglosc(d) }}</small>
        </button>
      </nav>
      <nav v-if="miasta.length" class="miasta" :aria-label="tr('Najbliższe miejscowości')">
        <button v-for="{t, d} in miasta" :key="t.id" type="button" @click="idz(t.x, t.y)">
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
  cursor: grab;
  touch-action: none;
}

canvas:active {
  cursor: grabbing;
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

.odczyt b {
  font: 800 27px/1 var(--napis);
}

.odczyt small {
  font: 640 18px/1 var(--napis);
  opacity: 0.85;
}

.odczyt .rzad {
  flex-basis: 100%;
  flex-wrap: nowrap;
  gap: 7px;
  margin-top: 5px;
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
