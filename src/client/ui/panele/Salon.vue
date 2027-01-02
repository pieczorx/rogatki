<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {AUTO_LIST, autoType, type AutoType} from '../../../shared/catalog/auta.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {ITEMS} from '../../../shared/catalog/rzeczy.ts'
import {type GearId, GEARS} from '../../../shared/characters.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {garageLimit} from '../../../shared/limity.ts'
import {doPelnej, doSetki, naLiczniku} from '../../../shared/licznik.ts'
import {carsAt, farFrom, FUELS, gearsAt, marginFor, marketDay, TRADE_REACH, tradeIn} from '../../../shared/jazda.ts'
import type {AutoInfo} from '../../../shared/protocol.ts'
import {snowyIn} from '../../../shared/seasons.ts'
import {bezBiletu, zamiastCeny, zBiletem} from '../../bilet.ts'
import {autoModel} from '../../render/auta/index.ts'
import {gearShape} from '../../render/chars/jednoslady.ts'
import type {Shape} from '../../render/kit.ts'
import {act, openPanel, serverNow, toast, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import {mojeAuta} from '../garaz.ts'
import Ikona from '../Ikona.vue'
import Obraz from '../Obraz.vue'
import Obrot from '../Obrot.vue'
import Pasek from '../Pasek.vue'
import {kwota, liczba} from '../slowa.ts'
import {uklad} from '../uklad.ts'
import ZBiletem from '../ZBiletem.vue'
import ZnakBiletu from '../ZnakBiletu.vue'

/** Salon: u góry obrotnica z tym, co się ogląda, a pod nią reszta placu */
const props = defineProps<{id: number}>()

interface Towar {
  /** Id auta albo `gear:` i pojazd, tak jak rozumie je serwer */
  id: string
  nazwa: string
  zart: string
  cena: number
  poziom: number
  kolory: readonly string[]
  ksztalt: (kolor: string) => Shape
  auto?: AutoType
  gear?: GearId
}

const budynek = computed(() => world.buildings.get(props.id))
const typ = computed(() => (budynek.value ? buildingType(budynek.value.type) : null))
const prowizja = computed(() => (budynek.value ? marginFor(budynek.value, ui.me?.id ?? -1) : 0))
const cena = (podstawa: number): number => Math.round(podstawa * (1 + prowizja.value))

// Giełda co dzień wystawia co innego, więc panel otwarty o północy musi to zauważyć
const teraz = ref(serverNow())
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (teraz.value = serverNow()), 1000)))
onBeforeUnmount(() => clearInterval(zegar))
const dzien = computed(() => marketDay(props.id, teraz.value))

const auta = computed((): Towar[] =>
  (typ.value ? carsAt(typ.value.id, dzien.value) : []).map(a => ({
    id: a.id,
    nazwa: tr(a.name),
    zart: tr(a.joke),
    cena: cena(a.price),
    poziom: a.level,
    kolory: a.colors,
    ksztalt: kolor => autoModel(a.id, kolor),
    auto: a
  }))
)
const lekkie = computed((): Towar[] =>
  (typ.value ? gearsAt(typ.value.id) : [])
    .map((gear): Towar => {
      const i = ITEMS.get(`gear:${gear}`)!
      const {level = 1} = GEARS[gear]
      return {
        id: i.id,
        nazwa: tr(i.name),
        zart: tr(i.joke),
        cena: cena(i.price),
        poziom: level,
        kolory: [],
        ksztalt: () => gearShape(gear),
        gear
      }
    })
    .sort((a, b) => a.cena - b.cena)
)

const strona = ref<'auta' | 'lekkie'>(auta.value.length ? 'auta' : 'lekkie')
const lista = computed(() => (strona.value === 'auta' ? auta.value : lekkie.value))
const mam = (t: Towar): boolean => !!t.gear && !!ui.me?.gears?.includes(t.gear)

const naBilet = (t: Towar): boolean => !!t.auto && bezBiletu('auto', t.id)
const zamkniete = (t: Towar): boolean => t.poziom > (ui.me?.level ?? 1) || naBilet(t)

/** Najdroższe z tych, na które wystarcza poziom i pieniędzy, bo o takim się myśli */
const dlaMnie = (): string =>
  (lista.value.findLast(t => !mam(t) && !zamkniete(t) && t.cena <= (ui.me?.money ?? 0)) ?? lista.value[0])?.id ?? ''
