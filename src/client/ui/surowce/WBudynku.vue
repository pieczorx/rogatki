<script setup lang="ts">
import {computed, ref} from 'vue'
import {BUILD_RANGE} from '../../../shared/balance.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import type {Goods} from '../../../shared/catalog/types.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import type {BuildingInfo} from '../../../shared/protocol.ts'
import {miejsceNa, type StanMagazynu, type StanZakladu} from '../../../shared/surowce.ts'
import {PROMIEN_TRAGARZA} from '../../../shared/transport.ts'
import {act, ui, useTool} from '../../state.ts'
import {polaczenia} from '../../transport.ts'
import Ikona from '../Ikona.vue'
import {doMnie, odswiezSurowce, pokazSurowce, pozycje, rampyObok, sledzSurowce, surowce, zamawia} from '../surowce.ts'
import KlopotZakladu from './KlopotZakladu.vue'
import Przepis from './Przepis.vue'
import StanTowarow from './StanTowarow.vue'

/** Towar w środku magazynu albo na placu zakładu: co tu leży i co zrobić dalej. Kto go nosi, mówi część „Transport” niżej. */
const props = defineProps<{b: BuildingInfo; moj: boolean}>()
const emit = defineEmits<{zmiana: []}>()
sledzSurowce()

const type = computed(() => buildingType(props.b.type))
const magazyn = computed((): StanMagazynu | undefined => surowce.value?.magazyny.find(m => m.id === props.b.id))
const zaklad = computed((): StanZakladu | undefined => surowce.value?.zaklady.find(z => z.id === props.b.id))
/** Cudzego budynku serwer nie opisuje osobno, ale jego plac widać gołym okiem */
const stan = computed(() => {
  const {id, x, y, stock, ustaw} = props.b
  const m = magazyn.value ?? zaklad.value
  const {naBudowe} = magazyn.value ?? {}
  const naZaklady = m?.naZaklady
  return {
    id,
    type: props.b.type,
    x,
    y,
    stan: m?.stan ?? stock ?? {},
    ustaw: magazyn.value?.ustaw ?? ustaw ?? {},
    ...(naBudowe && {naBudowe}),
    ...(naZaklady && {naZaklady})
  }
})
/** Znajomy dał zgodę, więc jego towar bierze się i dokłada jak swój */
const gosc = computed(() => !props.moj && props.b.owner !== null && !!ui.me?.pozwalaja.includes(props.b.owner))
const pusto = computed(() => !pozycje(stan.value.stan).length)

/** Hucie między dwoma magazynami pociąg niepotrzebny, więc rada o przystanku jest tylko dla kogoś, kto stoi zupełnie sam */
const odciety = computed(() => {
  void surowce.value
  const {z, do: dokad} = polaczenia(props.b.id)
  return !z.size && !dokad.size && !rampyObok(props.b).length
})

/** Z plecaka wejdzie tylko to, co ten magazyn przyjmuje */
const zPlecaka = computed(() =>
  (Object.entries(ui.me?.bag ?? {}) as [Goods, number][]).reduce((sum, [g, n]) => sum + (miejsceNa(type.value, g) ? Math.floor(n) : 0), 0)
)
const blisko = computed(() => doMnie(props.b) < BUILD_RANGE - 6)
const czeka = ref(false)
async function odloz(): Promise<void> {
  if (czeka.value) return
  czeka.value = true
  if (await act({t: 'do-skladu', id: props.b.id})) {
    await odswiezSurowce()
    emit('zmiana')
  }
  czeka.value = false
}
</script>

<template>
  <section v-if="moj || !pusto" class="sekcja">
    <h3>{{ type.magazyn ? tr('W środku') : tr('Na placu') }}</h3>
    <Przepis v-if="zaklad" :z="zaklad" class="przepis" />
    <KlopotZakladu v-if="zaklad" :z="zaklad" class="klopot" />
    <StanTowarow :m="stan" :moj="moj" :gosc="gosc" @zmiana="emit('zmiana')" />
    <template v-if="moj">
      <p v-if="magazyn?.klopot" class="uwaga laczy"><Ikona znak="krzyk" /> {{ say(magazyn.klopot.powod) }}</p>
      <p v-else-if="odciety" class="uwaga laczy">
        <Ikona znak="stacja" /> {{ tr('Brakuje przystanku do {n} pól stąd, więc pociąg nie ma jak podjechać.', {n: PROMIEN_TRAGARZA}) }}
      </p>
      <div v-if="type.magazyn || odciety" class="rzad">
        <button
          v-if="type.magazyn && zamawia(b)"
          type="button"
          class="guzik pelny"
          @click="pokazSurowce('magazyny', {do: b.id, goods: null})"
        >
          <Ikona znak="towary" /> {{ tr('Zamów towar') }}
        </button>
        <button v-if="type.magazyn && zPlecaka" type="button" class="guzik" :disabled="!blisko || czeka" @click="odloz">
          <Ikona znak="zbierz" /> {{ blisko ? tr('Odłóż z plecaka {n}', {n: zPlecaka}) : tr('Odłóż: podejdź bliżej') }}
        </button>
        <button v-if="odciety" type="button" class="guzik" @click="useTool({kind: 'stacja', layer: 'rail'})">
          <Ikona znak="stacja" /> {{ tr('Postaw przystanek') }}
        </button>
      </div>
    </template>
    <div v-else-if="gosc && type.magazyn && zPlecaka" class="rzad">
      <button type="button" class="guzik" :disabled="!blisko || czeka" @click="odloz">
        <Ikona znak="zbierz" /> {{ blisko ? tr('Odłóż z plecaka {n}', {n: zPlecaka}) : tr('Odłóż: podejdź bliżej') }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.przepis {
  margin: 0 0 10px;
}

.klopot {
  margin-bottom: 8px;
}

.laczy {
  margin-top: 10px;
}

.rzad {
  --ikona: 20px;
  margin-top: 12px;
}
</style>
