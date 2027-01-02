<script setup lang="ts">
import {computed, onMounted, ref} from 'vue'
import {msg, say, tr} from '../../../shared/i18n/tlumacz.ts'
import {MIN_STOPS, trybOf} from '../../../shared/kursy.ts'
import type {TrainSummary} from '../../../shared/protocol.ts'
import {act, toast} from '../../state.ts'
import Ikona from '../Ikona.vue'
import Linia from '../Linia.vue'
import type {Edytor} from '../kurs.ts'
import {mojePociagi, nazwaCelu} from '../pamiec.ts'
import Przelacznik from '../Przelacznik.vue'
import {kwota} from '../slowa.ts'

/** Ten sam kurs w innych moich pojazdach na tej samej sieci: wziąć od kogoś albo rozdać */
const {id, k} = defineProps<{id: number; k: Edytor}>()

const spis = ref<TrainSummary[]>([])
const odswiez = async (): Promise<void> => void (spis.value = (await mojePociagi()) ?? spis.value)
onMounted(odswiez)

const ja = computed(() => spis.value.find(t => t.id === id))
const sasiedzi = computed(() => spis.value.filter(t => t.id !== id && !t.garaz && t.layer === ja.value?.layer && t.siec === ja.value.siec))
const zKursem = computed(() => {
  const byly = new Set([`${trybOf(ja.value?.tryb)} ${ja.value?.stops.join()}`])
  // Dziesięć autobusów na jednej linii to dla tej listy jeden kurs
  return sasiedzi.value.filter(t => {
    const ten = `${trybOf(t.tryb)} ${t.stops.join()}`
    return t.stops.length >= MIN_STOPS && !byly.has(ten) && byly.add(ten)
  })
})
const trasa = (t: TrainSummary): string => `${nazwaCelu(t.stops[0]!)} – ${nazwaCelu(t.stops.at(-1)!)}`
/** Ta sama linia to ten sam numer na wyświetlaczu, chyba że gracz chce go mieć osobno */
const zNumerem = ref(true)
const wez = (t: TrainSummary): void =>
  k.wez(
    t.stops,
    trybOf(t.tryb),
    t.auto === true,
    {wzor: t.id, numer: zNumerem.value},
    zNumerem.value && t.linia
      ? msg('Kurs i numer {linia} od: {pociag}. Zostało zatwierdzić.', {linia: t.linia, pociag: msg(t.name)})
      : msg('Kurs od: {pociag}. Zostało zatwierdzić.', {pociag: msg(t.name)})
  )

const rozdaje = ref(false)
const komu = ref(new Set<number>())
const czeka = ref(false)
function przelacz(kto: number): void {
  if (!komu.value.delete(kto)) komu.value.add(kto)
}
const ceny = computed(() => sasiedzi.value.flatMap(t => (komu.value.has(t.id) && !t.driver ? [t.najem] : [])))
const koszt = computed(() => ceny.value.reduce((a, b) => a + b, 0))
const wszyscy = computed(() => komu.value.size === sasiedzi.value.length)
const zaznacz = (): void => void (komu.value = new Set(wszyscy.value ? [] : sasiedzi.value.map(t => t.id)))

async function rozdaj(): Promise<void> {
  if (czeka.value) return
  czeka.value = true
  const wynik = await act({t: 'kopiuj-kurs', train: id, to: [...komu.value], numer: zNumerem.value})
  czeka.value = false
  if (!wynik?.kopie) return
  const {ile, nie} = wynik.kopie
  if (ile) toast(msg('{n} {n|pojazd dostał|pojazdy dostały|pojazdów dostało} ten kurs i już {n|jedzie|jadą|jedzie}.', {n: ile}), 'dobrze')
  for (const {name, text} of nie.slice(0, 2)) toast(`${tr(name)}: ${say(text)}`, 'zle')
  komu.value.clear()
  rozdaje.value = false
  void odswiez()
}
</script>