const wybrany = ref(dlaMnie())
const towar = computed(() => lista.value.find(t => t.id === wybrany.value) ?? lista.value[0] ?? null)
watch(strona, () => (wybrany.value = dlaMnie()))
const kolor = ref('')
watch(
  () => towar.value?.id,
  () => (kolor.value = towar.value?.kolory[0] ?? ''),
  {immediate: true}
)

// Na telefonie wybrany pojazd może stać daleko w rzędzie
const rzad = ref<HTMLElement>()
watch(
  [rzad, strona],
  () => {
    const karta = rzad.value?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (karta && uklad.ciasno) rzad.value!.scrollLeft = karta.offsetLeft - rzad.value!.clientWidth / 2 + karta.offsetWidth / 2
  },
  {flush: 'post'}
)

// --- Porównanie ---

const {auta: moje} = mojeAuta()
const NA_SPRZEDAZ = AUTO_LIST.filter(a => a.price !== null)
const najwiecej = (lista: readonly AutoType[], co: 'speed' | 'acc' | 'range'): number => Math.max(0, ...lista.map(a => a[co]))
const mojeTypy = computed(() => (moje.value ?? []).map(a => autoType(a.type)))
/** Do setki liczy się tylko tym, które w ogóle ją osiągają */
const zryw = ({speed, acc}: AutoType): string => {
  const setka = doSetki(speed, acc)
  return setka === null ? tr('{n} s do pełnej', {n: poPolowie(doPelnej(speed, acc))}) : tr('{n} s do setki', {n: poPolowie(setka)})
}
/** Sportowe różnią się o ułamki sekundy, a w maluchu nikt ich nie liczy */
const poPolowie = (s: number): number => (s < 10 ? Math.round(s * 10) / 10 : Math.round(s))
const procent = (n: number): string => `${n < 1 ? '−' : '+'}${Math.abs(Math.round((n - 1) * 100))}%`

const paski = computed(() => {
  const a = towar.value?.auto
  if (a) {
    const pasek = (co: 'speed' | 'acc' | 'range', nazwa: string, napis: string) => ({
      nazwa,
      napis,
      ile: a[co],
      maks: najwiecej(NA_SPRZEDAZ, co),
      moj: najwiecej(mojeTypy.value, co) || null
    })
    return [
      pasek('speed', tr('Prędkość'), `${naLiczniku(a.speed)} km/h`),
      pasek('acc', tr('Zryw'), zryw(a)),
      pasek('range', tr('Zasięg'), `${liczba(a.range / 100)} km`)
    ]
  }
  const g = towar.value?.gear
  if (!g) return []
  const pasek = (co: 'speed' | 'field', nazwa: string) => ({
    nazwa,
    napis: procent(GEARS[g][co]),
    ile: GEARS[g][co],
    maks: Math.max(...Object.values(GEARS).map(x => x[co])),
    moj: Math.max(0, ...(ui.me?.gears ?? []).map(x => GEARS[x][co])) || null
  })
  return [pasek('speed', GEARS[g].snow ? tr('Po śniegu') : tr('Po drodze')), pasek('field', tr('Po trawie'))]
})

// --- Rozliczenie, próba i zakup ---

const obok = (a: AutoInfo): boolean => {
  const {x, y} = world.autos.get(a.id) ?? a
  return !!budynek.value && !!typ.value && farFrom(typ.value, budynek.value, x, y) <= TRADE_REACH
}
const doOddania = computed(() =>
  (strona.value === 'auta' ? (moje.value ?? []) : [])
    .filter(a => obok(a) && (!a.driver || a.id === ui.me?.auto))
    .sort((a, b) => tradeIn(autoType(b.type)) - tradeIn(autoType(a.type)))
)
const oddaje = ref<number | null>(null)
const stare = computed(() => doOddania.value.find(a => a.id === oddaje.value) ?? null)
const doZaplaty = computed(() => (towar.value?.cena ?? 0) - (stare.value ? tradeIn(autoType(stare.value.type)) : 0))

const bezSniegu = computed(() => !!towar.value?.gear && !!GEARS[towar.value.gear].snow && !snowyIn(ui.land, teraz.value))
const powod = computed(() =>
  towar.value?.auto && !stare.value && (moje.value?.length ?? 0) >= garageLimit(ui.me?.level ?? 1)
    ? tr('garaż pełny, oddaj coś')
    : undefined
)

const czeka = ref(false)
async function przejedz(): Promise<void> {
  const t = towar.value
  if (!t || czeka.value) return
  czeka.value = true
  const wynik = await act({t: 'probna', shop: props.id, what: t.id, ...(t.auto && {color: kolor.value})})
  czeka.value = false
  if (!wynik) return
  openPanel(null)
  toast(tr('Masz minutę. Sprzedawca patrzy.'), 'dobrze')
}

