<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {BUILD_RANGE, PLOT} from '../../../shared/balance.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {
  canRenew,
  daysLeft,
  estateOf,
  landPrice,
  MAX_ASK,
  plotCorner,
  plotLimit,
  priceOf,
  renewFee,
  sellable
} from '../../../shared/ziemia.ts'
import {middleOf} from '../../plany/budynki.ts'
import {ownerColor} from '../../render/town.ts'
import {act, openPanel, serverNow, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Flaga from '../Flaga.vue'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {kwota} from '../slowa.ts'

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
/** Znajomy pozwala tu budować, więc kupować nie trzeba */
const goscina = computed(() => !moja.value && akt.value !== undefined && world.moge(akt.value.owner))
const goscie = computed(() => budynki.value.some(({b}) => b.owner !== null && b.owner !== akt.value?.owner))
const miejscowosc = computed(() => {
  const p = middleOf(props.plot)
  return (zmiana.value, world.townAt(p.x, p.y))
})
const naZiemi = computed(() => zestaw.value.plots.reduce((suma, p) => suma + landPrice(world.gen, p), 0))
const dni = computed(() => (akt.value ? daysLeft(akt.value.until, teraz.value) : 0))
const wygasl = computed(() => akt.value !== undefined && akt.value.until <= teraz.value)
/** Na wygasłej działce leży jakiś tor albo stoi przystanek: z ziemią przejdą te, które ma tu jej właściciel */
const zKoleja = computed(() => {
  void zmiana.value
  if (!wygasl.value) return false
  return zestaw.value.plots
    .map(plotCorner)
    .some(o =>
      Array.from({length: PLOT * PLOT}, (_, i) => [o.x + (i % PLOT), o.y + Math.floor(i / PLOT)] as const).some(
        ([x, y]) => world.rail(x, y) || world.tram(x, y)
      )
    )
})
const oplata = computed(() => renewFee(world.gen, zestaw.value.plots))
/** Wszystkie akty, które już się kończą: przy długiej linii nikt nie będzie przedłużał ich po jednym */
const wszystkie = computed(() => {
  const k = ui.me?.konczace
  return k && k.n > (przedluzac.value ? zestaw.value.plots.length : 0) ? k : null
})
const przedluzac = computed(() => akt.value !== undefined && canRenew(akt.value.until, teraz.value))

const limit = computed(() => plotLimit(ui.me?.level ?? 1))
const powod = computed(() => {
  const {x, y, plots} = ui.me ?? {x: 0, y: 0, plots: 0}
  const srodek = middleOf(props.plot)
  if (Math.hypot(srodek.x - x, srodek.y - y) > BUILD_RANGE) return tr('podejdź bliżej')
  if (plots + zestaw.value.plots.length > limit.value) return tr('masz {n} z {z} działek', {n: plots, z: limit.value})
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

const tytul = computed(() =>
  zestaw.value.plots.length > 1 ? tr('{n} {n|działka|działki|działek}', {n: zestaw.value.plots.length}) : tr('Działka')
)
const czyja = computed(() =>
  !kupna.value ? tr('Niczyja') : moja.value ? tr('Twoja') : akt.value ? akt.value.ownerName : tr('Ziemia gminy')
)
</script>

<template>
  <Arkusz :tytul="tytul" :podtytul="miejscowosc ? miejscowosc.name : tr('szczere pole')">
    <section class="sekcja">
      <div class="kto">
        <i class="herb" :style="{background: akt ? ownerColor(akt.owner) : '#b9b2a0'}" />
        <p>
          <strong>{{ czyja }} <Flaga v-if="!moja" :kraj="akt?.ownerCountry" za /></strong>
          <span v-if="akt && wygasl" class="zle">{{ tr('Akt stracił ważność, więc jest na sprzedaż.') }}</span>
          <span v-else-if="akt">{{
            akt.price === null
              ? tr('Akt ważny jeszcze {n} {n|dzień|dni|dni}.', {n: dni})
              : tr('Akt ważny jeszcze {n} {n|dzień|dni|dni}, a działka czeka na kupca.', {n: dni})
          }}</span>
          <span v-else-if="kupna">{{ tr('{n} na {n} pola, goła ziemia za {cena}.', {n: PLOT, cena: kwota(naZiemi)}) }}</span>
          <span v-else>{{ tr('Drogi, wody i skał nikt nie kupuje.') }}</span>
        </p>
      </div>

      <ul v-if="budynki.length" class="stoi">
        <li v-for="{b, typ} in budynki" :key="b.id">
          <button type="button" class="wiersz" @click="openPanel({kind: 'budynek', id: b.id})">
            <Model :budynek="b.type" :szer="62" :wys="52" />
            <span>{{ tr(typ.name) }}</span>
            <b v-if="typ.price" class="liczba">{{ kwota(typ.price) }}</b>
          </button>
        </li>
      </ul>
    </section>

    <template v-if="moja && akt">
      <section class="sekcja">
        <button v-if="!budynki.length" type="button" class="guzik pelny szeroko" data-start @click="openPanel({kind: 'budynki'})">
          <Ikona znak="budynki" /> {{ tr('Postaw tu coś') }}
        </button>
        <h3>
          {{ akt.price === null ? tr('Wystaw na sprzedaż') : tr('Na sprzedaż') }}
          <small>{{ tr('warta {cena}', {cena: kwota((wygasl && akt.price) || zestaw.value)}) }}</small>
        </h3>
        <form class="para" @submit.prevent="dobraCena && wystaw(Math.round(kwotaWystawienia))">
          <label>
            <span class="ukryte">{{ tr('Cena w złotych') }}</span>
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
            {{ akt.price === null ? tr('Wystaw') : tr('Zmień cenę') }}
          </button>
        </form>
        <button v-if="akt.price !== null && !wygasl" type="button" class="guzik szeroko" :disabled="czeka" @click="wystaw(null)">
          {{ tr('Zdejmij ze sprzedaży') }}
        </button>
        <p v-if="budynki.length" class="cicho">
          {{
            goscie
              ? tr('Kupiec dostaje ziemię i twoje budynki. Domy gości zostają przy nich.')
              : tr('Kupiec dostaje ziemię razem z tym, co na niej stoi.')
          }}
        </p>
      </section>
      <section class="sekcja">
        <Bilet
          :opis="tr('Przedłuż o 30 dni')"
          :cena="oplata"
          :powod="przedluzac ? undefined : tr('możliwe za {n} {n|dzień|dni|dni}', {n: dni - 7})"
          :czeka="czeka"
          @kup="zrob({t: 'przedluz', plot})"
        />
        <Bilet
          v-if="wszystkie"
          class="wszystkie"
          :opis="tr('Przedłuż wszystkie, którym kończy się akt: {n}', {n: wszystkie.n})"
          :cena="wszystkie.cena"
          :czeka="czeka"
          @kup="zrob({t: 'przedluz', plot: null, price: wszystkie.cena})"
        />
        <p class="cicho">
          {{ tr('Bez przedłużenia każdy będzie mógł ją odkupić razem z domami, torami i przystankami, a pieniądze trafią do ciebie.') }}
        </p>
      </section>
    </template>

    <section v-if="goscina" class="sekcja rzad">
      <p class="plakat rada">
        {{ tr('{kto} pozwala ci tu budować. Dom będzie twój, a ziemia zostaje, czyja była.', {kto: akt!.ownerName}) }}
      </p>
      <button v-if="!budynki.length" type="button" class="guzik pelny szeroko" data-start @click="openPanel({kind: 'budynki'})">
        <Ikona znak="budynki" /> {{ tr('Postaw tu coś') }}
      </button>
    </section>
    <section v-if="!moja && kupna" class="sekcja">
      <Bilet
        v-if="cena !== null"
        data-start
        :opis="zestaw.plots.length > 1 ? tr('Kup wszystko razem') : budynki.length ? tr('Kup z budynkiem') : tr('Kup działkę')"
        :cena="cena"
        :powod="powod"
        :czeka="czeka"
        @kup="kup"
      />
      <p v-if="cena !== null && zKoleja" class="plakat rada">
        {{ tr('Tory i przystanki, które {kto} ma na tej ziemi, przejdą na ciebie. Są już w cenie.', {kto: akt?.ownerName ?? ''}) }}
      </p>
      <p v-else-if="cena === null && !goscina" class="plakat rada">
        {{ tr('{kto} nie sprzedaje. Spytać zawsze można.', {kto: akt?.ownerName ?? ''}) }}
      </p>
      <p class="cicho">
        {{
          tr('Masz {n} z {z} {z|działki|działek|działek}. Każdy poziom dokłada kolejne, a ziemia pod torami się nie liczy.', {
            n: ui.me?.plots ?? 0,
            z: limit
          })
        }}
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

.wszystkie {
  margin-top: 10px;
}

.bilet + .rada {
  margin-top: 14px;
}

.rada {
  --faza: 10px;
  padding: 12px 16px;
  font-weight: 560;
}
</style>
