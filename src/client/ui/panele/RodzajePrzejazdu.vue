<script setup lang="ts">
import {computed, ref, shallowRef, watch} from 'vue'
import {CATEGORIES, cenaKategorii, TOOL_LEVEL} from '../../../shared/balance.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import {wPoprzek} from '../../../shared/naWiadukcie.ts'
import type {CrossingCategory, PrzejazdLinii, StanPrzejazdu} from '../../../shared/protocol.ts'
import type {Shape} from '../../render/kit.ts'
import {wybierzWiadukt} from '../../plany/wiadukt.ts'
import {act, actions, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'
import Obraz from '../Obraz.vue'
import {kwota} from '../slowa.ts'

/**
 * Na co można zmienić przejazd: najpierw lepsze, potem prostsze. Wybrany rodzaj od razu widać na dużym obrazku, a płaci się
 * dopiero biletem na dole. Kto ma na tych torach więcej przejazdów, zmienia je wszystkie jedną zapłatą.
 */
interface Rodzaj {
  nazwa: string
  opis: string
  /** 0–1 */
  ryzyko: number
  tempo?: string | undefined
}
const {x, y, teraz, szczeble, rodzaj, obrazek, szeroki} = defineProps<{
  x: number
  y: number
  teraz: CrossingCategory
  szczeble: readonly CrossingCategory[]
  rodzaj: (k: CrossingCategory) => Rodzaj
  obrazek: (k: CrossingCategory) => {klucz: string; ksztalt: () => Shape}
  /** Nad szeroką drogę wiadukt stawia się z osobnego menu */
  szeroki: boolean
}>()
const wybrany = defineModel<CrossingCategory | null>({required: true})

const otwarte = ref(false)
const calaLinia = ref(false)
const stan = shallowRef<StanPrzejazdu>()
const pominiete = ref<ReadonlySet<string>>(new Set())

async function zapytaj(): Promise<void> {
  const co = await actions.act({t: 'przejazd', x, y})
  if (co.ok) stan.value = co.przejazd
}
watch([() => teraz, otwarte], () => void (otwarte.value && zapytaj()))

const ktora = (k: CrossingCategory): number => CATEGORIES.indexOf(k)
const lepsze = computed(() => szczeble.filter(k => ktora(k) > ktora(teraz)))
const prostsze = computed(() => szczeble.filter(k => ktora(k) < ktora(teraz)).toReversed())

// --- Linia ---

const linia = computed(() => stan.value?.linia ?? [])
const klucz = (c: PrzejazdLinii): string => `${c.x},${c.y}`
const wybrane = computed(() => linia.value.filter(c => !pominiete.value.has(klucz(c))))
const doZmiany = (k: CrossingCategory): PrzejazdLinii[] =>
  wybrane.value.filter(c => ktora(c.category) < ktora(k) && !(k === 'W' && c.szeroki))
const suma = (k: CrossingCategory): number => doZmiany(k).reduce((sum, c) => sum + cenaKategorii(c.category, k), 0)
function przelacz(c: PrzejazdLinii): void {
  const nowe = new Set(pominiete.value)
  if (!nowe.delete(klucz(c))) nowe.add(klucz(c))
  pominiete.value = nowe
}
/** Przy szerokiej drodze wiadukt stawia się osobno, a przy całej linii na karcie i tak są tylko te, które da się zmienić */
const osobno = (k: CrossingCategory): boolean => k === 'W' && szeroki && !calaLinia.value

const grupy = computed((): {tytul: string; karty: readonly CrossingCategory[]}[] =>
  calaLinia.value
    ? [{tytul: tr('Lepsze', undefined, 'przejazdy'), karty: szczeble.filter(k => doZmiany(k).length)}]
    : [
        {tytul: tr('Lepsze', undefined, 'przejazdy'), karty: lepsze.value},
        {tytul: tr('Prostsze', undefined, 'przejazdy'), karty: prostsze.value}
      ].filter(g => g.karty.length)
)
const cena = (k: CrossingCategory): number => (calaLinia.value ? suma(k) : cenaKategorii(teraz, k))
const wDol = computed(() => !calaLinia.value && wybrany.value !== null && ktora(wybrany.value) < ktora(teraz))
const stac = (k: CrossingCategory): boolean => cena(k) <= (ui.me?.money ?? 0)
const zwrot = (k: CrossingCategory): number => stan.value?.zwrot[k] ?? 0

function otworz(): void {
  otwarte.value = !otwarte.value
  wybrany.value = otwarte.value ? (lepsze.value.find(k => !osobno(k)) ?? null) : null
}
function zakres(cala: boolean): void {
  calaLinia.value = cala
  const karty = grupy.value.flatMap(g => g.karty)
  if (wybrany.value === null || !karty.includes(wybrany.value)) wybrany.value = karty.find(k => !osobno(k)) ?? null
}
// Kto odznaczył ostatni przejazd do zmiany, temu wybrany rodzaj znika z listy
watch(grupy, g => {
  if (wybrany.value && !g.some(one => one.karty.includes(wybrany.value!))) wybrany.value = null
})
function wybierz(k: CrossingCategory): void {
  if (osobno(k)) wybierzWiadukt({at: {x, y}, dir: wPoprzek(world, {x, y})})
  else wybrany.value = k
}

const zajete = ref(false)
async function zmien(): Promise<void> {
  const k = wybrany.value
  if (!k || zajete.value) return
  zajete.value = true
  const co = calaLinia.value
    ? await act({
        t: 'ulepsz-przejazdy',
        x,
        y,
        category: k,
        gdzie: doZmiany(k).map((c): [number, number] => [c.x, c.y]),
        cena: suma(k)
      })
    : await act({t: 'ulepsz-przejazd', x, y, category: k})
  zajete.value = false
  await zapytaj()
  if (!co) return
  otwarte.value = false
  calaLinia.value = false
  wybrany.value = null
}
</script>

<template>
  <section class="sekcja">
    <button type="button" class="guzik pelny zmien" data-start :aria-expanded="otwarte" @click="otworz">
      <Ikona :znak="lepsze.length ? 'gwiazda' : 'odswiez'" />
      {{ lepsze.length ? tr('Ulepsz', undefined, 'przejazd') : tr('Zmień', undefined, 'przejazd') }}
      <i class="strzalka" aria-hidden="true" />
    </button>

    <div v-if="otwarte" class="lista">
      <div v-if="linia.length > 1" class="wybor" role="group" :aria-label="tr('Które przejazdy')">
        <button type="button" :aria-pressed="!calaLinia" @click="zakres(false)">{{ tr('Tylko ten', undefined, 'przejazd') }}</button>
        <button type="button" :aria-pressed="calaLinia" @click="zakres(true)">
          {{ tr('Moje na linii: {n}', {n: linia.length}) }}
        </button>
      </div>
      <!-- Przejazdy tak, jak leżą na torze; stuknięty wypada z rachunku -->
      <ul v-if="calaLinia" class="tory" :aria-label="tr('Które przejazdy')">
        <li v-for="c in linia" :key="klucz(c)">
          <button
            type="button"
            :class="{tu: c.x === x && c.y === y}"
            :aria-pressed="!pominiete.has(klucz(c))"
            :aria-label="tr('Przejazd {x}, {y}: {rodzaj}', {x: c.x, y: c.y, rodzaj: rodzaj(c.category).nazwa})"
            :title="rodzaj(c.category).nazwa"
            @click="przelacz(c)"
          >
            {{ c.category }}
          </button>
        </li>
      </ul>

      <template v-for="g in grupy" :key="g.tytul">
        <h3>{{ g.tytul }}</h3>
        <div class="karty">
          <button
            v-for="k in g.karty"
            :key="k"
            type="button"
            class="karta"
            :aria-pressed="wybrany === k"
            :class="{drogo: !osobno(k) && !stac(k)}"
            @click="wybierz(k)"
          >
            <span class="obrazek niebo"><Obraz v-bind="obrazek(k)" :szer="176" :wys="104" /></span>
            <strong>{{ rodzaj(k).nazwa }}</strong>
            <span
              class="ryzyko"
              role="img"
              :aria-label="tr('Ryzyko {n} na 100', {n: Math.round(rodzaj(k).ryzyko * 100)})"
              :title="tr('Ryzyko')"
            >
              <i v-for="n in 5" :key="n" :class="{pali: rodzaj(k).ryzyko * 5 > n - 1}" />
            </span>
            <span v-if="osobno(k)" class="ile osobno"><Ikona znak="wiadukt" /> {{ tr('Osobno') }}</span>
            <span v-else-if="ktora(k) < ktora(teraz) && !calaLinia" class="ile zwrot">
              <Ikona v-if="stan?.nizejNie" znak="klodka" />
              <template v-else>+{{ kwota(zwrot(k)) }}</template>
            </span>
            <span v-else class="ile">{{ kwota(cena(k)) }}</span>
          </button>
        </div>
      </template>

      <div v-if="wybrany" class="kup">
        <p>{{ rodzaj(wybrany).opis }} {{ rodzaj(wybrany).tempo }}</p>
        <p v-if="wDol && stan?.nizejNie" class="nie">{{ say(stan.nizejNie) }}</p>
        <button v-else-if="wDol" type="button" class="guzik pelny" :disabled="zajete" @click="zmien">
          {{ zwrot(wybrany) ? tr('Zmień i odbierz {ile:zl}', {ile: zwrot(wybrany)}) : tr('Zmień za darmo') }}
        </button>
        <Bilet
          v-else
          :opis="calaLinia ? tr('Przebuduj {n} {n|przejazd|przejazdy|przejazdów}', {n: doZmiany(wybrany).length}) : tr('Przebuduj')"
          :cena="cena(wybrany)"
          :poziom="TOOL_LEVEL.przejazd"
          :czeka="zajete"
          @kup="zmien"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.zmien {
  --ikona: 24px;
  justify-content: center;
  width: 100%;
  min-height: 54px;
  font-size: 24px;
}

.strzalka {
  width: 11px;
  height: 11px;
  margin: -6px 0 0 4px;
  border: solid currentcolor;
  border-width: 0 3.5px 3.5px 0;
  rotate: 45deg;
  transition: 0.15s;
}

[aria-expanded='true'] .strzalka {
  margin-top: 6px;
  rotate: 225deg;
}

.lista {
  display: grid;
  gap: 10px;
  margin-top: 12px;
}

h3 {
  margin: 4px 0 -2px;
}

.karty {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 9px;
}

.karta {
  display: grid;
  grid-template: 'obrazek obrazek' auto 'nazwa nazwa' 1fr 'ryzyko ile' auto / 1fr auto;
  gap: 7px 6px;
  align-items: center;
  padding: 0 0 9px;
  overflow: hidden;
  border: 0;
  border-radius: 11px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  color: var(--druk);
  text-align: left;
  cursor: var(--mysz-dlon);
  transition: translate 0.1s;
}

.karta:hover {
  translate: 0 -2px;
}

/* Sama jedna w rzędzie dostaje całą szerokość, zamiast zostawiać dziurę */
.karta:last-child:nth-child(odd) {
  grid-column: 1 / -1;
}

.karta[aria-pressed='true'] {
  background: var(--zolty);
  box-shadow: 0 4px 0 var(--zolty-c);
}

.obrazek {
  display: grid;
  grid-area: obrazek;
  justify-items: center;
  height: 104px;
  overflow: hidden;
}

strong {
  grid-area: nazwa;
  align-self: start;
  padding: 0 11px;
  font: 740 20px/1.02 var(--napis);
  text-wrap: balance;
}

.ryzyko {
  display: flex;
  grid-area: ryzyko;
  gap: 3px;
  padding-left: 11px;
}

.ryzyko i {
  width: 9px;
  height: 12px;
  border-radius: 2px;
  background: color-mix(in oklab, var(--druk), transparent 86%);
}

.ryzyko .pali {
  background: var(--czerwien);
}

.ile {
  --ikona: 17px;
  display: inline-flex;
  grid-area: ile;
  align-items: center;
  gap: 4px;
  margin-right: 9px;
  padding: 5px 9px 4px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--karton);
  font: 780 19px/1 var(--napis);
  white-space: nowrap;
}