<template>
  <section v-if="zKursem.length" class="sekcja">
    <h3>{{ tr('Weź kurs od innego') }}</h3>
    <Przelacznik v-if="zKursem.some(t => t.linia)" :wlaczony="zNumerem" @zmien="zNumerem = $event">
      {{ tr('Razem z numerem linii') }}
    </Przelacznik>
    <button v-for="t in zKursem.slice(0, 8)" :key="t.id" type="button" class="wiersz" @click="wez(t)">
      <Linia v-if="t.linia" :numer="t.linia" :class="{bez: !zNumerem}" />
      <Ikona v-else znak="kopiuj" />
      <span class="rosnie">
        {{ trasa(t) }}
        <small>{{ tr(t.name) }} · {{ tr('{n} {n|przystanek|przystanki|przystanków}', {n: t.stops.length}) }}</small>
      </span>
    </button>
  </section>
  <section v-if="sasiedzi.length && (ja?.stops.length ?? 0) >= MIN_STOPS && !k.zmieniony.value" class="sekcja">
    <h3>{{ tr('Daj ten kurs innym') }}</h3>
    <button v-if="!rozdaje" type="button" class="guzik" @click="rozdaje = true"><Ikona znak="kopiuj" /> {{ tr('Wybierz pojazdy') }}</button>
    <template v-else>
      <button type="button" class="wiersz" :aria-pressed="wszyscy" @click="zaznacz">
        <span class="ptaszek" :class="{jest: wszyscy}"><Ikona v-if="wszyscy" znak="gotowe" /></span>
        <span class="rosnie">{{ tr('Wszystkie z tej sieci') }}</span>
      </button>
      <button v-for="t in sasiedzi" :key="t.id" type="button" class="wiersz" :aria-pressed="komu.has(t.id)" @click="przelacz(t.id)">
        <span class="ptaszek" :class="{jest: komu.has(t.id)}"><Ikona v-if="komu.has(t.id)" znak="gotowe" /></span>
        <span class="rosnie">
          {{ tr(t.name) }}
          <small>{{ t.driver ? (t.stops.length ? trasa(t) : t.driver) : tr('bez maszynisty') }}</small>
        </span>
      </button>
      <Przelacznik v-if="ja?.linia" :wlaczony="zNumerem" @zmien="zNumerem = $event">
        {{ tr('Razem z numerem {linia}', {linia: ja.linia}) }}
      </Przelacznik>
      <div class="rzad rozdaj">
        <button type="button" class="guzik pelny" :disabled="!komu.size || czeka" @click="rozdaj">
          <Ikona znak="gotowe" />
          {{ koszt ? tr('Daj kurs za {cena}', {cena: kwota(koszt)}) : tr('Daj kurs') }}
        </button>
        <button type="button" class="guzik" @click="rozdaje = false">{{ tr('Zostaw') }}</button>
      </div>
      <p v-if="koszt" class="cicho">
        {{
          new Set(ceny).size > 1
            ? tr('Do tych bez maszynisty przyjdzie nowy. Na przystankach z zapleczem jest taniej.')
            : tr('Do tych bez maszynisty przyjdzie nowy, po {cena} za osobę.', {cena: kwota(ceny[0]!)})
        }}
      </p>
    </template>
  </section>
</template>

<style scoped>
.guzik {
  --ikona: 20px;
}

.wiersz {
  --ikona: 18px;
  min-height: 48px;
  font: 680 21px/1 var(--napis);
}

.wiersz small {
  display: block;
  margin-top: 4px;
  color: var(--szary);
  font: 600 17px/1.05 var(--napis);
}

.rosnie {
  flex: 1;
}

.bez {
  opacity: 0.3;
  text-decoration: line-through;
}

.ptaszek {
  display: grid;
  flex: none;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 3px solid var(--szary);
  border-radius: 7px;
  corner-shape: bevel;
  background: #fff;
}

.ptaszek.jest {
  border-color: var(--druk);
  background: var(--zolty);
}

.rozdaj {
  margin: 14px 0 8px;
}
</style>
