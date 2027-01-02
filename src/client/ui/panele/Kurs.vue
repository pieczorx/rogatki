<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue'
import {TOOL_LEVEL} from '../../../shared/balance.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../../../shared/catalog/types.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import {MIN_STOPS, type Tryb} from '../../../shared/kursy.ts'
import type {Powod, ReachStop} from '../../../shared/protocol.ts'
import type {Layer} from '../../../shared/rail.ts'
import type {Postoj} from '../../../shared/surowce.ts'
import {ui} from '../../state.ts'
import {world} from '../../world.ts'
import Bilet from '../Bilet.vue'
import {towarMalymi} from '../budynki.ts'
import Ikona from '../Ikona.vue'
import type {Edytor} from '../kurs.ts'
import type {PeronyKursu} from '../perony.ts'
import WyborToru from './WyborToru.vue'
import {pokazywanie} from '../miejsce.ts'
import Pewne from '../Pewne.vue'
import PowodPostoju from '../Powod.vue'
import {kwota, odleglosc} from '../slowa.ts'
import {mojeTowary, odswiezSurowce, surowce} from '../surowce.ts'
import OplatyKursu from '../OplatyKursu.vue'
import PostojTowaru from '../surowce/PostojTowaru.vue'

/**
 * Kurs krok po kroku: kto prowadzi, jak jeździ, przez co i dokąd jeszcze może. Mapa wisi wyżej i patrzy na ten sam `k`.
 * Nic tu nie wie, czy jedzie pociąg, autobus czy prom.
 */
const {k, maszynista, cena, powod, towar, layer, perony} = defineProps<{
  k: Edytor
  /** Po czym jedzie, gdy to pojazd szynowy: od tego zależy, co da się dobudować */
  layer?: Layer | undefined
  /** Pociąg: na którym torze staje tam, gdzie są dwa */
  perony?: PeronyKursu | undefined
  /** Za ile zatrudnia się tu, gdzie pojazd teraz stoi */
  cena: number
  /** Kto prowadzi; null, gdy nikt */
  maszynista: string | null
  /** Czemu nie da się teraz zatrudnić */
  powod?: string | undefined
  /** Tylko pojazd z ładownią: co robi z towarem na przystankach i co teraz wiezie */
  towar?: {postoje: Record<number, Postoj>; stops: readonly number[]; wiezie: readonly Goods[]} | undefined
}>()
const emit = defineEmits<{
  zapisz: [stops: number[], tryb: Tryb, auto: boolean]
  zwolnij: []
  postoj: [station: number, postoj: Postoj | null]
}>()

const kurs = k.kurs
const pokazMiejsce = pokazywanie()
const zapisz = (): void => emit('zapisz', [...kurs.value.stops], kurs.value.tryb, kurs.value.auto)
const brakuje = computed(() => MIN_STOPS - kurs.value.stops.length)
const TRYBY: readonly (readonly [Tryb, string, string])[] = [
  ['wahadlo', tr('Tam i z powrotem'), tr('Z ostatniego przystanku wraca po tych samych.')],
  ['petla', tr('W kółko'), tr('Z ostatniego przystanku wraca prosto na pierwszy.')]
]
const opisTrybu = computed(() => TRYBY.find(([id]) => id === kurs.value.tryb)![2])
/** Przystanek, który psuje kurs, tłumaczy się sam pod swoją nazwą, więc ogólne zdanie niżej byłoby drugi raz o tym samym */
const zly = (id: number): Powod | undefined => k.zle.value.get(id)
const przeszkadza = computed(() => kurs.value.stops.some(id => zly(id)))
/** Gra ułożyła to samo, co już jeździ */
const najlepszy = computed(() => !!k.wynik.value?.opis && !k.zmieniony.value)

// --- Towar na przystanku ---

