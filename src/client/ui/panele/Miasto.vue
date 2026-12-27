<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {PRICE_MAX, PRICE_MIN} from '../../../shared/balance.ts'
import {GOODS, type Goods} from '../../../shared/catalog/types.ts'
import type {TownDetails} from '../../../shared/protocol.ts'
import {act, actions, openPanel, serverNow, ui, useTool} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'
import {DO_RANGI, ile, kwota, liczba, nastepnaRanga, odmien, rangaMiasta} from '../slowa.ts'
import Tor from '../Tor.vue'

const props = defineProps<{id: number}>()

const info = computed(() => world.towns.get(props.id))
const d = ref<TownDetails>()
let zegar = 0

/** Pierwsze pytanie może powiedzieć, czemu się nie udało, a ciche odświeżanie w tle już nie */
async function odswiez(glosno = false): Promise<void> {
  const wynik = glosno ? await act({t: 'miasto', town: props.id}) : await actions.act({t: 'miasto', town: props.id})
  if (wynik && 'town' in wynik && wynik.town) d.value = wynik.town
}
onMounted(() => {
  void odswiez(true)
  zegar = window.setInterval(() => void odswiez(), 4000)
})
onBeforeUnmount(() => clearInterval(zegar))

const moje = computed(() => info.value != null && info.value.owner === ui.me?.id)
const ludnosc = computed(() => Math.floor(d.value?.population ?? info.value?.population ?? 0))
const ranga = computed(() => nastepnaRanga(ludnosc.value))
const cena = computed(() => (d.value ?? info.value)?.price ?? null)

/** Jedno zdanie o tym, co teraz trzyma miasto za kostki */
const hamulec = computed(() => {
  const m = d.value
  if (!m) return null
  if (m.population >= m.housing * 0.97) return {ikona: 'dom', tekst: 'Brakuje mieszkań. Poszerz granice przy drodze albo postaw blok.'}
  if (m.jobs > 0 && m.staff < m.jobs * 0.6) return {ikona: 'praca', tekst: 'Fabryki czekają na ludzi. Dowieź pasażerów.'}
  if (m.mood < 0.1) return {ikona: 'nastroj', tekst: 'Park albo targowisko przyspieszy przeprowadzki.'}
  return null
})
const towary = computed(() =>
  (Object.entries(d.value?.stock ?? {}) as [Goods, number][]).filter(([, n]) => n >= 1).map(([g, n]) => ({g, n, ...GOODS[g]}))
)

const mnoznik = ref<number | null>(null)
const pokazany = computed(() => mnoznik.value ?? d.value?.priceFactor ?? 2)
async function wycen(): Promise<void> {
  if (mnoznik.value === null) return
  await act({t: 'cena-miasta', town: props.id, factor: mnoznik.value})
  await odswiez()
  mnoznik.value = null
}

async function kup(): Promise<void> {
  if (cena.value !== null && (await act({t: 'kup-miasto', town: props.id, price: cena.value}))) await odswiez()
}
const ochrona = computed(() => Math.ceil(((d.value?.protectedUntil ?? 0) - serverNow()) / 60_000))
const czemuNie = computed(() =>
  ochrona.value > 0
    ? `Świeżo po zakupie. Pod ochroną jeszcze ${ile(Math.min(60, ochrona.value), 'minutę', 'minuty', 'minut')}.`
    : moje.value
      ? 'To twoje jedyne miasto, a ostatniego nikt nie może odkupić.'
      : 'To jedyne miasto tej osoby, a ostatniego nikomu się nie zabiera.'
)
const czesc = (a: number, b: number): number => (b > 0 ? Math.min(1, a / b) : 0)
</script>

