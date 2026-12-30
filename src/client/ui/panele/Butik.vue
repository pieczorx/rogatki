<script setup lang="ts">
import {computed, nextTick, onMounted, ref, shallowRef} from 'vue'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {type Brand, STYLE_MAREK, type StylMarki} from '../../../shared/catalog/marki.ts'
import {isWear, wearable} from '../../../shared/catalog/rzeczy.ts'
import {brandOf, type Garment, garment, zestawyW} from '../../../shared/catalog/ubrania.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {HumanLook, Slot, Wear} from '../../../shared/ludzie.ts'
import type {ShopDetails} from '../../../shared/protocol.ts'
import {goalSpot} from '../../doCelu.ts'
import {sendProfile} from '../../net.ts'
import {profile} from '../../profile.ts'
import {lookKey} from '../../render/chars/figure.ts'
import type {Trick} from '../../render/chars/moves.ts'
import {portrait} from '../../render/chars/portrait.ts'
import {act, openPanel, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Flaga from '../Flaga.vue'
import Ikona from '../Ikona.vue'
import Manekin from '../Manekin.vue'
import {DZIALY, dzialyZ, prowadzi, ruch, ubior, wDziale, WSZYSTKO, znaczki} from '../moda.ts'
import Obraz from '../Obraz.vue'
import {kwota} from '../slowa.ts'
import Ubranie from '../Ubranie.vue'
import {uklad} from '../uklad.ts'
import ZnakMarki from '../ZnakMarki.vue'

/** Sklep z ubraniami: wszystko, na co się patrzy, własna postać ma już na sobie. Płaci się dopiero przy wyjściu z kabiny. */
const props = defineProps<{id: number}>()

interface Towar {
  g: Garment
  cena: number
  marka: Brand | undefined
  znaki: ReturnType<typeof znaczki>
}
/** Kilka rzeczy naraz: gotowy zestaw albo to, co wypadło z kostki */
interface Komplet {
  id: string
  name: string
  joke: string
  items: readonly string[]
}

const sklep = shallowRef<ShopDetails | null>(null)
const typ = computed(() => (sklep.value ? buildingType(sklep.value.type) : null))

const towar = computed((): Towar[] =>
  (sklep.value?.items ?? [])
    .flatMap(({id, price}) => {
      const g = isWear(id) ? garment(id) : undefined
      return g ? [{g, cena: price, marka: brandOf(g), znaki: znaczki(g)}] : []
    })
    .toSorted((a, b) => a.cena - b.cena)
)
const zId = computed(() => new Map(towar.value.map(t => [t.g.id, t])))
const inneRzeczy = computed(() => (sklep.value?.items.length ?? 0) > towar.value.length)
/** Zestaw z rzeczą, której tu akurat nie ma, nie ma sensu */
const zestawy = computed((): Komplet[] =>
  zestawyW(sklep.value?.type ?? '')
    .filter(z => z.items.every(i => zId.value.has(i)))
    .map(z => ({...z, name: tr(z.name), joke: tr(z.joke)}))
)

const kasa = computed(() => ui.me?.money ?? 0)
const poziom = computed(() => ui.me?.level ?? 1)
const mam = (id: string): boolean => wearable(id, ui.me?.wardrobe ?? [])
const noszone = computed(() => new Set(Object.values(profile.look.wear)))
const cenaRazem = (ids: readonly string[]): number => ids.reduce((s, id) => s + (zId.value.get(id)?.cena ?? 0), 0)
const poziomRazem = (ids: readonly string[]): number => Math.max(1, ...ids.map(id => garment(id)?.level ?? 1))
const brakujace = (ids: readonly string[]): string[] => ids.filter(id => !mam(id))

async function wejdz(): Promise<void> {
  const wynik = await act({t: 'sklep', id: props.id})
  if (!wynik?.shop) {
    openPanel(null)
    return
  }
  sklep.value = wynik.shop
  // Kto przyszedł po pierwsze gacie, widzi półkę z gaciami i najtańsze na wierzchu, bo musi jeszcze starczyć na dach
  const gacie = goalSpot() === 'ciucholand' ? towar.value.find(t => t.g.slot === 'nogi') : undefined
  if (gacie) {
    dzial.value = DZIALY.find(d => d.slots.includes('nogi'))?.id ?? WSZYSTKO
    przymierz(gacie.g.id)
    return
  }
  // Na dzień dobry coś ładnego, czego jeszcze nie ma, ale za najwyżej pół portfela: jedno dotknięcie nie może go opróżnić
  const pierwsze = towar.value.findLast(t => !mam(t.g.id) && t.cena * 2 <= kasa.value && (t.g.level ?? 1) <= poziom.value) ?? towar.value[0]
  if (pierwsze) przymierz(pierwsze.g.id)
}
onMounted(wejdz)

// --- Półki ---

const dzial = ref(WSZYSTKO)
const marka = ref('')
const doIlu = ref(0)
const stacMnie = ref(false)
const CENY = [50, 500, 5000, 50_000] as const

const dzialy = computed(() =>
  dzialyZ(towar.value.map(t => t.g.id)).toSpliced(1, 0, ...(zestawy.value.length ? [{id: 'zestawy', nazwa: tr('Zestawy')}] : []))
)
/** Marki z tego sklepu poukładane stylami, jak piętra w galerii */
const marki = computed(() => {
  const tutaj = new Map(towar.value.flatMap(t => (t.marka ? [[t.marka.id, t.marka] as const] : [])))
  return (Object.keys(STYLE_MAREK) as StylMarki[]).flatMap(styl => {
    const lista = [...tutaj.values()].filter(m => m.styl === styl)
    return lista.length ? [{styl: tr(STYLE_MAREK[styl]), lista: lista.toSorted((a, b) => a.name.localeCompare(b.name))}] : []
  })
})
const przefiltrowane = computed(() =>
  towar.value.filter(
    t =>
      (!marka.value || t.marka?.id === marka.value) &&
      (!doIlu.value || t.cena <= doIlu.value) &&
      (!stacMnie.value || (t.cena <= kasa.value && (t.g.level ?? 1) <= poziom.value))
  )
)
const lista = computed(() => przefiltrowane.value.filter(t => wDziale(t.g.id, dzial.value)))
const listaZestawow = computed(() =>
  zestawy.value.filter(z => {
    const ile = cenaRazem(brakujace(z.items))
    return (!doIlu.value || ile <= doIlu.value) && (!stacMnie.value || (ile <= kasa.value && poziomRazem(z.items) <= poziom.value))
  })
)

function pokazMarke(id: string): void {
  marka.value = marka.value === id ? '' : id
  dzial.value = WSZYSTKO
}

// --- Przymierzalnia ---

const przymierzone = ref<readonly string[]>([])
const wybrane = ref<string | null>(null)
const komplet = shallowRef<Komplet | null>(null)
const jak = ref<Trick>('obrot')
const manekin = ref<InstanceType<typeof Manekin>>()

const wyglad = computed((): HumanLook => ({...profile.look, wear: ubior(profile.look.wear, przymierzone.value)}))
const rzecz = computed(() => (wybrane.value ? (zId.value.get(wybrane.value) ?? null) : null))

/** Zostaje tylko to, co po dołożeniu nowych rzeczy naprawdę widać: suknia zdejmuje przymierzane spodnie */
function dolicz(ids: readonly string[], start: Wear = profile.look.wear): void {
  const razem = [...przymierzone.value.filter(id => !ids.includes(id)), ...ids]
  const widac = new Set(Object.values(ubior(start, razem)))
  przymierzone.value = razem.filter(id => widac.has(id))
}

function przymierz(id: string): void {
  jak.value = ruch(garment(id))
  komplet.value = null
  if (wybrane.value === id && przymierzone.value.includes(id)) przymierzone.value = przymierzone.value.filter(i => i !== id)
  else dolicz([id])
  wybrane.value = id
}

function przymierzKomplet(k: Komplet): void {
  jak.value = 'taniec'
  wybrane.value = null
  komplet.value = k
  przymierzone.value = []
  dolicz(k.items)
}

function odwies(): void {
  jak.value = 'podskok'
  przymierzone.value = []
}

/** Cały strój z tego, co akurat widać na półkach i na co starczy: marka i cena z filtrów też się liczą */
function rzucKostka(): void {
  const los = (szansa: number): boolean => Math.random() < szansa
  const miejsca: Slot[] = [
    ...(los(0.35) ? (['calosc'] as const) : (['tors', 'nogi'] as const)),
    'stopy',
    ...(['glowa', 'wierzch', 'oczy', 'szyja', 'plecy', 'rece'] as const).filter((_, i) => los(0.75 - i * 0.1))
  ]
  let zostalo = kasa.value
  const items: string[] = []
  for (const slot of miejsca) {
    const pula = przefiltrowane.value.filter(
      t => t.g.slot === slot && (mam(t.g.id) || (t.cena <= zostalo && (t.g.level ?? 1) <= poziom.value))
    )
    const t = pula[Math.floor(Math.random() * pula.length)]
    if (!t) continue
    items.push(t.g.id)
    if (!mam(t.g.id)) zostalo -= t.cena
  }
  if (items.length) przymierzKomplet({id: 'kostka', name: tr('Strój z kostki'), joke: tr('Los tak chciał i to na niego się zwala.'), items})
}

// --- Kasa ---

const zajete = ref(false)
const polki = ref<HTMLElement>()

function zaloz(ids: readonly string[]): void {
  jak.value = 'taniec'
  profile.look = {...profile.look, wear: ubior(profile.look.wear, ids)}
  przymierzone.value = przymierzone.value.filter(id => !ids.includes(id))
  sendProfile()
}

/** Kupione od razu zostaje na sobie, bo po to się kupuje */
async function kup(ids: readonly string[]): Promise<void> {
  if (zajete.value) return
  zajete.value = true
  const jest = ids.filter(mam)
  for (const id of brakujace(ids)) {
    if (!(await act({t: 'kup', shop: props.id, item: id, count: 1}))) break
    jest.push(id)
  }
  zajete.value = false
  zaloz(ids.filter(id => jest.includes(id)))
  // Bilet właśnie zniknął spod pada, więc zaznaczenie wraca na wieszak, a nie na początek sklepu
  await nextTick()
  polki.value?.querySelector<HTMLElement>(komplet.value ? '[aria-pressed="true"]' : '.wybrane')?.focus({preventScroll: true})
}

const doZaplaty = computed(() => brakujace(komplet.value?.items ?? []))
/** Przymierzone po kawałku, więc da się to też wziąć jednym ruchem */
const wszystko = computed(() => {
  const ids = brakujace(przymierzone.value).filter(id => zId.value.has(id))
  return !komplet.value && ids.length > 1 ? ids : []
})

/** Zasłona w kabinie ma kolor sklepu */
const ZASLONY: Record<string, string> = {
  ciucholand: '#8a5a33',
  'na-wage': '#3f8a6a',
  skarpeciarnia: '#a5382f',
  klapkownia: '#2f6fb0',
  bazar: '#c8372d',
  militaria: '#55602f',
  berety: '#a5447a',
  sieciowka: '#2a2b33',
  przebieralnia: '#7a3f8a',
  'sport-kanapa': '#1d5fa0',
  bielizna: '#a03a5c',
  garnitury: '#2b3350',
  suknie: '#c06a86',
  atelier: '#26232e',
  outlet: '#c8372d',
  'luj-wita': '#5a3a26',
  'centrum-handlowe': '#7a4fa0'
}
const wysKafla = computed(() => (uklad.ciasno ? 84 : 104))
</script>

<template>
  <Arkusz
    :tytul="tr(typ?.name ?? 'Butik')"
    :podtytul="sklep ? prowadzi(sklep) : ''"
    szeroki
    class="butik"
    :style="{'--zaslona': ZASLONY[sklep?.type ?? ''] ?? '#8c3f5a'}"
  >
    <template #gora>
      <div class="kabina">
        <div class="zaslona">
          <Manekin ref="manekin" :look="wyglad" :ruch="jak" />
          <div class="obsluga">
            <button type="button" :aria-label="tr('Obróć')" :title="tr('Obróć')" @click="manekin?.obroc(Math.PI / 2)">
              <Ikona znak="zawroc" />
            </button>
            <button type="button" :aria-label="tr('Ubierz mnie losowo')" :title="tr('Ubierz mnie losowo')" @click="rzucKostka">
              <Ikona znak="kostka" />
            </button>
            <button
              v-if="przymierzone.length"
              type="button"
              :aria-label="tr('Odwieś wszystko')"
              :title="tr('Odwieś wszystko')"
              @click="odwies"
            >
              <Ikona znak="zamknij" />
            </button>
          </div>
        </div>

        <div v-if="komplet" class="metryczka">
          <h3>{{ komplet.name }}</h3>
          <p class="zart">{{ komplet.joke }}</p>
          <ul class="sklad">
            <li v-for="i in komplet.items" :key="i" :class="{mam: mam(i)}">{{ tr(garment(i)!.name) }}</li>
          </ul>
          <Bilet
            v-if="doZaplaty.length"
            :opis="tr('Kup i załóż')"
            :cena="cenaRazem(doZaplaty)"
            :poziom="poziomRazem(doZaplaty)"
            :czeka="zajete"
            data-start
            @kup="kup(komplet.items)"
          />
          <div v-else-if="komplet.items.every(i => noszone.has(i))" class="rzad">
            <span class="masz"><Ikona znak="gotowe" /> {{ tr('Masz na sobie') }}</span>
          </div>
          <button v-else type="button" class="guzik pelny" data-start @click="zaloz(komplet.items)">{{ tr('Załóż') }}</button>
        </div>

        <div v-else-if="rzecz" class="metryczka">
          <button
            v-if="rzecz.marka"
            type="button"
            class="marka"
            :aria-pressed="marka === rzecz.marka.id"
            :title="tr(rzecz.marka.joke)"
            @click="pokazMarke(rzecz.marka.id)"
          >
            <ZnakMarki :marka="rzecz.marka" />
            <span>
              <b>{{ tr(rzecz.marka.name) }} <Flaga :kraj="rzecz.marka.country" za /></b>
              <small>{{ tr(rzecz.marka.joke) }}</small>
            </span>
          </button>
          <h3>{{ tr(rzecz.g.name) }}</h3>
          <p v-if="rzecz.znaki.length" class="daje">
            <span v-for="z in rzecz.znaki" :key="z.znak" :class="z.znak"><Ikona :znak="z.znak" /> {{ z.opis }}</span>
          </p>
          <p class="zart">{{ tr(rzecz.g.joke) }}</p>
          <div v-if="mam(rzecz.g.id)" class="rzad">
            <span class="masz"><Ikona znak="gotowe" /> {{ noszone.has(rzecz.g.id) ? tr('Masz na sobie') : tr('To już masz') }}</span>
            <button v-if="!noszone.has(rzecz.g.id)" type="button" class="guzik pelny" data-start @click="zaloz([rzecz.g.id])">
              {{ tr('Załóż') }}
            </button>
          </div>
          <Bilet
            v-else
            :opis="tr('Kup i załóż')"
            :cena="rzecz.cena"
            :poziom="rzecz.g.level"
            :czeka="zajete"
            data-start
            data-krok="kup-ubranie"
            @kup="kup([rzecz.g.id])"
          />
          <Bilet
            v-if="wszystko.length"
            class="calosc"
            :opis="tr('Wszystko z kabiny: {n}', {n: wszystko.length})"
            :cena="cenaRazem(wszystko)"
            :poziom="poziomRazem(wszystko)"
            :czeka="zajete"
            @kup="kup(wszystko)"
          />
        </div>
      </div>
    </template>

    <div class="filtry">
      <div class="zakladki" role="tablist" data-zakladki :aria-label="tr('Działy')">
        <button
          v-for="d in dzialy"
          :key="d.id"
          type="button"
          role="tab"
          :data-karta="d.id"
          :aria-selected="dzial === d.id"
          @click="dzial = d.id"
        >
          {{ d.nazwa }}
        </button>
      </div>
      <div class="sito">
        <select v-if="dzial !== 'zestawy' && marki.length" v-model="marka" :aria-label="tr('Marka')">
          <option value="">{{ tr('Każda marka') }}</option>
          <optgroup v-for="p in marki" :key="p.styl" :label="p.styl">
            <option v-for="m in p.lista" :key="m.id" :value="m.id">{{ tr(m.name) }}</option>
          </optgroup>
        </select>
        <select v-model="doIlu" :aria-label="tr('Cena')">
          <option :value="0">{{ tr('Każda cena') }}</option>
          <option v-for="c in CENY" :key="c" :value="c">{{ tr('do {ile:zl}', {ile: c}) }}</option>
        </select>
        <button type="button" class="stac" :aria-pressed="stacMnie" @click="stacMnie = !stacMnie">{{ tr('Stać mnie') }}</button>
        <button v-if="inneRzeczy" type="button" class="stac" @click="openPanel({kind: 'kram', id: props.id})">
          {{ tr('Inne rzeczy') }}
        </button>
      </div>
    </div>

    <ul v-if="dzial === 'zestawy'" ref="polki" class="zestawy">
      <li v-for="z in listaZestawow" :key="z.id">
        <button type="button" :aria-pressed="komplet?.id === z.id" @click="przymierzKomplet(z)">
          <span class="kadr">
            <Obraz
              :klucz="`zestaw:${z.id}:${lookKey({...profile.look, wear: ubior({}, z.items)})}`"
              :ksztalt="() => portrait({...profile.look, wear: ubior({}, z.items)}, false)"
              widok="bok"
              :wys="uklad.ciasno ? 130 : 158"
              :szer="uklad.ciasno ? 96 : 118"
            />
          </span>
          <span class="nazwa">{{ z.name }}</span>
          <span v-if="!brakujace(z.items).length" class="metka ok"><Ikona znak="gotowe" /> {{ tr('Masz') }}</span>
          <span v-else class="metka liczba" :class="{brak: cenaRazem(brakujace(z.items)) > kasa}">{{
            kwota(cenaRazem(brakujace(z.items)))
          }}</span>
        </button>
      </li>
    </ul>
    <ul v-else ref="polki" class="wieszaki">
      <li v-for="t in lista" :key="t.g.id">
        <button
          type="button"
          :aria-pressed="przymierzone.includes(t.g.id)"
          :class="{mam: mam(t.g.id), zamkniete: (t.g.level ?? 1) > poziom, wybrane: wybrane === t.g.id}"
          @click="przymierz(t.g.id)"
        >
          <span class="kadr"><Ubranie :id="t.g.id" :wys="wysKafla" /></span>
          <span v-if="t.znaki.length" class="znaczki">
            <Ikona v-for="z in t.znaki" :key="z.znak" :znak="z.znak" :class="z.znak" :opis="z.opis" />
          </span>
          <span class="nazwa">{{ tr(t.g.name) }}</span>
          <span v-if="mam(t.g.id)" class="metka ok"><Ikona znak="gotowe" /> {{ tr('Masz') }}</span>
          <span v-else-if="(t.g.level ?? 1) > poziom" class="metka brak"
            ><Ikona znak="klodka" /> {{ tr('Poziom {n}', {n: t.g.level!}) }}</span
          >
          <span v-else class="metka liczba" :class="{brak: t.cena > kasa}">{{ kwota(t.cena) }}</span>
        </button>
      </li>
    </ul>
    <p v-if="sklep && !(dzial === 'zestawy' ? listaZestawow : lista).length" class="cicho pusto">
      {{ tr('Puste wieszaki. Poluzuj filtr albo poczekaj na dostawę.') }}
    </p>
  </Arkusz>
</template>

<style scoped>
.arkusz.butik.szeroki {
  width: min(1010px, 100vw - 360px);
}

/* Na dużym ekranie kabina stoi obok wieszaków, na telefonie nad nimi */
.butik :deep(.papier) {
  flex-direction: row;
}

.butik :deep(.tresc) {
  padding: 0 14px 10px;
}

.kabina {
  display: flex;
  flex: none;
  flex-direction: column;
  width: 308px;
  background: var(--papier-c);
}

/* Kabina: zasłona po bokach, lustro w środku i deski na podłodze */
.zaslona {
  position: relative;
  flex: 1 1 auto;
  min-height: 210px;
  background:
    linear-gradient(90deg, rgb(0 0 0 / 0.28), transparent 9%) 0 0 / 34px 100% repeat-x,
    linear-gradient(90deg, var(--zaslona) 0 44px, transparent 44px calc(100% - 44px), var(--zaslona) calc(100% - 44px)),
    linear-gradient(transparent calc(100% - 46px), #c98f4a calc(100% - 46px) calc(100% - 41px), #b0793a 0),
    #dcebee;
  background-size:
    22px 100%,
    100% 100%,
    100% 100%,
    100% 100%;
  background-clip: border-box;
}

/* Fałdy mają być tylko na zasłonie, więc środek kabiny przykrywa lustro */
.zaslona::before {
  position: absolute;
  inset: 0 44px 46px;
  background: linear-gradient(115deg, #e8f3f5 0 30%, #f7fbfc 30% 42%, #e1eef1 42% 62%, #eef6f8 62% 68%, #dcebee 68%);
  content: '';
}

.obsluga {
  position: absolute;
  top: 8px;
  right: 6px;
  display: grid;
  gap: 6px;
}

.obsluga button {
  --ikona: 21px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  color: var(--granat);
  box-shadow: 0 3px 0 rgb(27 35 56 / 0.35);
  transition: scale 0.35s var(--sprezyna);
}

.obsluga button:active {
  scale: 0.88;
}

.metryczka {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 12px 14px 16px;
  background: var(--biel);
}

.metryczka h3 {
  font: 800 27px/1 var(--napis);
  text-wrap: balance;
}

.marka {
  --znak: 36px;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 5px 9px 5px 6px;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  color: var(--druk);
  text-align: left;
}

.marka[aria-pressed='true'] {
  background: var(--zolty);
  box-shadow: 0 3px 0 var(--zolty-c);
}

.marka span {
  min-width: 0;
}

.marka b {
  display: block;
  font: 760 19px/1.05 var(--napis);
}

.marka small {
  display: block;
  color: #46506a;
  font: 560 14px/1.15 var(--tekst);
}

.daje {
  --ikona: 18px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  font: 700 18px/1.1 var(--napis);
}

.daje span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.slonce {
  color: #b4590a;
}

.deszcz {
  color: #1f69a8;
}

.zart {
  color: #46506a;
  font-size: 15.5px;
  line-height: 1.3;
}

.sklad {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.sklad li {
  padding: 4px 9px;
  border-radius: 6px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 2px 0 var(--linia);
  font: 660 16px/1 var(--napis);
}

.sklad .mam {
  background: #d5ecdc;
  box-shadow: none;
  color: var(--zielen-c);
}

.masz {
  --ikona: 16px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--zielen-c);
  font: 720 20px/1 var(--napis);
}

.calosc {
  min-height: 46px;
  font-size: 19px;
}

/* --- Wieszaki --- */

.filtry {
  position: sticky;
  z-index: 2;
  top: 0;
  margin: 0 -14px;
  padding: 0 14px 8px;
  background: var(--papier-c);
}

.zakladki {
  margin: 0 -6px;
}

.sito {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.sito select,
.stac {
  min-height: 44px;
  min-width: 0;
  padding: 4px 12px;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: #fff;
  color: var(--druk);
  box-shadow: 0 3px 0 var(--linia);
  font: 700 18px/1 var(--napis);
}

.sito select {
  flex: 1 1 130px;
}

.stac[aria-pressed='true'] {
  background: var(--zolty);
  box-shadow: 0 3px 0 var(--zolty-c);
}

.wieszaki,
.zestawy {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(126px, 1fr));
  gap: 12px 10px;
  padding: 14px 0 12px;
}

li > button {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  height: 100%;
  padding: 0 4px 8px;
  border: 0;
  border-radius: 12px;
  corner-shape: bevel;
  background: #fff;
  color: var(--druk);
  box-shadow: 0 4px 0 var(--linia);
  font: 680 17px/1.04 var(--napis);
  text-align: center;
  transition: translate 0.35s var(--sprezyna);
}

li > button:hover {
  translate: 0 -2px;
}

li > button[aria-pressed='true'] {
  background: #fff3cf;
  box-shadow:
    inset 0 0 0 3px var(--zolty),
    0 4px 0 var(--zolty-c);
}

li > button:focus-visible {
  outline: 4px solid var(--granat);
  outline-offset: -4px;
}

/* Drążek, na którym to wszystko wisi */
.kadr {
  display: grid;
  place-items: center;
  width: 100%;
  padding: 12px 0 2px;
  background: linear-gradient(#9aa4b3, #7c8797) 0 5px / 100% 4px no-repeat;
}

li > button:hover .kadr :deep(canvas) {
  animation: buja 0.7s ease-out;
}

@keyframes buja {
  30% {
    rotate: 4deg;
  }
  65% {
    rotate: -2.5deg;
  }
}

.zamkniete .kadr :deep(canvas) {
  filter: grayscale(0.85) opacity(0.6);
}

.znaczki {
  --ikona: 16px;
  position: absolute;
  top: 16px;
  right: 8px;
  display: grid;
  gap: 4px;
}

.nazwa {
  display: grid;
  flex: 1;
  place-items: center;
  padding: 3px 2px 6px;
  text-wrap: balance;
}

.metka {
  --ikona: 13px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px 3px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--karton);
  box-shadow: 0 2px 0 var(--karton-c);
  font: 740 18px/1 var(--napis);
}

.metka.brak {
  background: #e6dfcd;
  box-shadow: 0 2px 0 #c6bca3;
  color: var(--szary);
}

.metka.ok {
  background: #d5ecdc;
  box-shadow: none;
  color: var(--zielen-c);
}

.pusto {
  padding: 18px 4px;
}

/* --- Telefon --- */

.ciasno .arkusz.butik.szeroki {
  width: auto;
  height: 88dvh;
  max-height: 88dvh;
}

.ciasno .butik :deep(.papier) {
  flex-direction: column;
}

.ciasno .kabina {
  flex-direction: row;
  width: auto;
}

.ciasno .zaslona {
  flex: 0 0 152px;
  min-height: 236px;
  background:
    linear-gradient(90deg, rgb(0 0 0 / 0.28), transparent 60%) 0 0 / 7px 100% repeat-x,
    linear-gradient(90deg, var(--zaslona) 0 14px, transparent 14px calc(100% - 14px), var(--zaslona) calc(100% - 14px)),
    linear-gradient(transparent calc(100% - 30px), #c98f4a calc(100% - 30px) calc(100% - 26px), #b0793a 0),
    #dcebee;
}

.ciasno .zaslona::before {
  inset: 0 14px 30px;
}

.ciasno .zaslona :deep(.manekin) {
  bottom: 46px;
}

.ciasno .obsluga {
  right: auto;
  bottom: 6px;
  left: 0;
  top: auto;
  grid-auto-flow: column;
  justify-content: center;
  width: 100%;
  gap: 4px;
}

.ciasno .metryczka {
  flex: 1;
  justify-content: center;
  gap: 6px;
  padding: 8px 10px 12px;
}

.ciasno .metryczka h3 {
  font-size: 22px;
}

.ciasno .marka {
  --znak: 28px;
}

.ciasno .marka small,
.ciasno .sklad {
  display: none;
}

.ciasno .zart {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  font-size: 14.5px;
}

.ciasno .sito {
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  padding-bottom: 3px;
}

.ciasno .sito select {
  flex: 1 0 104px;
}

.ciasno .stac {
  flex: none;
}

.ciasno .wieszaki,
.ciasno .zestawy {
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 10px 8px;
}

.lezy .arkusz.butik.szeroki {
  width: 72vw;
  height: auto;
  max-height: none;
}

.lezy .butik :deep(.papier) {
  flex-direction: row;
}

.lezy .kabina {
  flex-direction: column;
  width: 210px;
  overflow-y: auto;
}

.lezy .zaslona {
  flex: 1 0 130px;
  min-height: 130px;
}

.lezy .metryczka {
  flex: none;
}

.lezy .metryczka .zart {
  display: none;
}
</style>
