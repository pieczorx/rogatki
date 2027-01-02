<script setup lang="ts">
import {computed, onMounted, shallowRef} from 'vue'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {stopTypeOf} from '../../../shared/catalog/przystanki.ts'
import type {Goods} from '../../../shared/catalog/types.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {StationInfo, TrainSummary} from '../../../shared/protocol.ts'
import {bierzeTowar, rampaOf} from '../../../shared/surowce.ts'
import {actions, openPanel, ui} from '../../state.ts'
import Ikona from '../Ikona.vue'
import {naSprzedaz} from '../lada.ts'
import {mojePociagi} from '../pamiec.ts'
import Rzecz from '../Rzecz.vue'
import {sklepik} from '../sklepik.ts'
import {liczba} from '../slowa.ts'
import {czemuUtknal, nazwaTowaru, obokRampy, odbiorcaObok, pozycje, sledzSurowce, surowce, zastoj} from '../surowce.ts'
import Miarka from './Miarka.vue'
import Przyjmowanie from './Przyjmowanie.vue'

/** Co leży na rampie i kto to stąd zabierze. Gdy nikt, to od razu wiadomo, czego brakuje. */
const props = defineProps<{s: StationInfo}>()
sledzSurowce()

const rampa = computed(() => rampaOf(stopTypeOf(props.s)))
/** Kto bierze z rampy, a kto na nią sypie: liczą się tylko ci, których łączą z nią tragarze albo taśma */
const biora = computed(() => (void surowce.value, obokRampy(props.s, 'do')))
const sypia = computed(() => (void surowce.value, obokRampy(props.s, 'z')))
const obok = computed(() => [...new Set([...biora.value, ...sypia.value])])

const pojazdy = shallowRef<TrainSummary[]>([])
onMounted(async () => (pojazdy.value = (await mojePociagi()) ?? []))
/** Towarowe w kursie, które tu stają */
const towarowe = computed(() => pojazdy.value.filter(t => t.cargo?.room && t.driver && t.stops.includes(props.s.id)))

const lista = computed(() =>
  pozycje(props.s.cargo).map(({g, n}) => {
    const dom = odbiorcaObok(biora.value, g)
    const z = zastoj('przystanek', props.s.id, g)
    // Wagon pod inny towar stoi tu na próżno, więc taki skład niczego nie obiecuje
    const wezma = towarowe.value.filter(t => t.cargo?.tylko?.includes(g) ?? true)
    const kto = dom
      ? tr('Trafi stąd do: {kto}', {kto: tr(dom.name)})
      : wezma.length
        ? tr('Zabierze: {kto}', {kto: wezma.map(t => tr(t.name)).join(', ')})
        : null
    return {g, n, z, kto: z ? czemuUtknal(z) : (kto ?? tr('Nikt tego stąd nie zabiera')), zle: !!z || !kto}
  })
)

/** Towar trafia na rampę z zakładu, nikt go z niej nie bierze, a żaden pociąg z wagonami tu nie staje */
const wywozi = computed(() =>
  ([...new Set(sypia.value.flatMap(b => buildingType(b.type).makes ?? []))] as Goods[]).filter(
    g => bierzeTowar(props.s, g) && !odbiorcaObok(biora.value, g)
  )
)
/** Towary, które tu leżą, jeżdżą albo przychodzą z zakładów: o nie pyta się przystanek najpierw */
const bywaja = computed((): Goods[] => {
  const magazyny = surowce.value?.magazyny.filter(m => m.przystanki.includes(props.s.id)) ?? []
  return [
    ...new Set([
      ...pozycje(props.s.cargo).map(p => p.g),
      ...towarowe.value.flatMap(t => [...(t.cargo?.towary ?? []), ...(t.cargo?.tylko ?? [])]),
      ...obok.value.flatMap(b => {
        const {makes, needs} = buildingType(b.type)
        return makes ? [makes].concat(needs ?? []) : (needs ?? [])
      }),
      ...magazyny.flatMap(m => pozycje(m.stan).map(p => p.g))
    ])
  ]
})
/** Staje tu ktoś, kto weźmie choć jeden z tych towarów; a gdy nie wiadomo jaki, wystarczy każdy */
const wezmie = (gs: readonly Goods[]): boolean =>
  towarowe.value.some(({cargo}) => !cargo?.tylko || !gs.length || gs.some(g => cargo.tylko!.includes(g)))