/** Rozwinięty przystanek. Kto nie wozi towaru albo nie chce nic zmieniać, nigdy tego nie zobaczy. */
const otwarty = ref<number | null>(null)
/** Ustawienie należy do zapisanego kursu, więc przystanek ze szkicu jeszcze go nie ma */
const maPostoj = (id: number): boolean => !!towar?.stops.includes(id)
const postojSlownie = (id: number): string => {
  const p = towar?.postoje[id]
  if (!p) return ''
  return [
    ...(p.laduj ? [p.laduj.length ? tr('bierze: {co}', {co: p.laduj.map(towarMalymi).join(', ')}) : tr('nic nie bierze')] : []),
    ...(p.oprocz && !p.laduj ? [tr('bez: {co}', {co: p.oprocz.map(towarMalymi).join(', ')})] : []),
    ...(p.nieWyladowuj ? [tr('nie wyładowuje')] : []),
    ...(p.pelny ? [tr('czeka na pełne')] : [])
  ].join(', ')
}
/** Do wyboru jest to, co leży na tej rampie i co gracz naprawdę wozi, a nie trzydzieści towarów z katalogu */
const doWyboru = computed((): Goods[] => {
  if (!towar) return []
  const naRampie = otwarty.value === null ? {} : (world.stations.get(kurs.value.stops[otwarty.value]!)?.cargo ?? {})
  const moje = (surowce.value?.zaklady ?? []).flatMap(z => {
    const {makes, needs} = buildingType(z.type)
    return [...(makes ? [makes] : []), ...(needs ?? [])]
  })
  const wybrane = Object.values(towar.postoje).flatMap(p => p.laduj ?? p.oprocz ?? [])
  const lista = new Set<Goods>([...(Object.keys(naRampie) as Goods[]), ...wybrane, ...towar.wiezie, ...moje, ...mojeTowary().map(t => t.g)])
  return lista.size ? [...lista].slice(0, 14) : (Object.keys(GOODS) as Goods[]).slice(0, 6)
})
onMounted(() => towar && !surowce.value && void odswiezSurowce())

// --- Kolejność: przeciąganie albo podnieś i połóż ---

const lista = ref<HTMLElement>()
/** Podniesiony przystanek; `nad` to miejsce, w które spadnie */
const niesiony = ref<{z: number; nad: number; reka: boolean} | null>(null)
/** Po przeciągnięciu przeglądarka dokłada jeszcze kliknięcie w ten sam uchwyt */
let upuszczony = false

function chwyc(e: PointerEvent, i: number): void {
  upuszczony = false
  if (e.button || niesiony.value) return
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  niesiony.value = {z: i, nad: i, reka: true}
}
function niesie(e: PointerEvent): void {
  const co = niesiony.value
  if (!co?.reka || !lista.value) return
  // Długa lista przewija się sama, gdy przystanek dojeżdża do jej brzegu
  const okno = lista.value.closest('.przewijane')
  const brzeg = okno?.getBoundingClientRect()
  if (okno && brzeg) okno.scrollTop += e.clientY > brzeg.bottom - 44 ? 12 : e.clientY < brzeg.top + 44 ? -12 : 0
  const rzedy = [...lista.value.children]
  const pod = rzedy.findIndex(li => e.clientY < li.getBoundingClientRect().bottom)
  co.nad = pod < 0 ? rzedy.length - 1 : pod
}
function pusc(): void {
  const co = niesiony.value
  if (!co?.reka) return
  niesiony.value = null
  upuszczony = co.z !== co.nad
  if (upuszczony) k.przesun(co.z, co.nad)
}
/** Bez przeciągania, także z klawiatury i pada: pierwsze stuknięcie podnosi przystanek, a drugie wskazuje, gdzie go położyć */
function przeloz(i: number): void {
  if (upuszczony) return void (upuszczony = false)
  const co = niesiony.value
  niesiony.value = co ? null : {z: i, nad: i, reka: false}
  if (co) k.przesun(co.z, i)
}
watch(k.naMapie, () => (niesiony.value = null))
// Każda wiadomość o pociągu odświeża mapę, a rozwinięty przystanek ma się zwinąć dopiero, gdy zmieni się kolejność
watch(
  () => kurs.value.stops.join(),
  () => (otwarty.value = null)
)

// --- Dokąd jeszcze ---

const szukane = ref('')
const znalezione = ref<ReachStop[] | null>(null)
let pisanie = 0
watch(szukane, napis => {
  clearTimeout(pisanie)
  if (!napis.trim()) {
    znalezione.value = null
    return
  }
  // Dopiero gdy palce na chwilę staną, bo każde pytanie to szukanie drogi
  pisanie = window.setTimeout(async () => {
    const co = await k.zapytaj(napis)
    if (napis === szukane.value) znalezione.value = co?.stops ?? []
  }, 300)
})
const zasieg = k.zasieg
/** Tych z kursu nie ma po co proponować drugi raz, chyba że w pętli */
const dalsze = computed(() =>
  (znalezione.value ?? zasieg.value?.stops ?? []).filter(s => kurs.value.tryb === 'petla' || !kurs.value.stops.includes(s.id))
)
function dodaj(id: number): void {
  k.dodaj(id)
  szukane.value = ''
}
</script>