.drogo .ile {
  background: #f6d3cb;
  color: #9c2417;
}

.ile.zwrot {
  background: #cfe8c4;
  color: #245c1c;
}

.ile.osobno {
  background: var(--granat);
  color: #fff;
}

/* Trzyma się dołu panelu, bo na liście wybiera się kartę, a płaci tutaj */
.kup {
  position: sticky;
  z-index: 2;
  bottom: -6px;
  display: grid;
  gap: 8px;
  margin: 2px -16px 0;
  padding: 11px 16px 15px;
  border-top: 2px solid var(--papier-c);
  background: var(--biel);
}

.kup p:not(.nie) {
  font: 660 18px/1.15 var(--napis);
}

.kup .guzik {
  justify-content: center;
  width: 100%;
}

.nie {
  padding: 9px 12px;
  border-radius: 8px;
  corner-shape: bevel;
  background: var(--papier-c);
  font-weight: 650;
}

/* Tor z przejazdami jak na planie linii */
.tory {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 2px 0;
  isolation: isolate;
}

.tory li {
  position: relative;
}

.tory li + li::before {
  position: absolute;
  z-index: -1;
  top: 18px;
  right: 50%;
  width: calc(100% + 8px);
  height: 8px;
  border-block: 2px solid #7d8899;
  background: repeating-linear-gradient(90deg, #a97a50 0 5px, transparent 5px 11px);
  content: '';
}

.tory button {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 11px;
  corner-shape: bevel;
  background: #ddd2ba;
  color: var(--szary);
  font: 820 23px/1 var(--napis);
  cursor: var(--mysz-dlon);
}

.tory [aria-pressed='true'] {
  background: var(--granat);
  color: #fff;
}

.tory .tu[aria-pressed='true'] {
  background: var(--zolty);
  color: var(--druk);
}
</style>