const bezPociagu = computed(
  () =>
    props.s.owner === ui.me?.id &&
    !wezmie([...wywozi.value, ...lista.value.map(t => t.g)]) &&
    (wywozi.value.length > 0 || lista.value.some(t => t.zle))
)
function doSklepu(): void {
  sklepik.dzial = props.s.layer === 'bus' ? 'ciezarowka' : 'towarowy'
  openPanel(naSprzedaz(props.s))
}
</script>

<template>
  <section v-if="rampa" class="sekcja">
    <h3>{{ tr('Na rampie') }} <small>{{ tr('do {n} każdego towaru', {n: liczba(rampa.miejsce)}) }}</small></h3>
    <div v-if="!lista.length" class="pusta">
      <Ikona znak="towary" />
      <Miarka :ile="0" :miejsce="rampa.miejsce" />
      <span class="liczba">{{ tr('pusto, 0 z {z}', {z: liczba(rampa.miejsce)}) }}</span>
    </div>
    <ul v-else>
      <li v-for="t in lista" :key="t.g" class="towar">
        <Rzecz :towar="t.g" :wys="42" />
        <span class="srodek">
          <span class="nazwa">{{ nazwaTowaru(t.g) }} <span class="liczba"><b>{{ liczba(t.n) }}</b>/{{ liczba(rampa.miejsce) }}</span></span>
          <Miarka :ile="t.n" :miejsce="Math.max(rampa.miejsce, t.n)" />
          <span class="kto" :class="{zle: t.zle}">{{ t.kto }}</span>
        </span>
        <button
          v-if="t.z?.gdzie"
          type="button"
          class="oko"
          :aria-label="tr('Pokaż miejsce')"
          @click="actions.lookAt(t.z.gdzie.x + 0.5, t.z.gdzie.y + 0.5)"
        >
          <Ikona znak="oko" />
        </button>
      </li>
    </ul>
    <div v-if="bezPociagu" class="podpowiedz plakat">
      <p>
        {{
          wywozi.length
            ? tr('{co} czeka na wywóz. Potrzebna lokomotywa z wagonem towarowym, która tu staje.', {co: wywozi.map(nazwaTowaru).join(', ')})
            : tr('Puść tędy pociąg z wagonem towarowym, a zabierze to sam.')
        }}
      </p>
      <button type="button" class="guzik pelny" @click="doSklepu"><Ikona znak="towary" /> {{ tr('Zobacz wagony towarowe') }}</button>
    </div>
  </section>
  <Przyjmowanie v-if="rampa" :key="s.id" :s="s" :moja="s.owner === ui.me?.id" :pierwsze="bywaja" />
</template>

<style scoped>
.towar {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 7px 0;
}

.towar + .towar {
  border-top: 2px solid var(--papier-c);
}

.srodek {
  display: grid;
  gap: 5px;
}

.nazwa {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font: 720 21px/1 var(--napis);
}

.nazwa .liczba {
  color: var(--szary);
  font: 640 18px/1 var(--napis);
}

.nazwa b {
  color: var(--druk);
  font-size: 23px;
  font-weight: 820;
}

.pusta {
  --ikona: 20px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 11px;
  color: var(--szary);
  font: 660 18px/1 var(--napis);
}

.kto {
  color: var(--szary);
  font: 620 18px/1.15 var(--napis);
}

.kto.zle {
  color: var(--czerwien-c);
}

.oko {
  --ikona: 22px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  background: none;
  color: var(--granat);
}

.podpowiedz {
  --faza: 10px;
  --ikona: 20px;
  display: grid;
  justify-items: start;
  gap: 10px;
  margin-top: 12px;
  padding: 12px 16px 14px;
  line-height: 1.3;
}

small {
  color: var(--szary);
  font: 620 18px/1 var(--napis);
}
</style>
