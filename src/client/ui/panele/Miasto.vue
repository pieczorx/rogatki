<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {GROWTH, PRICE_MAX, PRICE_MIN} from '../../../shared/balance.ts'
import {GOODS, type Goods} from '../../../shared/catalog/types.ts'
import type {TownDetails} from '../../../shared/protocol.ts'
import {act, actions, openPanel, serverNow, ui, useTool} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Bryla from '../Bryla.vue'
import type {NazwaBryly} from '../bryly.ts'
import Ikona from '../Ikona.vue'
import Obraz from '../Obraz.vue'
import Scena from '../Scena.vue'
import {panorama, skrzynia} from '../sceny.ts'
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
const naGodzine = computed(() => Math.round((d.value?.pace ?? 0) * 60))
const cena = computed(() => (d.value ?? info.value)?.price ?? null)

/** Jedno zdanie o tym, co teraz trzyma miasto za kostki */
const hamulec = computed((): {ikona: NazwaBryly; tekst: string} | null => {
  const m = d.value
  if (!m) return null
  if (m.population >= m.housing * 0.97) return {ikona: 'dom', tekst: 'Brakuje mieszkań. Poszerz granice przy drodze albo postaw blok.'}
  if (m.pace < GROWTH * (1 + m.mood) * 0.3)
    return {
      ikona: 'ludzie',
      tekst: m.pace * 60 < 1 ? 'Przybywa ludzi tylko tam, dokąd jeżdżą pociągi.' : 'Pociągi dowożą za mało ludzi. Dołącz następne wsie.'
    }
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

/** Trzy rzeczy, od których miasto rośnie: figurka, jedno słowo i słupek */
const wskazniki = computed((): {id: NazwaBryly; nazwa: string; ile: string; slowo: string; czesc: number; zle: boolean}[] => {
  const m = d.value
  if (!m) return []
  const wolne = Math.max(0, m.housing - ludnosc.value)
  const wakaty = Math.max(0, Math.round(m.jobs - m.staff))
  return [
    {
      id: 'dom',
      nazwa: 'Mieszkania',
      ile: wolne ? liczba(wolne) : 'pełno',
      slowo: wolne ? odmien(wolne, 'wolne', 'wolne', 'wolnych') : 'mieszkań brak',
      czesc: czesc(ludnosc.value, m.housing),
      zle: czesc(ludnosc.value, m.housing) >= 0.97
    },
    {
      id: 'praca',
      nazwa: 'Praca',
      ile: m.jobs ? (wakaty ? liczba(wakaty) : 'obsada') : 'brak',
      slowo: m.jobs ? (wakaty ? odmien(wakaty, 'wakat', 'wakaty', 'wakatów') : 'w komplecie') : 'zakładów',
      czesc: czesc(m.staff, m.jobs),
      zle: m.jobs > 0 && m.staff < m.jobs * 0.6
    },
    {
      id: 'nastroj',
      nazwa: 'Nastrój',
      ile: `+${Math.round(m.mood * 100)}%`,
      slowo: 'szybciej rośnie',
      czesc: Math.min(1, m.mood),
      zle: m.mood < 0.1
    }
  ]
})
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
    <template #gora>
      <Scena :klucz="`miasto:${id}:${rangaMiasta(ludnosc)}`" :ksztalt="kadr => panorama(ludnosc, id, kadr)" :wys="186">
        <p class="ludnosc szklo">
          <b class="liczba">{{ liczba(ludnosc) }}</b> {{ odmien(ludnosc, 'mieszkaniec', 'mieszkańców', 'mieszkańców') }}
        </p>
      </Scena>
    </template>

    <section class="sekcja">
      <template v-if="ranga">
        <Tor :ile="ludnosc - ranga.od" :z="ranga.prog - ranga.od" :opis="`Droga do rangi ${ranga.nazwa}`" />
        <p class="cicho">
          Do {{ DO_RANGI[ranga.nazwa] }} brakuje {{ ile(ranga.prog - ludnosc, 'osoby', 'osób', 'osób')
          }}<template v-if="naGodzine">, a przybywa {{ ile(naGodzine, 'osoba', 'osoby', 'osób') }} na godzinę</template>
        </p>
      </template>
      <p v-else class="cicho">Większej rangi już nie ma.</p>
    </section>

    <section v-if="d" class="sekcja">
      <ul class="wskazniki">
        <li v-for="w in wskazniki" :key="w.id" :class="{zle: w.zle}" :title="w.nazwa">
          <Bryla :znak="w.id" :wys="56" :opis="w.nazwa" />
          <b class="liczba">{{ w.ile }}</b>
          <span>{{ w.slowo }}</span>
          <i :style="{'--czesc': w.czesc}" />
        </li>
      </ul>
      <p v-if="hamulec" class="rada plakat"><Bryla :znak="hamulec.ikona" :wys="46" /> {{ hamulec.tekst }}</p>
      <ul v-if="towary.length" class="towary">
        <li v-for="t in towary" :key="t.g">
          <Obraz :klucz="`towar:${t.color}`" :ksztalt="() => skrzynia(t.color)" :szer="38" :wys="36" /> {{ t.name }}
          <b class="liczba">{{ liczba(t.n) }}</b>
        </li>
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
      <Bilet v-if="cena !== null" data-start :opis="`Kup ${ludnosc < 150 ? rangaMiasta(ludnosc) : 'miasto'}`" :cena="cena" @kup="kup" />
      <p v-else>{{ czemuNie }}</p>
    </section>
  </Arkusz>
</template>

<style scoped>
.ludnosc {
  --faza: 10px;
  display: flex;
  align-items: baseline;
  gap: 7px;
  padding: 5px 14px 4px 12px;
  font: 680 21px/1 var(--napis);
}

.ludnosc b {
  font-size: 36px;
  font-weight: 840;
}

.cicho {
  margin-top: 6px;
}

.wskazniki {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 9px;
  padding-top: 14px;
}

.wskazniki li {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 2px;
  padding: 0 6px 16px;
  border-radius: 11px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  font: 680 18px/1 var(--napis);
  color: var(--szary);
  text-align: center;
}

/* Figurka stoi na kafelku, a nie w nim */
.wskazniki .bryla {
  margin: -18px 0 0;
}

.wskazniki b {
  color: var(--druk);
  font-size: 28px;
  font-weight: 820;
}

.wskazniki i {
  position: absolute;
  right: 12px;
  bottom: 6px;
  left: 12px;
  height: 5px;
  background: linear-gradient(90deg, var(--zielen) calc(var(--czesc) * 100%), var(--papier-c) 0);
}

.wskazniki .zle b {
  color: var(--czerwien-c);
}

.wskazniki .zle i {
  background: linear-gradient(90deg, var(--czerwien) calc(var(--czesc) * 100%), var(--papier-c) 0);
}

.rada {
  --faza: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
  padding: 4px 16px 4px 8px;
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.5),
    0 4px 0 var(--zolty-c);
  font-weight: 560;
  line-height: 1.3;
}

.towary {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 20px;
  margin-top: 16px;
  font: 700 20px/1 var(--napis);
}

.towary li {
  display: flex;
  align-items: center;
  gap: 7px;
}

.towary b {
  font-size: 25px;
}

.guzik {
  --ikona: 20px;
}

.wycena {
  font-size: 28px;
  font-weight: 820;
}

.skala {
  display: flex;
  justify-content: space-between;
  margin: 0;
}
</style>
