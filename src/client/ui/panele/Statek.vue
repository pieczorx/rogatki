<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef} from 'vue'
import {ITEMS} from '../../../shared/catalog/rzeczy.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {statekType} from '../../../shared/catalog/statki.ts'
import {GOODS} from '../../../shared/catalog/types.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {farFrom, FUELS} from '../../../shared/jazda.ts'
import type {PortDetails, PortStop, StatekInfo} from '../../../shared/protocol.ts'
import {
  gangwayOf,
  guestRoom,
  HARBOUR,
  haulMs,
  haulPrice,
  hullOf,
  isPort,
  NAME_LENGTH,
  repairOf,
  resaleOf,
  tripFare
} from '../../../shared/zegluga.ts'
import {statekShape} from '../../render/statki/index.ts'
import {act, openPanel, toast, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import {drogaLawety, gdzieStatek, ileCzasu, naDnie} from '../flotylla.ts'
import Ikona from '../Ikona.vue'
import Obraz from '../Obraz.vue'
import Pasek from '../Pasek.vue'
import Pewne from '../Pewne.vue'
import {kwota, liczba, odleglosc, zl} from '../slowa.ts'
import {uklad} from '../uklad.ts'

const props = defineProps<{id: number}>()

/** O statek z drugiego końca świata trzeba zapytać serwer; to samo pytanie daje spis portów dla lawety */
const zdalny = shallowRef<StatekInfo | null>(null)
const porty = shallowRef<PortStop[]>([])
const tyk = ref(0)
const info = computed(() => (void tyk.value, world.statki.get(props.id)?.info ?? zdalny.value))
const moj = computed(() => info.value?.owner === ui.me?.id)

const port = shallowRef<PortDetails | null>(null)
/** Nabrzeże przy burcie, gdy stoję za sterem tego statku */
function przyNabrzezu(): number | null {
  const s = world.statki.get(props.id)
  if (!s || ui.me?.statek !== props.id || s.info.helm !== ui.me.id || Math.abs(s.v) > 0.5) return null
  const type = statekType(s.info.type)
  const [c, n] = [Math.cos(s.angle), Math.sin(s.angle)]
  for (const b of world.buildings.values()) {
    if (!isPort(b.type) || Math.abs(b.x - s.x) > 14 || Math.abs(b.y - s.y) > 14) continue
    if (hullOf(type).some(([u, v]) => farFrom(buildingType(b.type), b, s.x + c * u - n * v, s.y + n * u + c * v) <= HARBOUR)) return b.id
  }
  return null
}

let spis = 0
async function odswiez(): Promise<void> {
  tyk.value++
  const id = przyNabrzezu()
  port.value = id === null ? null : ((await act({t: 'port', port: id}))?.port ?? null)
  // Spis portów zmienia się rzadko, a liczy się długo
  if (spis++ % 4 || (world.statki.has(props.id) && !moj.value)) return
  const wynik = await act({t: 'statki'})
  zdalny.value = wynik?.statki?.find(s => s.id === props.id) ?? null
  porty.value = wynik?.stops ?? []
}
let zegar = 0
onMounted(() => {
  void odswiez()
  zegar = window.setInterval(odswiez, 1000)
})
onBeforeUnmount(() => clearInterval(zegar))

const typ = computed(() => (info.value ? statekType(info.value.type) : null))
const gdzie = computed(() => (void tyk.value, info.value ? gdzieStatek(info.value) : null))
const naPokladzie = computed(() => ui.me?.statek === props.id)
const wrak = computed(() => (void tyk.value, !!info.value && naDnie(info.value)))
const paliwo = computed(() => (typ.value?.fuel ? FUELS[typ.value.fuel] : null))
const zapas = computed(() => (paliwo.value ? (ui.me?.items[paliwo.value.can] ?? 0) : 0))
const blisko = computed(() => !!typ.value && (gdzie.value?.far ?? 99) <= gangwayOf(typ.value) + typ.value.length / 2)

const wsiadz = async (): Promise<void> => void ((await act({t: 'wsiadz-statek', statek: props.id})) && openPanel(null))
const nazwij = async (name: string): Promise<void> => void ((await act({t: 'nazwij-statek', statek: props.id, name})) && odswiez())
const sprzedaj = async (): Promise<void> => void ((await act({t: 'sprzedaj-statek', statek: props.id})) && openPanel(null))
const dolej = async (): Promise<void> => void ((await act({t: 'uzyj', item: paliwo.value!.can})) && odswiez())

// --- Nabrzeże ---

const wolne = computed(() => (typ.value && !info.value?.guests ? guestRoom(typ.value) : 0))
const zaladunek = computed(() => {
  const {hold = 0} = typ.value ?? {}
  if (!port.value || (info.value?.cargo && info.value.cargo.goods !== port.value.goods)) return 0
  const stac = Math.floor((ui.me?.money ?? 0) / Math.max(1, port.value.price))
  return Math.max(0, Math.min(hold - (info.value?.cargo?.n ?? 0), port.value.stock, stac))
})
const zabierz = async (to: number | null): Promise<void> => {
  if (!(await act({t: 'zabierz-gosci', port: port.value!.id, to}))) return
  toast(
    to === null ? tr('Turyści na pokładzie. Wysiądą na każdym innym pomoście.') : tr('Mieszkańcy na pokładzie. Czekają na drugi brzeg.'),
    'dobrze'
  )
  void odswiez()
}
const zaladuj = async (): Promise<void> =>
  void ((await act({t: 'zaladuj-statek', port: port.value!.id, count: zaladunek.value})) && odswiez())
const wysadz = async (): Promise<void> => void ((await act({t: 'wysadz-gosci'})) && odswiez())
async function rozladuj(): Promise<void> {
  const wynik = await act({t: 'rozladuj-statek', port: port.value!.id})
  if (!wynik) return
  toast(tr('Sprzedane za {cena:zl}', {cena: wynik.money ?? 0}), 'dobrze')
  void odswiez()
}

// --- Przewóz ---

const cele = computed(() => {
  const s = info.value
  const t = typ.value
  if (!s || !t) return []
  return porty.value
    .map(p => {
      const far = Math.hypot(p.x - s.x, p.y - s.y)
      const rail = p.rail.includes(s.id)
      return {...p, far, tor: rail, cena: haulPrice(t, far, rail), czas: haulMs(t, far, rail), drogo: haulPrice(t, far)}
    })
    .filter(p => p.far > 12 && p.fits.includes(s.id))
    .sort((a, b) => a.far - b.far)
})
const cel = ref<number | null>(null)
const wybrany = computed(() => cele.value.find(c => c.id === cel.value) ?? cele.value[0] ?? null)
async function wiez(): Promise<void> {
  if (!wybrany.value || !(await act({t: 'przewiez-statek', statek: props.id, to: wybrany.value.id}))) return
  toast(wybrany.value.tor ? tr('Statek na platformie. Jedzie własnym torem.') : tr('Statek na lawecie. Damy znać, gdy dojedzie.'), 'dobrze')
  spis = 0
  void odswiez()
}
</script>

<template>
  <Arkusz
    v-if="info && typ"
    :tytul="info.name"
    :podtytul="
      moj ? (info.name === tr(typ.name) ? undefined : tr(typ.name)) : tr('{co}, armator: {kto}', {co: tr(typ.name), kto: info.ownerName})
    "
    :zmiana="moj ? NAME_LENGTH : undefined"
    @nazwij="nazwij"
  >
    <template #gora>
      <div class="woda" :class="{sucho: info.hauled}">
        <Obraz
          :klucz="`statek|${info.type}|${info.color}`"
          :ksztalt="() => statekShape(info!.type, info!.color)"
          :szer="uklad.ciasno ? 250 : 340"
          :wys="uklad.ciasno ? 96 : 150"
          widok="skos"
          :opis="tr(typ.name)"
          :class="{wrak: info.sunk !== undefined}"
        />
      </div>
    </template>

    <section v-if="info.hauled && info.haul" class="sekcja jedzie">
      <p class="gdzie">
        <Ikona :znak="info.haul.rail ? 'pociag' : 'laweta'" />
        {{ info.haul.rail ? tr('Jedzie pociągiem') : tr('Jedzie na lawecie') }}
        <b class="liczba">{{ (void tyk, ileCzasu(info.hauled - Date.now() - ui.clockShift)) }}</b>
      </p>
      <div class="droga"><i :style="{width: `${(void tyk, drogaLawety(info) * 100)}%`}" /></div>
    </section>

    <section v-else-if="wrak" class="sekcja">
      <p class="gdzie"><Ikona znak="kotwica" /> {{ tr('Leży na dnie') }}</p>
      <p class="cicho">{{ tr('Każda stocznia go wyłowi i załata za {cena}.', {cena: kwota(repairOf(typ))}) }}</p>
    </section>

    <section v-else class="sekcja">
      <Pasek
        v-if="paliwo"
        :nazwa="tr(paliwo.name)"
        :ile="info.fuel"
        :maks="1"
        :napis="info.fuel ? `${liczba((info.fuel * (typ.range ?? 0)) / 100)} km` : tr('pusto')"
      />
      <p class="gdzie">
        <Ikona v-if="!naPokladzie && gdzie" znak="strzalka" :style="{rotate: `${gdzie.kat}deg`}" />
        <Ikona v-else znak="kotwica" />
        {{ gdzie?.napis }}
        <small v-if="info.guests">{{ tr('{n} {n|gość|gości|gości} na pokładzie', {n: info.guests.n}) }}</small>
        <small v-if="info.cargo">{{ tr(GOODS[info.cargo.goods].name) }}: {{ info.cargo.n }}/{{ typ.hold }}</small>
      </p>
      <div v-if="moj && ((!naPokladzie && blisko) || (zapas && info.fuel < 0.99))" class="rzad">
        <button v-if="!naPokladzie && blisko" type="button" class="guzik pelny" data-start @click="wsiadz">
          <Ikona znak="wsiadz" /> {{ tr('Na pokład') }}
        </button>
        <button v-if="paliwo && zapas && info.fuel < 0.99 && (naPokladzie || blisko)" type="button" class="guzik" @click="dolej">
          <Ikona znak="plus" /> {{ tr(ITEMS.get(paliwo.can)!.name) }} ({{ zapas }})
        </button>
      </div>
    </section>

    <section v-if="port" class="sekcja nabrzeze">
      <h3>{{ tr('Na nabrzeżu') }}</h3>
      <button v-if="info.guests" type="button" class="oferta" @click="wysadz">
        <Ikona znak="ludzie" />
        <span>{{ tr('Wysadź gości tutaj') }}<small>{{ tr('Bez zapłaty i bez uśmiechu') }}</small></span>
      </button>
      <template v-else-if="wolne">
        <button type="button" class="oferta" :disabled="!port.tourists" @click="zabierz(null)">
          <Ikona znak="aparat" />
          <span>
            {{ port.tourists ? tr('Zabierz turystów: {n}', {n: Math.min(wolne, port.tourists)}) : tr('Turyści dopiero jedzą lody') }}
            <small>{{ tr('Na dowolny inny pomost, {cena} od osoby za kilometr', {cena: zl(tripFare(typ, 100))}) }}</small>
          </span>
        </button>
        <button v-if="port.ferry" type="button" class="oferta" :disabled="!port.ferry.n" @click="zabierz(port.ferry.to)">
          <Ikona znak="ludzie" />
          <span>
            {{ tr('Prom dla mieszkańców: {n}', {n: Math.min(wolne, port.ferry.n)}) }}
            <small>
              {{
                port.ferry.name
                  ? tr('{gdzie}, mostu nie ma. {cena} od osoby.', {gdzie: port.ferry.name, cena: zl(port.ferry.pay)})
                  : tr('Na drugi brzeg, mostu nie ma. {cena} od osoby.', {cena: zl(port.ferry.pay)})
              }}
            </small>
          </span>
        </button>
      </template>
      <button v-if="port.offer" type="button" class="oferta zysk" @click="rozladuj">
        <Ikona znak="towary" />
        <span>{{ tr('Sprzedaj ładunek za {cena}', {cena: kwota(port.offer)}) }}</span>
      </button>
      <Bilet
        v-if="typ.hold && zaladunek > 0"
        :opis="tr('Załaduj: {co}, {n} szt.', {co: tr(GOODS[port.goods].name), n: zaladunek})"
        :cena="zaladunek * port.price"
        @kup="zaladuj"
      />
      <p v-else-if="typ.hold && info.cargo?.goods === port.goods" class="cicho">
        {{ tr('Tego mają tu po uszy. Kupią dopiero w innej krainie.') }}
      </p>
    </section>

    <section v-if="moj && !info.hauled && info.sunk === undefined" class="sekcja przewoz">
      <h3>{{ tr('Przewóz lądem') }}</h3>
      <p v-if="!wybrany" class="cicho">{{ tr('Laweta jeździ do odkrytych stoczni i własnych pomostów. Najpierw trzeba jakiś mieć.') }}</p>
      <template v-else>
        <ul class="cele przewijane">
          <li v-for="c in cele" :key="c.id">
            <button type="button" class="cel" :aria-pressed="c.id === wybrany.id" @click="cel = c.id">
              <Ikona :znak="c.tor ? 'pociag' : c.mine ? 'kotwica' : 'narzedzia'" />
              <span>{{ c.town || tr(buildingType(c.type).name) }}<small>{{ odleglosc(c.far) }}, {{ ileCzasu(c.czas) }}</small></span>
              <b class="liczba">{{ kwota(c.cena) }}</b>
            </button>
          </li>
        </ul>
        <Bilet
          :opis="wybrany.tor ? tr('Wyślij własną koleją') : tr('Wyślij lawetą')"
          :cena="wybrany.cena"
          :powod="info.guests ? tr('goście nie zmieszczą się na lawecie') : undefined"
          @kup="wiez"
        />
        <p class="cicho">
          {{
            wybrany.tor
              ? tr('Własne tory łączą oba porty. Lawetą byłoby {cena}.', {cena: kwota(wybrany.drogo)})
              : tr('Własny przystanek przy obu portach i tor między nimi obniżą cenę do jednej piątej.')
          }}
        </p>
      </template>
    </section>

    <template v-if="moj && !info.hauled && info.sunk === undefined" #dol>
      <Pewne
        ikona="kosz"
        :opis="tr('Sprzedaj za {cena}', {cena: kwota(resaleOf(typ))})"
        :pytanie="tr('Na pewno sprzedać?')"
        :disabled="info.helm !== null && info.helm !== ui.me?.id"
        @tak="sprzedaj"
      />
    </template>
  </Arkusz>
</template>

<style scoped>
.woda {
  display: grid;
  justify-items: center;
  overflow: clip;
  padding: 12px 12px 2px;
  background: linear-gradient(#d7eef7 58%, #7cc4e0 58% 62%, #4fa6cb 62%);
}

.sucho {
  background: linear-gradient(#d7eef7 66%, #8d929c 66% 70%, #565c6e 70%);
}

.wrak {
  rotate: 9deg;
  translate: 0 22px;
  filter: grayscale(0.6) brightness(0.85);
}

h3 {
  margin-bottom: 8px;
  font-size: 23px;
}

.gdzie {
  --ikona: 18px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  margin: 8px 0 10px;
  font: 720 21px/1 var(--napis);
}

.gdzie small {
  padding: 4px 9px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--papier-c);
  font: 700 17px/1 var(--napis);
}

.gdzie b {
  margin-left: auto;
}

.cicho {
  margin: 6px 0 4px;
  color: var(--szary);
  font-size: 16px;
  text-wrap: pretty;
}

.droga {
  height: 14px;
  margin-bottom: 10px;
  background: repeating-linear-gradient(90deg, #ddd2ba 0 12px, transparent 12px 16px);
}

.droga i {
  display: block;
  height: 100%;
  background: repeating-linear-gradient(90deg, var(--zolty-c) 0 12px, transparent 12px 16px);
  transition: width 1s linear;
}

.nabrzeze {
  display: grid;
  gap: 8px;
}

.oferta,
.cel {
  --ikona: 22px;
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 52px;
  padding: 8px 12px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  font: 740 20px/1.05 var(--napis);
  text-align: left;
  transition: translate 0.3s var(--sprezyna);
}

.oferta:not(:disabled):hover,
.cel:hover {
  translate: 0 -1px;
}

.oferta:disabled {
  opacity: 0.6;
}

.zysk {
  background: var(--zielen);
  color: #fff;
  box-shadow: 0 3px 0 #1c5a3a;
}

:is(.oferta, .cel) span {
  flex: 1;
  min-width: 0;
}

:is(.oferta, .cel) small {
  display: block;
  margin-top: 3px;
  color: var(--szary);
  font: 620 16px/1.1 var(--napis);
}

.cele {
  display: grid;
  gap: 6px;
  max-height: 178px;
  margin: 0 -4px 10px;
  padding: 1px 4px 5px;
}

.cel[aria-pressed='true'] {
  background: var(--zolty);
  box-shadow: 0 3px 0 var(--zolty-c);
}

.cel[aria-pressed='true'] small {
  color: inherit;
}

.cel:focus-visible {
  outline-offset: -4px;
}
</style>