async function kup(): Promise<void> {
  const t = towar.value
  if (!t || czeka.value) return
  czeka.value = true
  const wynik = await act(
    t.auto
      ? {t: 'kup-auto', shop: props.id, type: t.id, color: kolor.value, ...(stare.value && {trade: stare.value.id})}
      : {t: 'kup', shop: props.id, item: t.id, count: 1}
  )
  czeka.value = false
  if (!wynik) return
  toast(t.auto ? tr('Kluczyki twoje. Auto stoi przy najbliższej drodze.') : tr('Twoje. Paragon zdmuchnął wiatr.'), 'dobrze')
  openPanel(wynik.id === undefined || !t.auto ? null : {kind: 'auto', id: wynik.id})
}
const wsiadz = async (gear: GearId): Promise<void> => void ((await act({t: 'pojazd', gear})) && openPanel(null))
</script>

<template>
  <Arkusz
    v-if="typ"
    class="salon"
    :tytul="tr(typ.name)"
    :podtytul="prowizja ? tr('Z prowizją {n}%', {n: Math.round(prowizja * 100)}) : tr('Bez prowizji')"
  >
    <template #gora>
      <nav v-if="auta.length && lekkie.length" class="zakladki" data-zakladki role="tablist" :aria-label="tr('Co oglądasz')">
        <button type="button" role="tab" data-karta="auta" :aria-selected="strona === 'auta'" @click="strona = 'auta'">
          {{ tr('Auta') }}
        </button>
        <button type="button" role="tab" data-karta="lekkie" :aria-selected="strona === 'lekkie'" @click="strona = 'lekkie'">
          {{ tr('Dwa kółka i inne') }}
        </button>
      </nav>
      <section v-if="towar" class="okaz">
        <div class="niebo">
          <Obrot :klucz="`${towar.id}|${kolor}`" :ksztalt="() => towar!.ksztalt(kolor)" :opis="towar.nazwa" />
          <div v-if="towar.kolory.length > 1" class="lakiery" role="group" :aria-label="tr('Lakier')">
            <button
              v-for="(k, i) in towar.kolory"
              :key="k"
              type="button"
              :aria-pressed="kolor === k"
              :aria-label="tr('Lakier {n}', {n: i + 1})"
              :style="{'--lakier': k}"
              @click="kolor = k"
            />
          </div>
          <button v-if="!mam(towar)" type="button" class="guzik proba" :disabled="bezSniegu || czeka" @click="przejedz">
            <Ikona znak="plug" v-if="bezSniegu" /><Ikona znak="jedz" v-else />
            {{ bezSniegu ? tr('Próba, gdy spadnie śnieg') : uklad.ciasno ? tr('Jazda próbna') : tr('Przejedź się za darmo') }}
          </button>
        </div>
        <div class="opis">
          <h3>{{ towar.nazwa }}</h3>
          <p>{{ towar.zart }}</p>
          <Pasek v-for="p in paski" :key="p.nazwa" v-bind="p" />
          <span v-if="towar.auto" class="drobne">
            <span><Ikona znak="osoba" /> {{ towar.auto.seats }}</span>
            <span>{{ tr('Bagażnik {n}', {n: towar.auto.trunk}) }}</span>
            <span>{{ tr(FUELS[towar.auto.fuel].name) }}</span>
          </span>
        </div>
      </section>
    </template>

    <ul v-if="lista.length > 1" ref="rzad" class="lista">
      <li v-for="t in lista" :key="t.id">
        <button type="button" class="karta" :class="{zamkniety: zamkniete(t)}" :aria-pressed="towar?.id === t.id" @click="wybrany = t.id">
          <ZnakBiletu v-if="t.auto && zBiletem('auto', t.id)" polka="auto" :id="t.id" />
          <Obraz
            :klucz="`${t.id}|${t.kolory[0]}`"
            :ksztalt="() => t.ksztalt(t.kolory[0] ?? '')"
            :szer="uklad.ciasno ? 74 : 150"
            :wys="uklad.ciasno ? 40 : 70"
            widok="skos"
          />
          <span class="nazwa">{{ t.nazwa }}</span>
          <span v-if="mam(t)" class="poziom"><Ikona znak="gotowe" /> {{ tr('Masz') }}</span>
          <span v-else-if="t.poziom > (ui.me?.level ?? 1)" class="poziom"><Ikona znak="klodka" /> {{ tr('poz. {n}', {n: t.poziom}) }}</span>
          <b v-else class="liczba" :class="{drogi: t.cena > (ui.me?.money ?? 0)}">{{ kwota(t.cena) }}</b>
        </button>
      </li>
    </ul>

    <template v-if="towar" #dol>
      <div class="kasa">
        <div v-if="doOddania.length && !naBilet(towar)" class="stare" role="group" :aria-label="tr('Stare auto w rozliczeniu')">
          <button
            v-for="a in doOddania"
            :key="a.id"
            type="button"
            :aria-pressed="oddaje === a.id"
            @click="oddaje = oddaje === a.id ? null : a.id"
          >
            <Ikona :znak="oddaje === a.id ? 'gotowe' : 'plus'" />
            <span :aria-label="tr('Oddaj: {co}', {co: tr(autoType(a.type).name)})">
              {{ uklad.lezy ? tr(autoType(a.type).name) : tr('Oddaj: {co}', {co: tr(autoType(a.type).name)}) }}
            </span>
            <b class="liczba">−{{ kwota(tradeIn(autoType(a.type))) }}</b>
          </button>
        </div>
        <button v-if="mam(towar)" type="button" class="guzik pelny moje" data-start :disabled="bezSniegu" @click="wsiadz(towar.gear!)">
          {{ bezSniegu ? tr('Czeka na śnieg') : tr('To już masz. Wsiądź.') }}
        </button>
        <ZBiletem
          v-else-if="towar.auto && zamiastCeny('auto', towar.id)"
          data-start
          :rzecz="`auto:${towar.id}`"
          :cena="towar.cena"
          :poziom="towar.poziom"
        />
        <Bilet
          v-else
          data-start
          :opis="doZaplaty < 0 ? tr('Biorę, a reszta {ile} dla mnie', {ile: kwota(-doZaplaty)}) : tr('Biorę to')"
          :cena="Math.max(0, doZaplaty)"
          :poziom="towar.poziom"
          :powod="powod"
          :czeka="czeka"
          @kup="kup"
        />
      </div>
    </template>
  </Arkusz>