<template>
  <section class="sekcja">
    <h3>{{ maszynista ? tr('Prowadzi {kto}', {kto: maszynista}) : tr('Kto ma prowadzić?') }}</h3>
    <div v-if="k.wynik.value?.powod" class="odstep">
      <p class="uwaga"><Ikona znak="narzedzia" /> {{ say(k.wynik.value.powod.text) }}</p>
      <button type="button" class="guzik miejsce" @click="pokazMiejsce(k.wynik.value.powod)">
        <Ikona znak="oko" /> {{ tr('Pokaż to miejsce') }}
      </button>
    </div>
    <p v-else-if="najlepszy" class="odstep">{{ tr('To już najlepsza linia, jaką stąd widać.') }}</p>
    <p v-else-if="k.wynik.value" class="odstep">{{ k.wynik.value.opis }}</p>
    <p v-else-if="!kurs.stops.length" class="odstep">{{ tr('Stukaj w przystanki na mapie albo niech gra ułoży kurs sama.') }}</p>
    <PowodPostoju v-if="layer && zasieg?.ostrzezenie" class="odstep" :powod="zasieg.ostrzezenie" :layer="layer" />
    <p v-if="kurs.auto" class="cicho odstep">{{ tr('Gdy przedłużysz linię, nowe przystanki dopiszą się same.') }}</p>
    <OplatyKursu :oplaty="zasieg?.oplaty" />

    <template v-if="!maszynista">
      <Bilet
        :opis="tr('Zatrudnij i w drogę')"
        :cena="cena"
        :poziom="TOOL_LEVEL.maszynista"
        :powod="brakuje > 0 ? tr('wybierz jeszcze {n}', {n: brakuje}) : powod"
        data-start
        @kup="zapisz"
      />
      <div v-if="!kurs.auto" class="rzad pod">
        <button type="button" class="guzik" :disabled="k.uklada.value" @click="k.ulozSam">
          <Ikona znak="gwiazda" /> {{ tr('Ułóż sam') }}
        </button>
      </div>
    </template>
    <div v-else class="rzad">
      <template v-if="k.zmieniony.value">
        <button type="button" class="guzik pelny" :disabled="brakuje > 0" @click="zapisz">
          <Ikona znak="gotowe" /> {{ tr('Zapisz kurs') }}
        </button>
        <button type="button" class="guzik" @click="k.porzuc">{{ tr('Cofnij zmiany') }}</button>
      </template>
      <template v-else>
        <button type="button" class="guzik pelny" data-start :disabled="k.uklada.value" @click="k.ulozSam">
          <Ikona znak="gwiazda" /> {{ tr('Ułóż sam') }}
        </button>
        <Pewne
          :opis="tr('Zwolnij', undefined, 'maszynistę')"
          :pytanie="tr('Zwolnij: {kto}', {kto: maszynista})"
          ikona="wysiadz"
          @tak="emit('zwolnij')"
        />
      </template>
    </div>
  </section>

  <section v-if="kurs.stops.length" class="sekcja">
    <div class="wybor" role="group" :aria-label="tr('Jak jeździ')">
      <button v-for="[id, nazwa] in TRYBY" :key="id" type="button" :aria-pressed="kurs.tryb === id" @click="k.ustawTryb(id)">
        {{ nazwa }}
      </button>
    </div>
    <p class="cicho opis">{{ opisTrybu }}</p>
    <ol ref="lista" class="linia" :class="{petla: kurs.tryb === 'petla'}">
      <li
        v-for="(s, i) in kurs.stops"
        :key="`${i}-${s}`"
        :class="{
          teraz: i === k.teraz.value,
          zly: zly(s),
          niesiony: niesiony?.z === i,
          nad: niesiony && niesiony.nad === i && niesiony.z < i,
          przed: niesiony && niesiony.nad === i && niesiony.z > i
        }"
      >
        <span class="nr liczba">{{ i + 1 }}</span>
        <span class="nazwa">
          {{ k.nazwa(s) }}
          <small v-if="k.cudzy(s)" class="czyj">{{ tr('Należy do: {kto}', {kto: k.cudzy(s)!}) }}</small>
          <small v-if="maPostoj(s) && towar?.postoje[s]">{{ postojSlownie(s) }}</small>
        </span>
        <button
          v-if="maPostoj(s)"
          type="button"
          class="uchwyt towarowy"
          :aria-expanded="otwarty === i"
          :aria-label="tr('Towar na przystanku {nazwa}', {nazwa: k.nazwa(s)})"
          :title="tr('Co robi tu z towarem')"
          @click="otwarty = otwarty === i ? null : i"
        >
          <Ikona znak="towary" />
          <small>{{ tr('Towar') }}</small>
        </button>
        <WyborToru v-if="perony" :stacja="s" :perony="perony" :nazwa="k.nazwa(s)" />
        <button
          type="button"
          class="uchwyt"
          :aria-pressed="niesiony?.z === i"
          :aria-label="niesiony && niesiony.z !== i ? tr('Połóż tutaj') : tr('Przestaw: {nazwa}', {nazwa: k.nazwa(s)})"
          @pointerdown="chwyc($event, i)"
          @pointermove="niesie"
          @pointerup="pusc"
          @pointercancel="niesiony = null"
          @click="przeloz(i)"
        >
          <Ikona znak="menu" />
        </button>
        <button type="button" class="usun" :aria-label="tr('Usuń przystanek {nazwa}', {nazwa: k.nazwa(s)})" @click="k.usun(i)">
          <Ikona znak="zamknij" />
        </button>
        <div v-if="zly(s)" class="przeszkoda" role="status">
          <p>{{ say(zly(s)!.text) }}</p>
          <div class="rzad">
            <button type="button" class="guzik" @click="pokazMiejsce(zly(s)!)">
              <Ikona znak="oko" /> {{ tr('Pokaż to miejsce') }}
            </button>
            <button type="button" class="guzik" @click="k.usun(i)"><Ikona znak="kosz" /> {{ tr('Wyrzuć z kursu') }}</button>
          </div>
        </div>
        <PostojTowaru
          v-if="otwarty === i && maPostoj(s)"
          :postoj="towar?.postoje[s]"
          :towary="doWyboru"
          :nazwa="k.nazwa(s)"
          @ustaw="emit('postoj', s, $event)"
        />
      </li>
    </ol>
  </section>

  <section class="sekcja">
    <h3>{{ kurs.stops.length ? tr('Dodaj przystanek') : tr('Dokąd dojedzie') }}</h3>
    <p v-if="!zasieg" class="cicho">{{ tr('Sprawdzamy drogę…') }}</p>
    <template v-else>
      <div v-if="zasieg.why && !przeszkadza && !k.wynik.value?.powod" class="odstep">
        <p class="uwaga"><Ikona znak="narzedzia" /> {{ say(zasieg.why.text) }}</p>
        <button type="button" class="guzik miejsce" @click="pokazMiejsce(zasieg.why)">
          <Ikona znak="oko" /> {{ tr('Pokaż to miejsce') }}
        </button>
      </div>
      <template v-if="zasieg.more || szukane">
        <p class="cicho">{{ tr('Lista pokazuje tylko najbliższe przystanki. Dalszy wpisz z nazwy.') }}</p>
        <input
          v-model="szukane"
          class="pole odstep"
          maxlength="40"
          :placeholder="tr('Nazwa przystanku')"
          :aria-label="tr('Nazwa przystanku')"
          autocomplete="off"
          enterkeyhint="search"
          @keydown.stop
          @keydown.esc="szukane = ''"
        />
        <p v-if="znalezione && !znalezione.length" class="uwaga">{{ tr('Do przystanku o takiej nazwie stąd nie dojedzie') }}</p>
      </template>
      <p v-if="k.pelny.value" class="cicho">{{ tr('Więcej przystanków się nie zmieści. Nikt by tylu nie spamiętał.') }}</p>
      <p v-else-if="!dalsze.length && !zasieg.why && !szukane" class="cicho">{{ tr('Kurs ma już wszystko, dokąd stąd dojedzie.') }}</p>
      <button v-for="s in dalsze" :key="s.id" type="button" class="wiersz" :disabled="!k.mozeDojsc(s.id)" @click="dodaj(s.id)">
        <Ikona znak="plus" />
        <span class="rosnie">
          {{ s.name }}
          <small>
            <template v-if="s.owner !== ui.me?.id">{{ s.ownerName }} · </template>
            {{ tr('czeka {n}', {n: s.waiting}) }}
            <template v-if="s.pay"> · {{ tr('komplet da ok. {cena}', {cena: kwota(s.pay)}) }}</template>
            <template v-if="s.tory"> · {{ tr('za tory {cena}', {cena: kwota(s.tory)}) }}</template>
          </small>
        </span>
        <span class="cicho liczba">{{ odleglosc(s.far) }}</span>
      </button>
    </template>
  </section>
