<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {vehicleLimit} from '../../../shared/limity.ts'
import {bag} from '../../party.ts'
import {openPanel, serverNow, tabor, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import {mojeMiejsce} from '../pamiec.ts'
import {
  dopasuj,
  mojePojazdy,
  NAZWY_RODZAJU,
  NAZWY_SORTU,
  pasujeDo,
  plynny,
  porownanie,
  type Pozycja,
  type Rodzaj,
  RODZAJE,
  rodzajOf,
  type Sort,
  SORTY,
  uloz,
  zakres,
  zapamietajSort,
  zapamietanySort,
  znakOf
} from '../pojazdy/lista.ts'
import Wiersz from '../pojazdy/Wiersz.vue'
import {kwota} from '../slowa.ts'
import {uklad} from '../uklad.ts'
import Wjazd from '../Wjazd.vue'

const lista = shallowRef<Pozycja[] | null>(null)
const blad = ref(false)
/** Godzina ostatniego pytania: od niej liczy się, kto stoi za długo */
const teraz = ref(serverNow())
let zegar = 0

// --- Kolejność: układa ją tylko gracz, a odświeżenie najwyżej dokłada nowe pojazdy i zdejmuje sprzedane ---

const sort = ref<Sort>(zapamietanySort())
const kolejnosc = shallowRef<readonly number[]>([])
const jak = () => porownanie(sort.value, mojeMiejsce(), teraz.value)

function ulozOdNowa(): void {
  zapamietajSort(sort.value)
  kolejnosc.value = uloz(lista.value ?? [], jak())
  naGore()
}

async function odswiez(): Promise<void> {
  const nowa = await mojePojazdy()
  blad.value = nowa === null
  if (!nowa) return
  teraz.value = serverNow()
  const widok = zapamietajWidok()
  kolejnosc.value = lista.value ? dopasuj(kolejnosc.value, nowa, jak()) : uloz(nowa, jak())
  lista.value = nowa
  if (tylko.value) tylko.value = new Set([...tylko.value, ...wPotrzebie.value])
  await nextTick()
  przywrocWidok(widok)
}
onMounted(() => {
  void odswiez()
  zegar = window.setInterval(odswiez, 4000)
})
onBeforeUnmount(() => clearInterval(zegar))
// Kupiony, sprzedany albo odstawiony pojazd ma być widać od razu, choćby zrobiła to druga karta
watch(() => tabor.zmiana, odswiez)

// --- Co widać: kłopoty, rodzaj i szukanie ---

const wPotrzebie = computed(() => (lista.value ?? []).filter(t => znakOf(t, teraz.value)?.co === 'pomoc').map(t => t.id))
/** Kto potrzebował pomocy, zostaje na krótkiej liście, choć już ruszył: nic nie ucieka spod palca */
const tylko = shallowRef<ReadonlySet<number> | null>(null)
const rodzaj = ref<Rodzaj | ''>('')
const szukane = ref('')
const szuka = ref(false)
const pole = ref<HTMLInputElement>()

/** Przy kilku pojazdach wszystko widać bez szukania */
const DLUGA = 7
const dluga = computed(() => (lista.value?.length ?? 0) >= DLUGA || !!rodzaj.value || !!szukane.value)
const rodzaje = computed(() => {
  const sa = new Set((lista.value ?? []).map(rodzajOf))
  return RODZAJE.filter(r => sa.has(r))
})

const rzedy = computed(() => {
  const po = new Map((lista.value ?? []).map(t => [t.id, t]))
  return kolejnosc.value
    .flatMap(id => po.get(id) ?? [])
    .filter(t => (!tylko.value || tylko.value.has(t.id)) && (!rodzaj.value || rodzajOf(t) === rodzaj.value) && pasujeDo(t, szukane.value))
})
const razem = computed(() => (lista.value ?? []).reduce((s, t) => s + t.earned, 0))
/** Statki i samochody też są na liście, ale mają swoje limity */
const pojazdow = computed(() => (lista.value ?? []).filter(t => t.statek === undefined && !t.samochod).length)
const przesiane = computed(() => rzedy.value.length !== (lista.value?.length ?? 0))

function pokazKlopoty(): void {
  tylko.value = tylko.value ? null : new Set(wPotrzebie.value)
  // „Tylko te” znaczy wszystkie z kłopotem, a nie same tramwaje z kłopotem
  rodzaj.value = ''
  schowajSzukanie()
}
async function otworzSzukanie(): Promise<void> {
  szuka.value = true
  await nextTick()
  pole.value?.focus()
}
function schowajSzukanie(): void {
  szukane.value = ''
  szuka.value = false
}
watch([rodzaj, szukane, tylko], ([r, s, t], [r0, s0, t0]) => {
  // Zbiór rośnie też sam, przy odświeżeniu; na górę wraca się tylko po własnym kliknięciu
  if (r !== r0 || s !== s0 || !t !== !t0) naGore()
})

// --- Rysują się tylko widoczne wiersze: setki modeli zatrzymałyby telefon ---

const wiersz = computed(() => (uklad.ciasno ? 52 : 48))
const spis = ref<HTMLElement>()
const przewiniete = ref(0)
const okno = ref(900)
const dymek = ref<number | null>(null)
const fokus = ref<number | null>(null)
let kontener: HTMLElement | null = null
let obserwator: ResizeObserver | null = null

function zmierz(): void {
  if (!kontener || !spis.value) return
  przewiniete.value = kontener.getBoundingClientRect().top - spis.value.getBoundingClientRect().top
  okno.value = kontener.clientHeight
}
watch(spis, el => {
  obserwator?.disconnect()
  kontener?.removeEventListener('scroll', zmierz)
  kontener = el?.closest<HTMLElement>('.przewijane') ?? null
  if (!kontener) return
  kontener.addEventListener('scroll', zmierz, {passive: true})
  obserwator = new ResizeObserver(zmierz)
  obserwator.observe(kontener)
})
onBeforeUnmount(() => {
  obserwator?.disconnect()
  kontener?.removeEventListener('scroll', zmierz)
})

/** Ta sama para, dopóki nie dojdzie nowy wiersz: przewijanie o piksel nie ma czego rysować */
const wOknie = computed<[number, number]>(bylo => {
  const jest = zakres(przewiniete.value, okno.value, wiersz.value, rzedy.value.length)
  return bylo?.[0] === jest[0] && bylo[1] === jest[1] ? bylo : jest
})
const widoczne = computed(() => {
  const [od, doKonca] = wOknie.value
  // Wiersz z fokusem albo z otwartym dymkiem istnieje także poza oknem, inaczej klawiatura spadłaby na początek strony
  return rzedy.value.flatMap((t, i) => ((i >= od && i < doKonca) || t.id === fokus.value || t.id === dymek.value ? {t, i} : []))
})

function naGore(): void {
  dymek.value = null
  if (kontener) kontener.scrollTop = 0
}

/** Pierwszy cały wiersz na ekranie: gdy nad nim coś dojdzie albo zniknie, ma zostać w tym samym miejscu */
function zapamietajWidok(): {id: number; at: number} | null {
  if (przewiniete.value <= 0) return null
  const at = Math.ceil(przewiniete.value / wiersz.value)
  const t = rzedy.value[at]
  return t ? {id: t.id, at} : null
}
function przywrocWidok(bylo: {id: number; at: number} | null): void {
  if (!bylo || !kontener) return
  const at = rzedy.value.findIndex(t => t.id === bylo.id)
  if (at >= 0 && at !== bylo.at) kontener.scrollTop += (at - bylo.at) * wiersz.value
}

function fokusNa(e: FocusEvent): void {
  const id = (e.target as Element).closest<HTMLElement>('[data-id]')?.dataset.id
  fokus.value = id === undefined ? null : Number(id)
}
function fokusZ(e: FocusEvent): void {
  // Przejście do innego okna też zabiera fokus, ale po powrocie ma on dokąd wrócić
  if (document.hasFocus() && !spis.value?.contains(e.relatedTarget as Node | null)) fokus.value = null
}
function przestawDymek(id: number, otwarty: boolean): void {
  if (otwarty) dymek.value = id
  else if (dymek.value === id) dymek.value = null
}
</script>

<template>
  <Arkusz
    class="flota"
    :tytul="tr('Moje pojazdy')"
    :podtytul="
      pojazdow || razem
        ? tr('{n} z {z}, razem zarobiły {cena}', {n: pojazdow, z: vehicleLimit(ui.me?.level ?? 1), cena: kwota(razem)})
        : undefined
    "
  >
    <template v-if="lista?.length" #gora>
      <div class="sito" role="search">
        <template v-if="!(uklad.ciasno && szuka)">
          <select v-model="sort" class="kolejnosc" :aria-label="tr('Kolejność')" @change="ulozOdNowa">
            <option v-for="s in SORTY" :key="s" :value="s">{{ NAZWY_SORTU[s] }}</option>
          </select>
          <button
            v-if="plynny(sort)"
            type="button"
            class="kwadrat"
            :title="tr('Ułóż jeszcze raz')"
            :aria-label="tr('Ułóż jeszcze raz')"
            @click="ulozOdNowa"
          >
            <Ikona znak="odswiez" />
          </button>
          <select v-if="dluga && rodzaje.length > 1" v-model="rodzaj" :aria-label="tr('Rodzaj pojazdu')">
            <option value="">{{ tr('Wszystkie', undefined, 'pojazdy') }}</option>
            <option v-for="r in rodzaje" :key="r" :value="r">{{ NAZWY_RODZAJU[r] }}</option>
          </select>
        </template>
        <template v-if="dluga">
          <input
            v-if="!uklad.ciasno || szuka"
            ref="pole"
            v-model="szukane"
            type="search"
            maxlength="40"
            autocomplete="off"
            spellcheck="false"
            enterkeyhint="search"
            :placeholder="tr('Nazwa albo linia')"
            :aria-label="tr('Szukaj pojazdu')"
            @keydown.stop
            @keydown.esc="szukane ? (szukane = '') : pole?.blur()"
          />
          <button
            v-if="uklad.ciasno"
            type="button"
            class="kwadrat"
            :aria-label="szuka ? tr('Schowaj szukanie') : tr('Szukaj pojazdu')"
            @click="szuka ? schowajSzukanie() : otworzSzukanie()"
          >
            <Ikona :znak="szuka ? 'zamknij' : 'lupa'" />
          </button>
        </template>
      </div>
    </template>

    <section class="sekcja pojazdy">
      <template v-if="lista?.length">
        <!-- Ta linijka jest zawsze: gdyby pojawiała się z pierwszym kłopotem, zsuwałaby całą listę -->
        <div class="stan">
          <button v-if="wPotrzebie.length || tylko" type="button" class="uwaga" :aria-pressed="!!tylko" @click="pokazKlopoty">
            <Ikona znak="narzedzia" />
            <span v-if="wPotrzebie.length">
              {{ tr('{n} {n|pojazd potrzebuje|pojazdy potrzebują|pojazdów potrzebuje} pomocy', {n: wPotrzebie.length}) }}
            </span>
            <span v-else>{{ tr('Nikt już nie potrzebuje pomocy') }}</span>
            <em>{{ tylko ? tr('Pokaż całą listę') : tr('Pokaż') }}</em>
          </button>
          <span v-else class="cicho">{{ tr('Nikt nie potrzebuje pomocy') }}</span>
          <span class="cicho liczba" role="status">
            {{ przesiane ? tr('{n} z {ile}', {n: rzedy.length, ile: lista.length}) : '' }}
          </span>
        </div>
        <ul v-if="rzedy.length" ref="spis" :style="{height: `${rzedy.length * wiersz}px`}" @focusin="fokusNa" @focusout="fokusZ">
          <Wiersz
            v-for="{t, i} in widoczne"
            :key="t.id"
            :t="t"
            :teraz="teraz"
            :dymek="dymek === t.id"
            :pierwszy="i === 0"
            :y="i * wiersz"
            :wys="wiersz - 5"
            :aria-setsize="rzedy.length"
            :aria-posinset="i + 1"
            @dymek="on => przestawDymek(t.id, on)"
          />
        </ul>
        <p v-else class="cicho">{{ tr('Żaden twój pojazd tu nie pasuje.') }}</p>
      </template>
      <p v-else-if="blad">{{ tr('Lista nie przyszła. Spróbujemy znowu za chwilę.') }}</p>
      <!-- Kto ma tylko auto albo tratwę, ten dalej nie wie, skąd wziąć pierwszy pociąg -->
      <p v-if="lista && !pojazdow">
        {{
          !ui.me?.stats.linia
            ? tr('Połącz torem dwa przystanki, a pierwsza drezyna przyjedzie sama i za darmo.')
            : tr('Żaden pociąg teraz nie jeździ. Następny czeka w kasie na przystanku.')
        }}
      </p>
      <p v-if="!lista && !blad" class="cicho">{{ tr('Szukamy pojazdów…') }}</p>
    </section>
    <section v-if="bag().gears.length" class="sekcja">
      <button type="button" class="wiersz" @click="openPanel({kind: 'garaz'})">
        <Ikona znak="hulajnoga" /> <span class="reszta">{{ tr('Rowery i skutery') }}</span> <Ikona znak="dalej" />
      </button>
    </section>
    <section v-if="pojazdow" class="sekcja">
      <Wjazd />
    </section>
  </Arkusz>
</template>

<style scoped>
/* Szerzej niż zwykły panel, żeby pociąg było widać w całości. Interfejs.vue zna tę samą szerokość. */
.arkusz.flota:not(.ciasno *) {
  width: min(568px, 100vw - var(--reklama, 0px) - 400px);
}

/* Miejsca na liście pilnuje sam panel, więc przeglądarka nie poprawia go po raz drugi */
.flota :deep(.tresc) {
  overflow-anchor: none;
}

.sito {
  display: flex;
  flex: none;
  gap: 7px;
  padding: 9px 16px 10px;
  background: var(--papier-c);
}

.sito :where(select, input, .kwadrat) {
  min-width: 0;
  min-height: 38px;
  padding: 3px 11px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: #fff;
  color: var(--druk);
  box-shadow: 0 3px 0 var(--linia);
  font: 700 18px/1 var(--napis);
}

.sito select {
  flex: 0 1 auto;
  padding-right: 28px;
  background: #fff
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%231d3560' stroke-width='2.4'/%3E%3C/svg%3E")
    right 9px center / 12px 8px no-repeat;
  text-overflow: ellipsis;
  appearance: none;
  cursor: var(--mysz-dlon);
}

.sito input {
  flex: 1 1 90px;
}

.sito input::placeholder {
  color: var(--szary);
  opacity: 1;
}

.sito .kwadrat {
  --ikona: 19px;
  display: grid;
  flex: none;
  place-items: center;
  width: 42px;
  padding: 0;
  color: var(--granat);
}

.sito .kwadrat:active {
  translate: 0 2px;
}

.sekcja.pojazdy {
  padding: 5px 0 12px;
}

.stan {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 34px;
}

.stan .uwaga {
  --ikona: 19px;
  min-width: 0;
  min-height: 34px;
  padding: 0;
  border: 0;
  background: none;
  font: 700 18px/1.05 var(--napis);
  text-align: left;
}

.uwaga em {
  flex: none;
  font-style: normal;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.stan .liczba {
  flex: none;
}

ul {
  position: relative;
}

/* To, co nosi się ze sobą, nie zginie, więc ma osobny panel, a tu tylko przejście */
.wiersz {
  --ikona: 24px;
  font: 740 22px/1 var(--napis);
}

.reszta {
  flex: 1;
}

/* Na telefonie wiersz sięga prawie do krawędzi, a wszystko do dotknięcia ma pełne 44 piksele */
.ciasno .sito {
  padding: 7px 9px 9px;
}

.ciasno .sito :where(select, input, .kwadrat) {
  min-height: 44px;
}

.ciasno .kolejnosc {
  flex: 1 1 auto;
}

.ciasno .stan,
.ciasno .stan .uwaga {
  min-height: 44px;
}

.ciasno ul {
  margin-inline: -8px;
}
</style>