</template>

<style scoped>
.zakladki {
  flex: none;
  padding: 0 10px;
}

.okaz {
  flex: none;
}

.niebo {
  position: relative;
}

/* Na niskim ekranie obrotnica ustępuje liście */
.obrot {
  height: clamp(130px, 21vh, 196px);
}

.lakiery {
  position: absolute;
  top: 8px;
  right: 8px;
  display: grid;
  gap: 1px;
}

/* Kółko ma 26 px, ale trafia się w 44 */
.lakiery button {
  display: grid;
  place-items: center;
  width: 44px;
  height: 36px;
  padding: 0;
  border: 0;
  background: none;
}

.lakiery button::before {
  width: 26px;
  height: 26px;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--lakier);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.45),
    0 2px 0 rgb(9 18 38 / 0.35);
  content: '';
  transition: scale 0.3s var(--sprezyna);
}

.lakiery [aria-pressed='true']::before {
  outline: 3px solid #fff;
  scale: 1.12;
}

.proba {
  --ikona: 18px;
  position: absolute;
  top: 12px;
  left: 12px;
}

.opis {
  display: grid;
  gap: 2px;
  padding: 11px 16px 12px;
}

.opis h3 {
  font-size: 28px;
}

.opis p {
  margin-bottom: 6px;
  font-size: 16px;
}

.drobne {
  --ikona: 17px;
  display: flex;
  gap: 18px;
  margin-top: 6px;
  font: 700 19px/1 var(--napis);
}

.drobne span {
  display: flex;
  align-items: center;
  gap: 5px;
}

.lista {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 10px;
  padding: 12px 0 14px;
  border-top: 2px solid var(--papier-c);
}

.karta {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 6px 8px;
  width: 100%;
  height: 100%;
  padding: 7px 11px 9px;
  border: 0;
  border-radius: 11px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  text-align: left;
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.12s;
}

.karta .obraz {
  grid-column: 1 / -1;
  justify-self: center;
}

.karta:hover {
  translate: 0 -2px;
  box-shadow: 0 6px 0 var(--linia);
}

.karta[aria-pressed='true'] {
  background: #dfe9f7;
  box-shadow: 0 4px 0 var(--granat-j);
}

.karta:focus-visible {
  outline-offset: -4px;
}

.nazwa {
  font: 730 20px/0.98 var(--napis);
}

.karta b {
  font: 790 20px/1 var(--napis);
  white-space: nowrap;
}

.drogi,
.poziom {
  color: var(--szary);
}

