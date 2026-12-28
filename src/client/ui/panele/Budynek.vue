<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {BUILD_RANGE, MAX_MARGIN, REFUND} from '../../../shared/balance.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {fullIncome, tradeOf} from '../../../shared/czynsz.ts'
import type {BuildingDetails} from '../../../shared/protocol.ts'
import {plotAt} from '../../../shared/ziemia.ts'
import {lackOf} from '../../plany/budynki.ts'
import {ownerColor} from '../../render/town.ts'
import {act, actions, openPanel, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Flaga from '../Flaga.vue'
import Bilet from '../Bilet.vue'
import Bryla from '../Bryla.vue'
import type {NazwaBryly} from '../bryly.ts'
import {brakiSlownie} from '../budynki.ts'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {ile, kwota, liczba, odmien} from '../slowa.ts'
import {uklad} from '../uklad.ts'

const props = defineProps<{id: number}>()

const d = ref<BuildingDetails>()
let zegar = 0
async function odswiez(glosno = false): Promise<void> {
  const {id} = props
  const co = {t: 'budynek-info', id} as const
  const wynik = glosno ? await act(co) : await actions.act(co)
  if (id === props.id && wynik && 'building' in wynik && wynik.building) d.value = wynik.building
}
onMounted(() => {
  void odswiez(true)
  zegar = window.setInterval(() => void odswiez(), 4000)
})
onBeforeUnmount(() => clearInterval(zegar))
watch(
  () => props.id,
  () => {
    d.value = undefined
    void odswiez(true)
  }
)
const zburzony = world.on('building-gone', b => b.id === props.id && openPanel(null))
onBeforeUnmount(zburzony)

const moj = computed(() => d.value !== undefined && d.value.owner === ui.me?.id)
const typ = computed(() => (d.value ? buildingType(d.value.type) : null))
const b = computed(() => (d.value, world.buildings.get(props.id)))
const miejscowosc = computed(() => (b.value ? world.townAt(b.value.x, b.value.y) : undefined))
const daleko = computed(() => {
  const {x, y} = ui.me ?? {x: 0, y: 0}
  return b.value !== undefined && Math.hypot(b.value.x - x, b.value.y - y) > BUILD_RANGE - 6
})
const naMinute = (n: number): string => `${n.toLocaleString('pl-PL', {maximumFractionDigits: n < 10 ? 1 : 0})} zł`
const pelny = computed(() => (typ.value ? fullIncome(typ.value) * (d.value?.appeal ?? 1) : 0))

/** Co w okolicy podnosi czynsz: to, co jest, świeci, a to, czego nie ma, podpowiada następny ruch */
const okolica = computed((): {id: NazwaBryly; nazwa: string; jest: boolean}[] => {
  const o = d.value?.around
  if (!o) return []
  return [
    {id: 'nastroj', nazwa: 'park', jest: o.park},
    {id: 'sklep', nazwa: 'sklep', jest: o.sklep},
    {id: 'stacja', nazwa: 'stacja', jest: o.stacja},
    {id: 'kurort', nazwa: 'cud', jest: o.cud}
  ]
})
const rada = computed(() => {
  const i = d.value
  if (!i || !typ.value || !moj.value || !tradeOf(typ.value)) return null
  if (typ.value.housing && i.people < i.room * 0.5) return 'Pokoje czekają na ludzi. Najszybciej dowozi ich pociąg.'
  if (!typ.value.housing && i.income < pelny.value * 0.5) return 'Za mało klientów w okolicy. Postaw obok domy albo przystanek.'
  const brak = okolica.value.find(o => !o.jest)
  return brak && brak.id !== 'kurort'
    ? `${brak.nazwa === 'stacja' ? 'Stacja' : brak.nazwa === 'park' ? 'Park' : 'Sklep'} w pobliżu podniósłby czynsz.`
    : null
})

const marza = ref<number | null>(null)
const pokazana = computed(() => marza.value ?? d.value?.margin ?? 0)
async function ustalMarze(): Promise<void> {
  if (marza.value === null) return
  await act({t: 'marza', id: props.id, margin: marza.value})
  await odswiez()
  marza.value = null
}

const czeka = ref(false)
async function przebuduj(to: string): Promise<void> {
  if (czeka.value) return
  czeka.value = true
  if (await act({t: 'ulepsz-budynek', id: props.id, to})) await odswiez()
  czeka.value = false
}
const pewnie = ref(false)
async function zburz(): Promise<void> {
  if (!pewnie.value) {
    pewnie.value = true
    setTimeout(() => (pewnie.value = false), 3500)
    return
  }
  await act({t: 'zburz-budynek', id: props.id})
}
const powodPrzebudowy = (to: string): string | undefined => {
  if (daleko.value) return 'podejdź bliżej'
  const lack = lackOf(buildingType(to))
  return lack.length ? brakiSlownie(lack) : undefined
}
</script>

<template>
  <Arkusz v-if="d && typ" :tytul="typ.name" :podtytul="miejscowosc?.name">
    <template #gora>
      <div class="scena niebo">
        <Model :budynek="d.type" :szer="uklad.ciasno ? 220 : 300" :wys="uklad.ciasno ? 116 : 184" />
        <span class="wlasciciel szklo"
          ><i :style="{background: ownerColor(d.owner)}" /><Flaga v-if="!moj" :kraj="d.ownerCountry" />{{
            moj ? 'twój budynek' : d.ownerName || 'stoi od zawsze'
          }}</span
        >
      </div>
    </template>

    <section class="sekcja">
      <ul class="fakty">
        <li v-if="tradeOf(typ)">
          <Bryla znak="moneta" :wys="44" />
          <p>
            <b class="liczba">{{ naMinute(d.income) }}</b> na minutę
            <small v-if="pelny > d.income * 1.05">pełny da {{ naMinute(pelny) }}</small>
          </p>
        </li>
        <li v-if="d.room">
          <Bryla :znak="typ.housing ? 'ludzie' : 'praca'" :wys="44" />
          <p>
            <b class="liczba">{{ liczba(d.people) }}</b> z {{ liczba(d.room) }}
            <small>{{
              typ.housing
                ? odmien(d.room, 'lokatora', 'lokatorów', 'lokatorów')
                : odmien(d.room, 'pracownika', 'pracowników', 'pracowników')
            }}</small>
          </p>
        </li>
      </ul>
      <template v-if="tradeOf(typ)">
        <ul class="okolica" aria-label="Okolica">
          <li v-for="o in okolica" :key="o.id" :class="{brak: !o.jest}"><Bryla :znak="o.id" :wys="34" /> {{ o.nazwa }}</li>
        </ul>
        <p class="cicho">Okolica mnoży zarobek razy {{ d.appeal.toLocaleString('pl-PL', {maximumFractionDigits: 2}) }}.</p>
      </template>
      <p v-if="rada" class="rada plakat">{{ rada }}</p>
      <p class="zart">{{ typ.joke }}</p>
    </section>

    <template v-if="moj">
      <section v-if="d.upgrades.length" class="sekcja">
        <h3>Przebudowa <small>lokatorzy zostają</small></h3>
        <Bilet
          v-for="u in d.upgrades"
          :key="u.to"
          class="przebudowa"
          :opis="buildingType(u.to).name"
          :cena="u.price"
          :poziom="buildingType(u.to).level"
          :powod="powodPrzebudowy(u.to)"
          :czeka="czeka"
          @kup="przebuduj(u.to)"
        >
          <Model :budynek="u.to" :szer="70" :wys="64" />
        </Bilet>
      </section>
      <section v-if="d.margin !== null" class="sekcja">
        <h3>Twoja prowizja <span class="liczba procent">{{ Math.round(pokazana * 100) }}%</span></h3>
        <input
          type="range"
          min="0"
          :max="MAX_MARGIN"
          step="0.01"
          :value="pokazana"
          aria-label="Prowizja od każdego zakupu"
          :aria-valuetext="`${Math.round(pokazana * 100)} procent`"
          @input="marza = Number(($event.target as HTMLInputElement).value)"
          @change="ustalMarze"
        />
        <p class="cicho">Dolicza się do cen. Zbyt chciwy sklep klienci omijają.</p>
      </section>
      <section class="sekcja rzad">
        <button v-if="b" type="button" class="guzik" @click="openPanel({kind: 'dzialka', plot: plotAt(b.x, b.y)})">
          <Ikona znak="granica" /> Działka i sprzedaż
        </button>
        <button type="button" class="guzik grozny" :class="{pelny: pewnie}" :disabled="daleko" @click="zburz">
          <Ikona znak="burz" /> {{ pewnie ? 'Na pewno?' : `Zburz, zwrot ${kwota((typ.price ?? 0) * REFUND)}` }}
        </button>
      </section>
    </template>
    <section v-else-if="b" class="sekcja">
      <button type="button" class="guzik pelny" data-start @click="openPanel({kind: 'dzialka', plot: plotAt(b.x, b.y)})">
        <Ikona znak="granica" /> Czyja to ziemia i za ile
      </button>
    </section>
    <section v-if="miejscowosc" class="sekcja">
      <button type="button" class="guzik" @click="openPanel({kind: 'miasto', id: miejscowosc.id})">
        <Ikona znak="miasto" /> {{ miejscowosc.name }}, {{ ile(miejscowosc.population, 'mieszkaniec', 'mieszkańców', 'mieszkańców') }}
      </button>
    </section>
  </Arkusz>
</template>

<style scoped>
.scena {
  position: relative;
  display: grid;
  flex: none;
  place-items: end center;
  padding: 16px 0 4px;
}

.wlasciciel {
  --faza: 7px;
  position: absolute;
  top: 14px;
  left: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100% - 24px);
  padding: 6px 12px 5px 10px;
  font: 700 19px/1 var(--napis);
}

.wlasciciel i {
  flex: none;
  width: 14px;
  height: 17px;
  clip-path: polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%);
}

.fakty {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 8px 14px;
}

.fakty li {
  display: flex;
  align-items: center;
  gap: 9px;
  font: 660 20px/1.05 var(--napis);
}

.fakty b {
  font-size: 28px;
  font-weight: 820;
}

small {
  color: var(--szary);
  font: 620 18px/1.05 var(--napis);
}

.fakty small {
  display: block;
}

.okolica {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin-top: 14px;
  font: 700 19px/1 var(--napis);
}

.okolica li {
  display: flex;
  align-items: center;
  gap: 5px;
}

.okolica .brak {
  color: var(--szary);
  filter: grayscale(1);
  opacity: 0.6;
}

.cicho {
  margin-top: 6px;
}

.rada {
  --faza: 10px;
  margin-top: 12px;
  padding: 10px 16px;
  font-weight: 560;
  line-height: 1.3;
}

.zart {
  margin-top: 12px;
  color: var(--szary);
  font-style: italic;
}

.przebudowa + .przebudowa {
  margin-top: 18px;
}

.procent {
  font-size: 28px;
  font-weight: 820;
}

.guzik {
  --ikona: 20px;
}
</style>
