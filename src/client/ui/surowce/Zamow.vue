<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import type {Goods} from '../../../shared/catalog/types.ts'
import {msg, tr} from '../../../shared/i18n/tlumacz.ts'
import {ciezarowek, NA_CIEZAROWKE, NIE_Z_HURTOWNI, type StanMagazynu} from '../../../shared/surowce.ts'
import {act, toast} from '../../state.ts'
import Bilet from '../Bilet.vue'
import Bryla from '../Bryla.vue'
import {zegarem} from '../dostawy.ts'
import Model from '../Model.vue'
import Rzecz from '../Rzecz.vue'
import {ile, liczba} from '../slowa.ts'
import {nazwaTowaru, odswiezSurowce, oferty, type Oferta, przyjmuje, wolneNa} from '../surowce.ts'

/** Zamawianie towaru do magazynu: co, ile i skąd. Cena i czas są na bilecie, zanim ktokolwiek coś kliknie. */
const props = defineProps<{m: StanMagazynu; goods: Goods | null}>()
const emit = defineEmits<{koniec: []}>()

/** Tylko to, co ma skąd przyjechać, i to, o co ktoś właśnie zapytał */
const lista = computed(() => przyjmuje(buildingType(props.m.type)).filter(g => g === props.goods || oferty(props.m, g, 1).length))
const wybrany = ref<Goods | undefined>(props.goods ?? lista.value.find(g => wolneNa(props.m, g) > 0) ?? lista.value[0])
watch(
  () => props.goods,
  g => g && (wybrany.value = g)
)
const wolne = computed(() => (wybrany.value ? wolneNa(props.m, wybrany.value) : 0))
/** Pełna ciężarówka kosztuje tyle samo co jedna deska, więc od tego się zaczyna */
const sztuk = ref(NA_CIEZAROWKE)
const n = computed(() => Math.min(sztuk.value, wolne.value))
const maks = computed(() => Math.max(1, Math.min(wolne.value, 1000)))
const krok = computed(() => (maks.value > NA_CIEZAROWKE ? NA_CIEZAROWKE / 4 : 1))
const skad = computed(() => (wybrany.value && n.value ? oferty(props.m, wybrany.value, n.value) : []))

const czeka = ref(false)
async function zamow(o: Oferta): Promise<void> {
  const goods = wybrany.value
  if (czeka.value || !goods) return
  czeka.value = true
  if (await act({t: 'zamow-towar', do: props.m.id, z: o.z, goods, n: o.n, price: o.koszt})) {
    toast(msg('{towar}, {n} szt. Będzie za {czas}.', {towar: nazwaTowaru(goods), n: o.n, czas: zegarem(o.czas)}), 'dobrze')
    await odswiezSurowce()
    emit('koniec')
  }
  czeka.value = false
}
const opis = (o: Oferta): string => {
  const kto = o.type ? `${tr(buildingType(o.type).name)}, ${o.nazwa}` : o.nazwa
  const trwa = o.n < n.value ? `${tr('tylko {n} szt.', {n: o.n})}, ${zegarem(o.czas)}` : zegarem(o.czas)
  return `${kto} · ${trwa}`
}
</script>

<template>
  <div class="zamow">
    <ul v-if="lista.length" class="towary" role="group" :aria-label="tr('Co zamówić')">
      <li v-for="g in lista" :key="g">
        <button type="button" :aria-pressed="g === wybrany" :disabled="!wolneNa(m, g) && g !== wybrany" @click="wybrany = g">
          <Rzecz :towar="g" :wys="38" /> <span>{{ nazwaTowaru(g) }}</span>
        </button>
      </li>
    </ul>
    <template v-if="wolne && skad.length">
      <label>
        <span class="ile"
          ><b class="liczba">{{ liczba(n) }}</b> {{ tr('{n|sztuka|sztuki|sztuk}', {n}) }}
          <small>{{ ile(ciezarowek(n), 'ciężarówka', 'ciężarówki', 'ciężarówek') }}</small></span
        >
        <input v-model.number="sztuk" type="range" :min="Math.min(krok, maks)" :max="maks" :step="krok" :aria-label="tr('Ile sztuk')" />
      </label>
      <Bilet
        v-for="(o, i) in skad"
        :key="o.z ?? 'hurt'"
        :opis="opis(o)"
        :cena="o.koszt"
        :czeka="czeka"
        :data-start="i === 0 || undefined"
        class="oferta"
        @kup="zamow(o)"
      >
        <Model v-if="o.type" :budynek="o.type" :szer="66" :wys="56" />
        <Bryla v-else znak="towary" :wys="56" />
      </Bilet>
      <p v-if="skad.some(o => o.z === null)" class="cicho">
        {{ tr('Towar z hurtowni jest tylko dla zakładu obok: nic z niego nie zbudujesz i nikt go nie kupi.') }}
      </p>
    </template>
    <p v-else-if="wybrany && !wolne" class="uwaga">{{ tr('Na ten towar nie ma tu już miejsca.') }}</p>
    <p v-else-if="wybrany && NIE_Z_HURTOWNI.has(wybrany)" class="uwaga">
      {{ tr('Ropy i paliwa nikt nie przywiezie na zamówienie. Wożą je tylko twoje kursy.') }}
    </p>
    <p v-else class="uwaga">
      {{
        tr(
          'Nie ma skąd: hurtownia wozi tylko surowce dla zakładu połączonego z magazynem. Resztę dowieź pociągiem, plecakiem albo z innego magazynu.'
        )
      }}
    </p>
  </div>
</template>

<style scoped>
.zamow {
  display: grid;
  gap: 12px;
}

.towary {
  display: flex;
  gap: 6px;
  margin: 0 -16px;
  padding: 3px 16px 6px;
  overflow-x: auto;
  scrollbar-width: none;
}

.towary button {
  display: grid;
  justify-items: center;
  gap: 3px;
  min-width: 74px;
  padding: 5px 8px 7px;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  font: 690 18px/1 var(--napis);
  white-space: nowrap;
}

.towary [aria-pressed='true'] {
  box-shadow:
    0 0 0 3px var(--zolty),
    0 5px 0 var(--zolty-c);
}

.towary button:disabled {
  opacity: 0.45;
}

.ile {
  display: flex;
  align-items: baseline;
  gap: 7px;
  font: 700 21px/1 var(--napis);
}

.ile b {
  font-size: 30px;
  font-weight: 830;
}

.ile small {
  margin-left: auto;
  color: var(--szary);
  font: 640 18px/1 var(--napis);
}

.oferta {
  margin-top: 6px;
}
</style>