.poziom {
  --ikona: 13px;
  display: flex;
  align-items: center;
  gap: 4px;
  font: 680 18px/1 var(--napis);
  white-space: nowrap;
}

.zamkniety .obraz {
  opacity: 0.55;
  filter: grayscale(0.75);
}

.stare {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  margin-bottom: 11px;
  scrollbar-width: none;
}

.stare button {
  --ikona: 15px;
  display: flex;
  flex: 1 0 auto;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 4px 12px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: #fff;
  color: var(--druk);
  font: 700 19px/1 var(--napis);
}

.stare span {
  flex: 1;
  text-align: left;
}

.stare [aria-pressed='true'] {
  background: var(--zielen);
  color: #fff;
}

.moje {
  width: 100%;
}

/* Na telefonie reszta placu to jeden rząd przesuwany palcem, żeby widzieć naraz auto, paski i wybór */
.ciasno .obrot {
  height: 96px;
  margin: 0 76px 0 128px;
}

.ciasno .opis {
  padding-block: 7px 6px;
}

.ciasno .opis p,
.ciasno .drobne {
  display: none;
}

.ciasno .opis h3 {
  font-size: 23px;
}

.ciasno .lakiery {
  top: 0;
  right: 2px;
  grid-auto-flow: column;
  grid-template-rows: repeat(3, 34px);
}

.ciasno .lakiery button {
  width: 38px;
  height: 34px;
}

.ciasno .proba {
  top: 8px;
  left: 10px;
}

.ciasno .lista {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  margin-inline: -16px;
  padding: 6px 16px 8px;
  scrollbar-width: none;
}

.ciasno .lista li {
  flex: none;
  width: 158px;
}

.ciasno .karta {
  grid-template-columns: auto minmax(0, 1fr);
  gap: 2px 6px;
  padding: 3px 9px 6px;
}

.ciasno .karta .obraz {
  grid-column: 1;
}

/* W prawym rogu stoi tu cena */
.ciasno .karta .znak-biletu {
  right: auto;
  left: 3px;
}

.ciasno .karta .nazwa {
  grid-row: 2;
  grid-column: 1 / -1;
  overflow: hidden;
  font-size: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ciasno .karta b,
.ciasno .karta .poziom {
  align-self: center;
  justify-self: end;
  font-size: 18px;
}

/* Leżący telefon ma szerokość zamiast wysokości: obrotnica i lakiery obok pasków, a rozliczenie obok ceny */
.lezy .zakladki button {
  margin-block: 3px 4px;
}

.lezy .okaz {
  position: relative;
  display: grid;
  grid-template: minmax(82px, auto) 38px / min(158px, 42%) minmax(0, 1fr);
}

.lezy .niebo {
  display: contents;
}

.lezy .obrot {
  grid-row: 1 / 3;
  height: auto;
  margin: 0;
  background: #a9d3ee;
}

.lezy .lakiery {
  position: static;
  grid-row: 2;
  grid-column: 2;
  grid-template-rows: 36px;
  grid-auto-columns: minmax(0, 38px);
  padding-left: 4px;
}

.lezy .lakiery button {
  width: auto;
}

.lezy .lakiery [aria-pressed='true']::before {
  outline-color: var(--granat-j);
}

.lezy .proba {
  top: 8px;
  left: 6px;
  min-height: 44px;
  padding-inline: 10px;
}

.lezy .opis {
  grid-row: 1;
  grid-column: 2;
  padding: 5px 12px 2px;
}

.lezy .opis h3 {
  font-size: 20px;
}

/* Trzy paski na wysokość dwóch, żeby zryw nie czekał na obrócenie telefonu */
.lezy .opis .pasek {
  grid-template-columns: 54px minmax(0, 1fr) auto;
  gap: 8px;
  min-height: 19px;
  font-size: 17px;
}

.lezy .kasa {
  display: flex;
  align-items: center;
  gap: 8px;
}

.lezy .stare {
  flex: 0 1 46%;
  margin: 0;
}

/* Kwota pod nazwą, bo obok siebie się nie mieszczą */
.lezy .stare button {
  display: grid;
  flex: 0 0 100%;
  grid-template: auto auto / auto minmax(0, 1fr);
  align-content: center;
  gap: 1px 7px;
  min-width: 0;
  padding: 3px 8px;
  font-size: 17px;
}

.lezy .stare .ikona {
  grid-row: 1 / 3;
}

.lezy .stare b {
  grid-column: 2;
  white-space: nowrap;
  text-align: left;
}

.lezy .stare span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
