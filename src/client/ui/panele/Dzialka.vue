<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {BUILD_RANGE, PLOT} from '../../../shared/balance.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {canRenew, daysLeft, estateOf, landPrice, MAX_ASK, plotLimit, priceOf, renewFee, sellable} from '../../../shared/ziemia.ts'
import {middleOf} from '../../plany/budynki.ts'
import {ownerColor} from '../../render/town.ts'
import {act, openPanel, serverNow, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Flaga from '../Flaga.vue'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {ile, kwota, liczba, odmien} from '../slowa.ts'

const props = defineProps<{plot: number}>()

/** Działki i budynki nie są w całości reaktywne, więc panel przelicza się po każdej zmianie w okolicy */
const zmiana = ref(0)
const nasluch = (['parcels', 'building', 'building-gone', 'chunk'] as const).map(co => world.on(co, () => zmiana.value++))
onBeforeUnmount(() => nasluch.forEach(stop => stop()))
const teraz = ref(serverNow())
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (teraz.value = serverNow()), 30_000)))
onBeforeUnmount(() => clearInterval(zegar))

const akt = computed(() => (zmiana.value, world.parcel(props.plot)))
const zestaw = computed(() => (zmiana.value, estateOf(world, props.plot)))
const cena = computed(() => (zmiana.value, priceOf(world, props.plot)))
const budynki = computed(() => {
  void zmiana.value
  const seen = new Map(zestaw.value.plots.flatMap(p => world.buildingsOn(p)).map(b => [b.id, b]))
  return [...seen.values()].map(b => ({b, typ: buildingType(b.type)})).toSorted((a, b) => (b.typ.price ?? 0) - (a.typ.price ?? 0))
})
const moja = computed(() => akt.value?.owner === ui.me?.id)
const kupna = computed(() => (zmiana.value, sellable(world, props.plot)))
const miejscowosc = computed(() => {
  const p = middleOf(props.plot)
  return (zmiana.value, world.townAt(p.x, p.y))
})
const naZiemi = computed(() => zestaw.value.plots.reduce((suma, p) => suma + landPrice(world.gen, p), 0))
const dni = computed(() => (akt.value ? daysLeft(akt.value.until, teraz.value) : 0))
const wygasl = computed(() => akt.value !== undefined && akt.value.until <= teraz.value)
const oplata = computed(() => renewFee(world.gen, zestaw.value.plots))
const przedluzac = computed(() => akt.value !== undefined && canRenew(akt.value.until, teraz.value))

const limit = computed(() => plotLimit(ui.me?.level ?? 1))
const powod = computed(() => {
  const {x, y, plots} = ui.me ?? {x: 0, y: 0, plots: 0}
  const srodek = middleOf(props.plot)
  if (Math.hypot(srodek.x - x, srodek.y - y) > BUILD_RANGE) return 'podejdź bliżej'
  if (plots + zestaw.value.plots.length > limit.value) return `masz ${plots} z ${limit.value} działek`
  return undefined
})

const zaIle = ref<number | null>(null)
watch(
  () => [props.plot, zestaw.value.value] as const,
  () => (zaIle.value = null)
)
const kwotaWystawienia = computed(() => zaIle.value ?? akt.value?.price ?? zestaw.value.value)
const dobraCena = computed(() => kwotaWystawienia.value >= 1 && kwotaWystawienia.value <= MAX_ASK)

const czeka = ref(false)
async function zrob(co: Parameters<typeof act>[0]): Promise<void> {
  if (czeka.value) return
  czeka.value = true
  await act(co)
  czeka.value = false
}
const kup = (): Promise<void> => zrob({t: 'kup-dzialke', plot: props.plot, price: cena.value ?? 0})
const wystaw = (price: number | null): Promise<void> => zrob({t: 'wystaw', plot: props.plot, price})

const tytul = computed(() => (zestaw.value.plots.length > 1 ? ile(zestaw.value.plots.length, 'działka', 'działki', 'działek') : 'Działka'))
const czyja = computed(() => (!kupna.value ? 'Niczyja' : moja.value ? 'Twoja' : akt.value ? akt.value.ownerName : 'Ziemia gminy'))
</script>