<template>
  <Arkusz
    v-if="info"
    rodzaj="miasto"
    :tytul="info.name"
    :podtytul="`${rangaMiasta(ludnosc)}, ${moje ? 'twoje' : info.ownerName ? `burmistrzuje ${info.ownerName}` : 'bez burmistrza'}`"
    :zmiana="moje ? 24 : undefined"
    @nazwij="name => act({t: 'nazwij-miasto', town: id, name})"
  >
    <section class="sekcja">
      <p class="ludnosc"><b class="liczba">{{ liczba(ludnosc) }}</b> {{ odmien(ludnosc, 'mieszkaniec', 'mieszkańców', 'mieszkańców') }}</p>
      <template v-if="ranga">
        <Tor :ile="ludnosc - ranga.od" :z="ranga.prog - ranga.od" :opis="`Droga do rangi ${ranga.nazwa}`" />
        <p class="cicho">Do {{ DO_RANGI[ranga.nazwa] }} brakuje {{ ile(ranga.prog - ludnosc, 'osoby', 'osób', 'osób') }}</p>
      </template>
      <p v-else class="cicho">Większej rangi już nie ma.</p>
    </section>

    <section v-if="d" class="sekcja">
      <dl>
        <div>
          <dt><Ikona znak="dom" /> Mieszkania</dt>
          <dd class="miara" :class="{pelna: czesc(ludnosc, d.housing) >= 0.97}" :style="{'--czesc': czesc(ludnosc, d.housing)}" />
          <dd class="liczba">
            {{
              d.housing - ludnosc > 0
                ? `${liczba(d.housing - ludnosc)} ${odmien(d.housing - ludnosc, 'wolne', 'wolne', 'wolnych')}`
                : 'pełno'
            }}
          </dd>
        </div>
        <div v-if="d.jobs">
          <dt><Ikona znak="praca" /> Praca</dt>
          <dd class="miara" :style="{'--czesc': czesc(d.staff, d.jobs)}" />
          <dd class="liczba">
            {{
              d.jobs - d.staff >= 1
                ? `${liczba(d.jobs - d.staff)} ${odmien(Math.round(d.jobs - d.staff), 'wakat', 'wakaty', 'wakatów')}`
                : 'obsada'
            }}
          </dd>
        </div>
        <div>
          <dt><Ikona znak="nastroj" /> Nastrój</dt>
          <dd class="miara" :style="{'--czesc': Math.min(1, d.mood)}" />
          <dd class="liczba">rośnie +{{ Math.round(d.mood * 100) }}%</dd>
        </div>
      </dl>
      <p v-if="hamulec" class="rada"><Ikona :znak="hamulec.ikona" /> {{ hamulec.tekst }}</p>
      <ul v-if="towary.length" class="towary">
        <li v-for="t in towary" :key="t.g"><i :style="{background: t.color}" /> {{ t.name }} <b class="liczba">{{ liczba(t.n) }}</b></li>
      </ul>
    </section>

    <template v-if="moje">
      <section class="sekcja">
        <h3>Rozbudowa</h3>
        <div class="rzad">
          <button type="button" class="guzik pelny" data-start @click="openPanel({kind: 'budynki'})">
            <Ikona znak="budynki" /> Postaw budynek
          </button>
          <button type="button" class="guzik" @click="useTool({kind: 'dzialki', town: id})">
            <Ikona znak="granica" /> <span
              >Poszerz granice<template v-if="d">: <b class="liczba">{{ kwota(d.nextPlot) }}</b></template></span
            >
          </button>
        </div>
      </section>
      <section v-if="d" class="sekcja">
        <h3>Cena dla chętnych <span class="liczba wycena">{{ kwota(d.value * pokazany) }}</span></h3>
        <input
          type="range"
          :min="PRICE_MIN"
          :max="PRICE_MAX"
          step="0.1"
          :value="pokazany"
          aria-label="Ile wycen ma kosztować miasto"
          :aria-valuetext="`${pokazany} wyceny, ${kwota(d.value * pokazany)}`"
          @input="mnoznik = Number(($event.target as HTMLInputElement).value)"
          @change="wycen"
        />
        <p class="skala cicho"><span>wycena</span><span>trzy razy tyle</span></p>
        <p class="cicho">{{ cena === null ? czemuNie : 'Kto tyle zapłaci, ten przejmie miasto, a pieniądze trafią do ciebie.' }}</p>
      </section>
    </template>

    <section v-else class="sekcja">
      <h3>Zostań burmistrzem</h3>
      <Bilet v-if="cena !== null" data-start opis="Kup miasto" :cena="cena" @kup="kup" />
      <p v-else>{{ czemuNie }}</p>
    </section>
  </Arkusz>
</template>

<style scoped>
.ludnosc {
  margin-bottom: 8px;
  font: 650 24px/1 var(--napis);
}

.ludnosc b {
  font-size: 46px;
  font-weight: 800;
}

.cicho {
  margin-top: 6px;
}

dl,
dt,
dd {
  margin: 0;
}

dl > div {
  display: grid;
  grid-template-columns: 116px 1fr 92px;
  align-items: center;
  gap: 10px;
  min-height: 36px;
  font: 680 20px/1 var(--napis);
}

dt {
  --ikona: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
}

dd:last-child {
  text-align: right;
}

.miara {
  height: 14px;
  background: linear-gradient(90deg, var(--zielen-c) calc(var(--czesc) * 100%), var(--papier-c) 0);
}

.miara.pelna {
  background: var(--czerwien-c);
}

.rada {
  --ikona: 22px;
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 10px -16px 0;
  padding: 10px 16px;
  background: var(--zolty);
  font-weight: 550;
  line-height: 1.3;
}

.towary {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  margin-top: 12px;
  font: 680 20px/1 var(--napis);
}

.towary li {
  display: flex;
  align-items: center;
  gap: 8px;
}

.towary i {
  width: 16px;
  height: 16px;
  border: 2px solid var(--druk);
}

.guzik {
  --ikona: 20px;
}

.wycena {
  font-size: 27px;
  font-weight: 800;
}

.skala {
  display: flex;
  justify-content: space-between;
  margin: 0;
}
</style>
