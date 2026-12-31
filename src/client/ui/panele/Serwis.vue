<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {autoType} from '../../../shared/catalog/auta.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {farFrom, marginFor, TRADE_REACH} from '../../../shared/jazda.ts'
import type {AutoInfo} from '../../../shared/protocol.ts'
import {PAINTS, SERVICES} from '../../../shared/serwis.ts'
import {autoModel} from '../../render/auta/index.ts'
import {act, toast, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import {gdzieAuto, mojeAuta} from '../garaz.ts'
import Ikona from '../Ikona.vue'
import Najblizszy from '../Najblizszy.vue'
import Obrot from '../Obrot.vue'
import Rejestracja from '../Rejestracja.vue'

/** Warsztat, lakiernia, przegląd i myjnia: wybiera się auto, a reszta to jeden bilet */
const props = defineProps<{id: number}>()

const budynek = computed(() => world.buildings.get(props.id))
const typ = computed(() => (budynek.value ? buildingType(budynek.value.type) : null))
const usluga = computed(() => (typ.value ? SERVICES[typ.value.id] : undefined))
const {auta, odswiez} = mojeAuta()

const obok = (a: AutoInfo): boolean => {
  const {x, y} = world.autos.get(a.id) ?? a
  return !!budynek.value && !!typ.value && farFrom(typ.value, budynek.value, x, y) <= TRADE_REACH
}
/** Do warsztatu ściąga się te z daleka, a wszędzie indziej liczą się te pod drzwiami */
const lista = computed(() =>
  [...(auta.value ?? [])].sort((a, b) => {
    const po = gdzieAuto(a).far - gdzieAuto(b).far
    return usluga.value?.brings ? -po : po
  })
)
const wybrane = ref<number | null>(null)
const auto = computed(() => lista.value.find(a => a.id === wybrane.value) ?? lista.value[0] ?? null)
const farba = ref('')
watch(
  () => [auto.value?.id, auto.value?.color],
  () => (farba.value = auto.value?.color ?? ''),
  {immediate: true}
)
const kolor = computed(() => (usluga.value?.paints ? farba.value : (auto.value?.color ?? '')))
const cena = computed(() =>
  usluga.value && auto.value && budynek.value
    ? Math.round(usluga.value.price(autoType(auto.value.type)) * (1 + marginFor(budynek.value, ui.me?.id ?? -1)))
    : 0
)
const powod = computed(() => {
  const a = auto.value
  if (!a || !usluga.value) return undefined
  if (usluga.value.brings) return obok(a) ? tr('to auto już tu stoi') : undefined
  if (!obok(a)) return tr('podjedź pod drzwi')
  return usluga.value.paints && farba.value === a.color ? tr('wybierz inny kolor') : undefined
})

const PO: Partial<Record<string, string>> = {
  warsztat: tr('Stoi pod drzwiami. Heniek macha szmatą.'),
  tuning: tr('Nowy kolor, stare rysy.'),
  myjnia: tr('Błyszczy. Do pierwszej kałuży.')
}
const czeka = ref(false)
async function zrob(): Promise<void> {
  if (!auto.value || !typ.value || czeka.value) return
  czeka.value = true
  const wynik = await act({t: 'serwis', shop: props.id, auto: auto.value.id, ...(usluga.value?.paints && {color: farba.value})})
  czeka.value = false
  if (!wynik) return
  const napis = PO[typ.value.id]
  if (napis) toast(napis, 'dobrze')
  void odswiez()
}
</script>

<template>
  <Arkusz v-if="typ && usluga" :tytul="tr(typ.name)" :podtytul="tr(usluga.what)">
    <template v-if="auto" #gora>
      <div class="niebo">
        <Obrot :klucz="`${auto.type}|${kolor}`" :ksztalt="() => autoModel(auto!.type, kolor)" :opis="tr(autoType(auto.type).name)" />
      </div>
      <div v-if="usluga.paints" class="farby" role="group" :aria-label="tr('Lakier')">
        <button
          v-for="(k, i) in PAINTS"
          :key="k"
          type="button"
          :aria-pressed="farba === k"
          :aria-label="tr('Lakier {n}', {n: i + 1})"
          :style="{'--lakier': k}"
          @click="farba = k"
        />
      </div>
    </template>

    <template v-if="auta && !auta.length">
      <p class="pusto"><Ikona znak="auto" /> {{ tr('Najpierw trzeba mieć auto. Potem się psuje samo.') }}</p>
      <Najblizszy />
    </template>
    <ul v-else class="sekcja">
      <li v-for="a in lista" :key="a.id">
        <button type="button" class="wiersz" :aria-pressed="auto?.id === a.id" @click="wybrane = a.id">
          <span class="nazwa">{{ tr(autoType(a.type).name) }}</span>
          <Rejestracja :numer="a.plate" :fuel="autoType(a.type).fuel" />
          <span class="gdzie">{{ obok(a) ? tr('pod drzwiami') : gdzieAuto(a).napis }}</span>
        </button>
      </li>
    </ul>

    <template v-if="auto" #dol>
      <Bilet data-start :opis="tr(usluga.verb)" :cena="cena" :powod="powod" :czeka="czeka" @kup="zrob" />
    </template>
  </Arkusz>
</template>

<style scoped>
.obrot {
  height: 176px;
}

.farby {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  padding: 10px 12px 4px;
}

/* Kwadrat farby ma 30 px, ale trafia się w 44 */
.farby button {
  display: grid;
  place-items: center;
  min-height: 44px;
  padding: 0;
  border: 0;
  background: none;
}

.farby button::before {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  corner-shape: bevel;
  background: var(--lakier);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.4),
    0 3px 0 rgb(9 18 38 / 0.3);
  content: '';
  transition: scale 0.3s var(--sprezyna);
}

.farby [aria-pressed='true']::before {
  outline: 3px solid var(--granat);
  outline-offset: 2px;
}

.nazwa {
  flex: 1;
  min-width: 0;
  font: 740 21px/1 var(--napis);
}

.gdzie {
  color: var(--szary);
  font: 680 18px/1 var(--napis);
}

.wiersz[aria-pressed='true'] {
  background: #dfe9f7;
  box-shadow: 0 3px 0 var(--granat-j);
}

.pusto {
  --ikona: 44px;
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 26px 20px 28px;
  color: var(--szary);
  font-size: 18px;
  text-align: center;
  text-wrap: balance;
}

.ciasno .obrot {
  height: 112px;
}

.ciasno .farby {
  padding-block: 4px 0;
}
</style>