<template>
  <Arkusz :tytul="tytul" :podtytul="miejscowosc ? miejscowosc.name : 'szczere pole'">
    <section class="sekcja">
      <div class="kto">
        <i class="herb" :style="{background: akt ? ownerColor(akt.owner) : '#b9b2a0'}" />
        <p>
          <strong>{{ czyja }} <Flaga v-if="!moja" :kraj="akt?.ownerCountry" za /></strong>
          <span v-if="akt && wygasl" class="zle">Akt stracił ważność, więc jest na sprzedaż.</span>
          <span v-else-if="akt"
            >Akt ważny jeszcze {{ ile(dni, 'dzień', 'dni', 'dni') }}{{ akt.price === null ? '' : ', a działka czeka na kupca' }}.</span
          >
          <span v-else-if="kupna">{{ PLOT }} na {{ PLOT }} pola, goła ziemia za {{ kwota(naZiemi) }}.</span>
          <span v-else>Drogi, wody i skał nikt nie kupuje.</span>
        </p>
      </div>

      <ul v-if="budynki.length" class="stoi">
        <li v-for="{b, typ} in budynki" :key="b.id">
          <button type="button" class="wiersz" @click="openPanel({kind: 'budynek', id: b.id})">
            <Model :budynek="b.type" :szer="62" :wys="52" />
            <span>{{ typ.name }}</span>
            <b v-if="typ.price" class="liczba">{{ kwota(typ.price) }}</b>
          </button>
        </li>
      </ul>
    </section>

    <template v-if="moja && akt">
      <section class="sekcja">
        <button v-if="!budynki.length" type="button" class="guzik pelny szeroko" data-start @click="openPanel({kind: 'budynki'})">
          <Ikona znak="budynki" /> Postaw tu coś
        </button>
        <h3>{{ akt.price === null ? 'Wystaw na sprzedaż' : 'Na sprzedaż' }} <small>warta {{ kwota(zestaw.value) }}</small></h3>
        <form class="para" @submit.prevent="dobraCena && wystaw(Math.round(kwotaWystawienia))">
          <label>
            <span class="ukryte">Cena w złotych</span>
            <input
              class="pole liczba"
              type="number"
              inputmode="numeric"
              min="1"
              :max="MAX_ASK"
              :value="kwotaWystawienia"
              enterkeyhint="done"
              @input="zaIle = Number(($event.target as HTMLInputElement).value)"
            />
          </label>
          <button type="submit" class="guzik" :disabled="!dobraCena || czeka || wygasl || kwotaWystawienia === akt.price">
            {{ akt.price === null ? 'Wystaw' : 'Zmień cenę' }}
          </button>
        </form>
        <button v-if="akt.price !== null && !wygasl" type="button" class="guzik szeroko" :disabled="czeka" @click="wystaw(null)">
          Zdejmij ze sprzedaży
        </button>
        <p v-if="budynki.length" class="cicho">Kupiec dostaje ziemię razem z tym, co na niej stoi.</p>
      </section>
      <section class="sekcja">
        <Bilet
          opis="Przedłuż o 30 dni"
          :cena="oplata"
          :powod="przedluzac ? undefined : `możliwe za ${ile(dni - 7, 'dzień', 'dni', 'dni')}`"
          :czeka="czeka"
          @kup="zrob({t: 'przedluz', plot})"
        />
        <p class="cicho">Bez przedłużenia każdy będzie mógł ją odkupić, a pieniądze trafią do ciebie.</p>
      </section>
    </template>

    <section v-else-if="kupna" class="sekcja">
      <Bilet
        v-if="cena !== null"
        data-start
        :opis="zestaw.plots.length > 1 ? 'Kup wszystko razem' : budynki.length ? 'Kup z budynkiem' : 'Kup działkę'"
        :cena="cena"
        :powod="powod"
        :czeka="czeka"
        @kup="kup"
      />
      <p v-else class="plakat rada">{{ akt?.ownerName }} nie sprzedaje. Spytać zawsze można.</p>
      <p class="cicho">
        Masz {{ liczba(ui.me?.plots ?? 0) }} z {{ limit }} {{ odmien(limit, 'działki', 'działek', 'działek') }}. Każdy poziom dokłada
        kolejne, a ziemia pod torami się nie liczy.
      </p>
    </section>
  </Arkusz>
</template>

<style scoped>
.kto {
  display: flex;
  padding-top: 10px;
  gap: 12px;
  align-items: center;
}

.herb {
  flex: none;
  width: 34px;
  height: 42px;
  clip-path: polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%);
  box-shadow: inset 17px 0 0 rgb(255 255 255 / 0.22);
}

.kto p {
  display: grid;
  gap: 3px;
}

.kto strong {
  font: 780 27px/1 var(--napis);
  overflow-wrap: anywhere;
}

.zle {
  color: var(--czerwien-c);
}

.stoi {
  margin-top: 12px;
}

.stoi .wiersz {
  padding-block: 4px;
  font: 720 21px/1.05 var(--napis);
}

.stoi span {
  flex: 1;
  min-width: 0;
}

.szeroko {
  width: 100%;
  margin-bottom: 14px;
}

h3 small {
  color: var(--szary);
  font: 620 18px/1 var(--napis);
}

.para {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}

.para label {
  flex: 1;
  min-width: 0;
}

.para .pole {
  font-size: 25px;
}

.cicho {
  margin-top: 10px;
}

.rada {
  --faza: 10px;
  padding: 12px 16px;
  font-weight: 560;
}
</style>