</template>

<style scoped>
.odstep {
  margin-bottom: 10px;
}

.pod {
  margin-top: 13px;
}

.opis {
  margin: 8px 2px 6px;
}

.guzik {
  --ikona: 20px;
}

/* Kurs jak schemat linii: kreska i przystanki */
.linia li {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  min-height: 48px;
  font: 700 23px/1 var(--napis);
}

.linia li::before {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 11px;
  width: 6px;
  background: var(--czerwien);
  content: '';
}

.linia li:first-child::before {
  top: 50%;
}

.linia li:last-child::before {
  bottom: 50%;
}

.linia li:only-child::before {
  display: none;
}

/* Pętla nie ma końców: kreska wychodzi poza pierwszy i ostatni przystanek */
.linia.petla li:not(:only-child)::before {
  top: 0;
  bottom: 0;
}

.uchwyt {
  --ikona: 18px;
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 46px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--szary);
  cursor: var(--mysz-chwyt);
  touch-action: none;
}

.uchwyt[aria-pressed='true'] {
  color: var(--czerwien);
}

.towarowy {
  --ikona: 20px;
  align-content: center;
  gap: 2px;
  width: 50px;
  color: var(--granat);
  cursor: var(--mysz-dlon);
  touch-action: manipulation;
}

.towarowy small {
  font: 680 15px/1 var(--napis);
}

