<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch} from 'vue'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {pocketWorth} from '../../../shared/finds.ts'
import {TRADERS} from '../../../shared/handel.ts'
import {isWear, type ItemType, ITEMS, tryOn, usable, wearable, whatFor} from '../../../shared/catalog/rzeczy.ts'
import {garment} from '../../../shared/catalog/ubrania.ts'
import type {GearId} from '../../../shared/characters.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import type {Slot} from '../../../shared/ludzie.ts'
import type {ShopDetails} from '../../../shared/protocol.ts'
import {sendProfile} from '../../net.ts'
import {profile} from '../../profile.ts'
import type {Trick} from '../../render/chars/moves.ts'
import {act, openPanel, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'
import {Lustro} from '../lustro.ts'
import Rzecz from '../Rzecz.vue'
import {kwota} from '../slowa.ts'
import {uklad} from '../uklad.ts'
import Towary from './Towary.vue'

/** Sklep od środka: na ladzie to, co wybrane, a za nią regały. Ubranie od razu przymierza własna postać. */
const props = defineProps<{id: number}>()

const sklep = shallowRef<ShopDetails | null>(null)
const strona = ref<'polki' | 'towary'>('polki')
const wybrane = ref<string | null>(null)

const typ = computed(() => (sklep.value ? buildingType(sklep.value.type) : null))
const czyj = computed(() => {
  const s = sklep.value
  if (!s || s.owner === null) return tr('Sklep miejski, bez prowizji')
  if (s.owner === ui.me?.id) return tr('Twój sklep, kupujesz bez prowizji')
  return s.margin
    ? tr('Prowadzi: {kto}, prowizja {n}%', {kto: s.ownerName, n: Math.round(s.margin * 100)})
    : tr('Prowadzi: {kto}', {kto: s.ownerName})
})

/** Każda branża ma własny kolor markizy, jak na prawdziwej ulicy */
const MARKIZY: Record<string, string> = {
  cukiernia: '#e58aa4',
  lodziarnia: '#e58aa4',
  optyk: '#2f9aa0',
  elektronika: '#3f78c4',
  kapelusznik: '#8c3f5a',
  odziezowy: '#8c6bb8',
  sportowy: '#45a772',
  zabawki: '#ef8a3a',
  pamiatki: '#c9843a',
  'targ-krainy': '#45a772',
  kram: '#c9843a',
  'jubiler-lux': '#2b2f45',
  zegarmistrz: '#2b2f45',
  'dom-mody': '#2b2f45',
  delikatesy: '#4a2f52',
  'poczta-paczki': '#e0a21c',
  paczkarnia: '#ef8a3a',
  rozek: '#e58aa4',
  kwiaciarnia: '#45a772',
  ogrodniczy: '#45a772',
  pasieka: '#e0a21c',
  lemoniada: '#e0a21c',
  wrozka: '#6a4aa8',
  dyskoteka: '#6a4aa8',
  sushi: '#2b2f45',
  bank: '#2b2f45',
  kasyno: '#8c3f5a',
  winiarnia: '#8c3f5a',
  serwistel: '#3f78c4',
  biuropodrozy: '#2f9aa0',
  kosmodrom: '#3f78c4'
}

const polka = computed(() => (sklep.value?.items ?? []).flatMap(({id, price}) => (ITEMS.has(id) ? [{...ITEMS.get(id)!, price}] : [])))
const maStroje = computed(() => polka.value.some(i => isWear(i.id)))
const rzecz = computed(() => polka.value.find(i => i.id === wybrane.value) ?? null)
const ubranie = computed(() => rzecz.value !== null && isWear(rzecz.value.id))

const ileMam = (i: ItemType): number =>
  isWear(i.id)
    ? Number(ui.me?.wardrobe.includes(i.id))
    : i.kind === 'pojazd'
      ? Number(ui.me?.gears?.includes(i.id.slice(5) as GearId) ?? false)
      : (ui.me?.items[i.id] ?? 0)
const komplet = (i: ItemType): boolean => !i.once && ileMam(i) > 0
const zamkniete = (i: ItemType): boolean => (i.level ?? 1) > (ui.me?.level ?? 1)
const naSobie = computed(() => ubranie.value && Object.values(profile.look.wear).includes(wybrane.value!))

async function wejdz(): Promise<void> {
  const wynik = await act({t: 'sklep', id: props.id})
  if (!wynik?.shop) {
    openPanel(null)
    return
  }
  sklep.value = wynik.shop
  if (wynik.shop.items.length === 0) strona.value = 'towary'
  // Na dzień dobry leży coś, czego jeszcze nie ma i na co już wolno
  wybrane.value ??= (polka.value.find(i => !komplet(i) && !zamkniete(i)) ?? polka.value[0])?.id ?? null
}

// --- Znaleziska z kieszeni ---

const skupuje = computed(() => sklep.value !== null && Object.hasOwn(TRADERS, sklep.value.type))
const znaleziska = computed(() => pocketWorth(ui.me?.pocket ?? {}))
const sztuk = computed(() => Object.values(ui.me?.pocket ?? {}).reduce((sum, n) => sum + n, 0))

// --- Przymierzalnia ---

const plotno = ref<HTMLCanvasElement>()
let lustro: Lustro | null = null
let ostatni: number | null = null
const SZTUCZKI: Partial<Record<Slot, Trick>> = {glowa: 'czapka', oczy: 'okulary', tors: 'obrot', wierzch: 'obrot', calosc: 'obrot'}

watch(
  [() => maStroje.value && strona.value === 'polki', wybrane],
  async ([jest]) => {
    await nextTick()
    if (!jest || !plotno.value) {
      lustro?.dispose()
      lustro = null
      return
    }
    const look = wybrane.value ? tryOn({...profile.look}, wybrane.value) : profile.look
    if (lustro) lustro.dress(look, SZTUCZKI[garment(wybrane.value ?? undefined)?.slot ?? 'nogi'] ?? 'podskok')
    else {
      try {
        lustro = new Lustro(plotno.value, look)
      } catch (blad) {
        // Bez kolejnego kontekstu WebGL zostają obrazki na półkach
        console.error('[przymierzalnia]', blad)
      }
    }
  },
  {flush: 'post'}
)

function zlap(e: PointerEvent): void {
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  ostatni = e.clientX
  lustro?.grab(true)
}
function kreci(e: PointerEvent): void {
  if (ostatni === null) return
  lustro?.turn((e.clientX - ostatni) * 0.014)
  ostatni = e.clientX
}
function pusc(): void {
  ostatni = null
  lustro?.grab(false)
}

onMounted(wejdz)
onBeforeUnmount(() => {
  lustro?.dispose()
  lustro = null
})

// --- Zakupy ---

const zajete = ref(false)
async function kup(): Promise<void> {
  if (!rzecz.value || zajete.value) return
  zajete.value = true
  await act({t: 'kup', shop: props.id, item: rzecz.value.id, count: 1})
  zajete.value = false
}

function zaloz(): void {
  if (!wybrane.value || !wearable(wybrane.value, ui.me?.wardrobe ?? [])) return
  profile.look = tryOn({...profile.look}, wybrane.value)
  sendProfile()
  lustro?.dress(profile.look, 'taniec')
}
const uzyj = (): void => void act({t: 'uzyj', item: wybrane.value!})
</script>

<template>
  <Arkusz
    :tytul="tr(typ?.name ?? 'Sklep')"
    :podtytul="sklep ? czyj : ''"
    szeroki
    class="kram"
    :style="{'--markiza': MARKIZY[sklep?.type ?? ''] ?? '#d8443a'}"
  >
    <template #gora>
      <div class="markiza" aria-hidden="true" />
      <div v-if="sklep?.goods && polka.length" class="zakladki" role="tablist" data-zakladki>
        <button type="button" role="tab" data-karta="polki" :aria-selected="strona === 'polki'" @click="strona = 'polki'">
          <Ikona znak="sklep" /> {{ tr('Półki') }}
        </button>
        <button type="button" role="tab" data-karta="towary" :aria-selected="strona === 'towary'" @click="strona = 'towary'">
          <Ikona znak="zbierz" /> {{ tr('Towary krain') }}
        </button>
      </div>

      <!-- Pieniądze za to, co się znalazło, są na samej górze: to pierwszy zarobek w grze -->
      <button
        v-if="skupuje && znaleziska"
        type="button"
        class="skup"
        data-krok="sprzedaj-znaleziska"
        @click="act({t: 'sprzedaj-znaleziska', shop: id})"
      >
        <Ikona znak="zbierz" />
        <span>{{ tr('Sprzedaj {n} {n|znalezisko|znaleziska|znalezisk}', {n: sztuk}) }}</span>
        <b class="liczba">+{{ kwota(znaleziska) }}</b>
      </button>

      <div v-if="strona === 'polki' && rzecz" class="lada">
        <div class="okaz">
          <div
            v-show="ubranie"
            class="lustro"
            @pointerdown="zlap"
            @pointermove="kreci"
            @pointerup="pusc"
            @pointercancel="pusc"
            @lostpointercapture="pusc"
          >
            <canvas v-if="maStroje" ref="plotno" aria-hidden="true" />
          </div>
          <Rzecz v-if="!ubranie" :id="rzecz.id" :key="rzecz.id" class="duza" :wys="uklad.ciasno ? 116 : 178" />
        </div>
        <div class="opis">
          <h3>{{ tr(rzecz.name) }}</h3>
          <p v-if="whatFor(rzecz)" class="daje"><Ikona znak="gotowe" /> {{ say(whatFor(rzecz)!) }}</p>
          <p class="zart">{{ tr(rzecz.joke) }}</p>
          <div v-if="komplet(rzecz)" class="rzad">
            <span class="masz"><Ikona znak="gotowe" /> {{ naSobie ? tr('Masz na sobie') : tr('To już masz') }}</span>
            <button v-if="ubranie && !naSobie" type="button" class="guzik pelny" data-start @click="zaloz">{{ tr('Załóż') }}</button>
            <button v-else-if="rzecz.show" type="button" class="guzik pelny" data-start @click="uzyj">
              {{ ui.me?.show === rzecz.id ? tr('Schowaj') : tr('Pokaż wszystkim') }}
            </button>
            <button v-else-if="usable(rzecz)" type="button" class="guzik pelny" data-start @click="uzyj">{{ tr('Użyj') }}</button>
          </div>
          <template v-else>
            <Bilet :opis="tr('Kup')" :cena="rzecz.price" :poziom="rzecz.level" :czeka="zajete" data-start @kup="kup" />
            <div v-if="ileMam(rzecz)" class="rzad">
              <span class="masz">{{ tr('Masz {n}', {n: ileMam(rzecz)}) }}</span>
              <button v-if="usable(rzecz)" type="button" class="guzik" @click="uzyj">{{ tr('Użyj') }}</button>
            </div>
          </template>
        </div>
      </div>
    </template>

    <ul v-if="strona === 'polki'" class="regal">
      <li v-for="i in polka" :key="i.id">
        <button type="button" :aria-pressed="wybrane === i.id" :class="{mam: komplet(i), zamkniete: zamkniete(i)}" @click="wybrane = i.id">
          <span class="stoi"><Rzecz :id="i.id" :wys="uklad.ciasno ? 74 : 88" /></span>
          <span class="nazwa">{{ tr(i.name) }}</span>
          <span v-if="komplet(i)" class="metka ok"><Ikona znak="gotowe" /> {{ tr('Masz') }}</span>
          <span v-else-if="zamkniete(i)" class="metka brak"><Ikona znak="klodka" /> {{ tr('Poziom {n}', {n: i.level!}) }}</span>
          <span v-else class="metka liczba" :class="{brak: i.price > (ui.me?.money ?? 0)}">{{ kwota(i.price) }}</span>
          <b v-if="i.once && ileMam(i)" class="ile liczba">{{ ileMam(i) }}</b>
        </button>
      </li>
    </ul>
    <Towary v-else-if="sklep" :sklep="sklep" @zmiana="wejdz" />
  </Arkusz>
</template>

<style scoped>
/* Płócienna markiza: pasy i ząbki na dole */
.markiza {
  flex: none;
  height: 26px;
  margin-bottom: -10px;
  position: relative;
  z-index: 1;
  background: repeating-linear-gradient(90deg, var(--markiza) 0 28px, #fff8e8 28px 56px);
  mask:
    linear-gradient(#000 0 0) 0 0 / 100% 14px no-repeat,
    radial-gradient(14px 12px at 14px 14px, #000 97%, #0000) 0 0 / 28px 100% repeat-x;
  filter: drop-shadow(0 3px 2px rgb(27 35 56 / 0.3));
}

.zakladki {
  --ikona: 18px;
  flex: none;
  padding: 12px 12px 0;
}

.zakladki button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
}

.skup {
  --ikona: 24px;
  display: flex;
  flex: none;
  align-items: center;
  gap: 11px;
  min-height: 54px;
  margin: 14px 14px 10px;
  padding: 7px 16px 6px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: var(--zolty);
  color: var(--druk);
  box-shadow: 0 4px 0 var(--zolty-c);
  font: 740 22px/1 var(--napis);
  text-align: left;
}

.skup:active {
  translate: 0 3px;
  box-shadow: 0 1px 0 var(--zolty-c);
}

.skup span {
  flex: 1;
}

.skup b {
  font-size: 27px;
}

/* Ściana sklepu w pasy, a pod nią drewniany blat */
.lada {
  position: relative;
  display: flex;
  flex: none;
  align-items: stretch;
  gap: 18px;
  padding: 18px 20px 26px 12px;
  background:
    linear-gradient(#e9b974 0 5px, #c98f4a 5px 9px, #a8733f 0) bottom / 100% 18px no-repeat,
    repeating-linear-gradient(90deg, #dcebee 0 26px, #d0e3e8 26px 52px);
}

.okaz {
  position: relative;
  display: grid;
  flex: none;
  place-items: end center;
  width: 210px;
  min-height: 196px;
  margin-bottom: -16px;
}

.lustro {
  position: absolute;
  inset: -14px 0 0;
  cursor: var(--mysz-chwyt);
  touch-action: none;
}

.lustro:active {
  cursor: var(--mysz-trzyma);
}

.lustro canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.duza {
  animation: poloz 0.45s var(--sprezyna);
}

@keyframes poloz {
  from {
    translate: 0 -26px;
    scale: 0.9;
  }
}

.opis {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-content: start;
  gap: 8px;
  min-width: 0;
  max-width: 460px;
}

.opis h3 {
  font: 800 32px/1 var(--napis);
}

.daje {
  --ikona: 17px;
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--zielen-c);
  font: 700 20px/1.1 var(--napis);
}

.zart {
  flex: 1;
  color: #46506a;
  font-size: 16px;
}

.masz {
  --ikona: 16px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--zielen-c);
  font: 720 20px/1 var(--napis);
}

.regal {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(124px, 1fr));
  gap: 0 12px;
  padding: 14px 4px 12px;
}

.regal li {
  position: relative;
  display: flex;
}

.regal button {
  position: relative;
  display: grid;
  grid-template-rows: auto 1fr auto;
  justify-items: center;
  width: 100%;
  margin-bottom: 14px;
  padding: 0 0 4px;
  border: 0;
  background: none;
  font: 690 18px/1.02 var(--napis);
  text-align: center;
}

/* Deska biegnie przez całą półkę, więc wychodzi poza kafelek o odstęp */
.stoi {
  position: relative;
  display: grid;
  place-items: end center;
  width: 100%;
  padding: 10px 0 9px;
  transition: translate 0.35s var(--sprezyna);
}

.regal li::before {
  position: absolute;
  top: 96px;
  right: -6px;
  left: -6px;
  height: 13px;
  background: linear-gradient(#e2b271 0 6px, #b98147 6px);
  box-shadow: 0 5px 6px -3px rgb(27 35 56 / 0.3);
  content: '';
}

.regal button:hover .stoi,
.regal [aria-pressed='true'] .stoi {
  translate: 0 -5px;
}

.regal [aria-pressed='true'] .stoi::before {
  position: absolute;
  z-index: -1;
  inset: 4px 6px 6px;
  border-radius: 12px;
  corner-shape: bevel;
  background: #cfe4ea;
  box-shadow: inset 0 0 0 2.5px var(--granat-j);
  content: '';
}

.regal button:focus-visible {
  outline-offset: -2px;
}

.zamkniete .stoi {
  filter: grayscale(0.85) opacity(0.6);
}

.nazwa {
  align-self: start;
  padding: 9px 2px 5px;
  text-wrap: balance;
}

.metka {
  --ikona: 14px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px 4px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--karton);
  box-shadow: 0 2px 0 var(--karton-c);
  font: 740 19px/1 var(--napis);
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

.ile {
  position: absolute;
  top: 6px;
  right: 10px;
  min-width: 25px;
  padding: 5px 5px 3px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--granat);
  color: #fff;
  font: 760 17px/1 var(--napis);
}

/* Na telefonie lada i regał potrzebują prawie całego ekranu */
.ciasno .arkusz.kram.szeroki {
  height: 82dvh;
  max-height: 82dvh;
}

.lezy .arkusz.kram.szeroki {
  height: auto;
  max-height: none;
}

.ciasno .lada {
  gap: 10px;
  padding: 16px 14px 22px 4px;
}

.ciasno .okaz {
  width: 126px;
  min-height: 150px;
}

.ciasno .opis h3 {
  font-size: 26px;
}

.ciasno .zart {
  font-size: 15px;
  line-height: 1.25;
}

.ciasno .regal {
  grid-template-columns: repeat(auto-fill, minmax(98px, 1fr));
}

.ciasno .regal li::before {
  top: 82px;
}

.lezy .okaz {
  width: 96px;
  min-height: 110px;
}

.lezy .zart {
  display: none;
}
</style>