.towarowy[aria-expanded='true'] {
  color: var(--czerwien);
}

.nr {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  min-width: 28px;
  height: 26px;
  padding: 0 4px;
  border: 3.5px solid var(--czerwien);
  border-radius: 8px;
  corner-shape: bevel;
  background: #fff;
  color: var(--druk);
  font: 790 17px/1 var(--napis);
}

.teraz .nr {
  border-color: var(--druk);
  background: var(--zolty);
}

.nazwa {
  flex: 1;
  min-width: 0;
  padding-left: 12px;
  overflow-wrap: anywhere;
}

.nazwa small {
  display: block;
  margin-top: 3px;
  color: var(--granat-j);
  font: 620 17px/1.1 var(--napis);
}

.nazwa .czyj {
  color: var(--szary);
}

.zly .nr {
  border-color: var(--czerwien-c);
  background: var(--czerwien);
  color: #fff;
}

/* Wcięta jak ustawienia towaru: od razu widać, którego przystanku dotyczy */
.przeszkoda {
  display: grid;
  flex-basis: 100%;
  gap: 9px;
  margin: 2px 0 12px 40px;
  padding: 10px 14px 14px;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fdeccb;
  font: 450 16px/1.3 var(--tekst);
}

.przeszkoda .rzad {
  gap: 8px;
}

.usun {
  --ikona: 14px;
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  background: none;
  color: var(--szary);
}

.usun:hover {
  color: var(--czerwien-c);
}

.niesiony {
  opacity: 0.55;
}

.niesiony .nr {
  background: var(--zolty);
}

.nad {
  box-shadow: 0 4px 0 var(--granat);
}

.przed {
  box-shadow: 0 -4px 0 var(--granat);
}

.miejsce {
  margin-top: 8px;
}

.wiersz {
  --ikona: 16px;
  min-height: 48px;
  font: 680 21px/1 var(--napis);
}

.wiersz small {
  display: block;
  margin-top: 4px;
  color: var(--szary);
  font: 600 17px/1.05 var(--napis);
}

.wiersz:disabled {
  color: var(--szary);
}

.rosnie {
  flex: 1;
}
</style>
