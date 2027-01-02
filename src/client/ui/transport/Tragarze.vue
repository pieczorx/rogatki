<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import type {Goods} from '../../../shared/catalog/types.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {Action} from '../../../shared/protocol.ts'
import {
  cenaNoszenia,
  MAX_TRAGARZY,
  type MiejsceTransportu,
  naMinute,
  PROMIEN_TRAGARZA,
  type RadaTransportu,
  type Sasiad,
  type TrasaTragarzy
} from '../../../shared/transport.ts'
import {nazwaKonca} from '../../transport.ts'
import Ikona from '../Ikona.vue'
import {ile as zLiczba, zl} from '../slowa.ts'
import Miejsce from './Miejsce.vue'
import Towary from './Towary.vue'
import Zostaw from './Zostaw.vue'

/** Nowi tragarze albo zmiana tych, którzy już tu pracują. Przy starej trasie miejsce jest już wybrane. */
const {id, sasiedzi, rady, trasa, czeka} = defineProps<{
  id: number
  sasiedzi: readonly Sasiad[]
  rady: readonly RadaTransportu[]
  trasa?: TrasaTragarzy
  czeka: boolean
}>()
const emit = defineEmits<{
  zapisz: [action: Action]
  koniec: []
  wskaz: [m: MiejsceTransportu | null]
  pokaz: [m: MiejsceTransportu]
}>()

/** Tyle miejsc mieści się na telefonie bez przewijania; najbliższe są pierwsze */
const NA_WIERZCHU = 5
const SZYBKO = [1, 5, 10, MAX_TRAGARZY] as const
const NA_START = 3

const dalsze = ref(false)
const kto = ref<number | null>(trasa?.drugi.id ?? (sasiedzi.length === 1 ? sasiedzi[0]!.id : null))
const kierunek = ref<'stad' | 'tu'>(trasa?.kierunek ?? 'stad')
const towary = ref<Goods[] | null>(trasa?.towary ?? null)
const zostaw = ref<number | null>(trasa?.zostaw ?? null)
const ilu = ref(trasa?.ile ?? NA_START)

const sasiad = computed(() => sasiedzi.find(s => s.id === kto.value))
const drugi = computed((): MiejsceTransportu | undefined => trasa?.drugi ?? sasiad.value)
const pol = computed(() => trasa?.pol ?? sasiad.value?.pol ?? 0)
const mozliwe = computed((): Goods[] =>
  trasa?.kierunek === kierunek.value ? trasa.mozliwe : (sasiad.value?.[kierunek.value === 'stad' ? 'tam' : 'tu'] ?? [])
)
const lista = computed(() => (dalsze.value ? sasiedzi : sasiedzi.slice(0, NA_WIERZCHU)))

// Nowe miejsce: od razu kierunek, w którym jest co nosić, a gdy gra coś tu radzi, to jej liczba tragarzy
watch(
  sasiad,
  (s, przed) => {
    if (!s || trasa || s.id === przed?.id) return
    const rada = rady.find(r => r.drugi.id === s.id)
    kierunek.value = rada?.kierunek ?? (s.tam.length ? 'stad' : 'tu')
    ilu.value = rada?.ile ?? NA_START
    towary.value = null
    emit('pokaz', s)
  },
  {immediate: true}
)
function wKierunku(k: 'stad' | 'tu'): void {
  kierunek.value = k
  towary.value = null
}

const daleko = (n: number): string => (n < 1 ? tr('ściana w ścianę') : zLiczba(n, 'pole', 'pola', 'pól'))
/** Bywa kilka takich samych budynków obok siebie, więc bez odległości nie wiadomo, który to */
const podpis = (m: MiejsceTransportu, n: number): string => (m.co === 'budynek' && m.nazwa ? `${m.nazwa}, ${daleko(n)}` : daleko(n))

function zapisz(): void {
  const on = drugi.value
  if (!on) return
  const [z, dokad] = kierunek.value === 'stad' ? [id, on.id] : [on.id, id]
  emit('zapisz', {
    t: 'tragarze',
    ...(trasa && {id: trasa.id}),
    z,
    do: dokad,
    ile: ilu.value,
    towary: towary.value && [...towary.value],
    zostaw: zostaw.value
  })
}
</script>

<template>
  <div class="formularz">
    <template v-if="!drugi">
      <h4>{{ tr('Dokąd albo skąd mają nosić?') }}</h4>
      <ul class="miejsca">
        <li v-for="s in lista" :key="s.id">
          <button type="button" class="miejsce" @click="kto = s.id" @pointerenter="emit('wskaz', s)" @pointerleave="emit('wskaz', null)">
            <span class="okno niebo"><Miejsce :m="s" :szer="62" :wys="48" /></span>
            <span class="nazwa"> <b>{{ nazwaKonca(s) }}</b> <small>{{ podpis(s, s.pol) }}</small> </span>
            <Ikona znak="dalej" />
          </button>
        </li>
      </ul>
      <button v-if="sasiedzi.length > NA_WIERZCHU" type="button" class="guzik" @click="dalsze = !dalsze">
        {{ dalsze ? tr('Pokaż mniej') : tr('Pokaż jeszcze {n}', {n: sasiedzi.length - NA_WIERZCHU}) }}
      </button>
      <p class="cicho">{{ tr('Tragarze chodzą najdalej {n} pól. Dalej sięga taśma.', {n: PROMIEN_TRAGARZA}) }}</p>
    </template>

    <template v-else>
      <div class="miejsce wybrane">
        <span class="okno niebo"><Miejsce :m="drugi" :szer="62" :wys="48" /></span>
        <span class="nazwa"> <b>{{ nazwaKonca(drugi) }}</b> <small>{{ podpis(drugi, pol) }}</small> </span>
        <button type="button" class="oko" :aria-label="tr('Pokaż: {co}', {co: nazwaKonca(drugi)})" @click="emit('pokaz', drugi)">
          <Ikona znak="oko" />
        </button>
        <button v-if="!trasa && sasiedzi.length > 1" type="button" class="guzik" @click="kto = null">{{ tr('Zmień') }}</button>
      </div>

      <div v-if="sasiad" class="kierunki" role="group" :aria-label="tr('W którą stronę')">
        <button type="button" class="stad" :aria-pressed="kierunek === 'stad'" :disabled="!sasiad.tam.length" @click="wKierunku('stad')">
          <Ikona znak="strzalka" /> <b>{{ tr('Stąd tam') }}</b>
          <small>{{ sasiad.tam.length ? tr('zabierają stąd') : tr('nie ma czego') }}</small>
        </button>
        <button type="button" class="tu" :aria-pressed="kierunek === 'tu'" :disabled="!sasiad.tu.length" @click="wKierunku('tu')">
          <Ikona znak="strzalka" /> <b>{{ tr('Stamtąd tu') }}</b>
          <small>{{ sasiad.tu.length ? tr('przynoszą tutaj') : tr('nie ma czego') }}</small>
        </button>
      </div>
      <p v-else class="staly" :class="kierunek">
        <Ikona znak="strzalka" /> {{ kierunek === 'stad' ? tr('Zabierają stąd tam') : tr('Przynoszą stamtąd tutaj') }}
      </p>

      <h4>{{ tr('Co mają nosić?') }}</h4>
      <Towary :wybrane="towary" :mozliwe="mozliwe" :sami="tr('Sami wiedzą, co nosić')" @zmien="towary = $event" />

      <Zostaw :ile="zostaw" :napis="kierunek === 'stad' ? tr('Ma tu zostać') : tr('Ma tam zostać')" @zmien="zostaw = $event" />

      <div class="ilu">
        <label>
          <span>{{ tr('Ilu tragarzy') }} <b class="liczba">{{ ilu }}</b></span>
          <input
            type="range"
            min="1"
            :max="MAX_TRAGARZY"
            :value="ilu"
            :aria-valuetext="tr('{n} {n|tragarz|tragarzy|tragarzy}', {n: ilu})"
            @input="ilu = Number(($event.target as HTMLInputElement).value)"
          />
        </label>
        <div class="wybor">
          <button v-for="n in SZYBKO" :key="n" type="button" class="liczba" :aria-pressed="ilu === n" @click="ilu = n">{{ n }}</button>
        </div>
        <p class="wynik">
          <span><Ikona znak="towary" /> {{ tr('do {n} szt./min', {n: naMinute(pol, ilu)}) }}</span>
          <span><Ikona znak="sklep" /> {{ tr('{cena} za 100 sztuk', {cena: zl(cenaNoszenia(pol, 100))}) }}</span>
        </p>
        <p class="cicho">{{ tr('Płacisz tylko za to, co przeniosą. Kto stoi, nic nie kosztuje.') }}</p>
      </div>

      <div class="rzad">
        <button type="button" class="guzik pelny" :disabled="czeka || (kierunek !== trasa?.kierunek && !mozliwe.length)" @click="zapisz">
          <Ikona :znak="trasa ? 'gotowe' : 'tragarz'" />
          {{ trasa ? tr('Zapisz') : tr('Zatrudnij {n} {n|tragarza|tragarzy|tragarzy}', {n: ilu}) }}
        </button>
        <button
          v-if="trasa"
          type="button"
          class="guzik grozny"
          :disabled="czeka"
          @click="emit('zapisz', {t: 'zwolnij-tragarzy', id: trasa.id})"
        >
          <Ikona znak="zamknij" /> {{ tr('Zwolnij') }}
        </button>
        <button type="button" class="guzik" @click="emit('koniec')"><Ikona znak="wstecz" /> {{ tr('Wróć') }}</button>
      </div>
    </template>
    <div v-if="!drugi" class="rzad">
      <button type="button" class="guzik" @click="emit('koniec')"><Ikona znak="wstecz" /> {{ tr('Wróć') }}</button>
    </div>
  </div>
</template>

<style scoped>
.formularz {
  --ikona: 20px;
  display: grid;
  gap: 14px;
}

h4 {
  margin: 0 0 -6px;
  font: 720 21px/1 var(--napis);
}

.miejsca {
  display: grid;
  gap: 7px;
}

.miejsce {
  display: grid;
  grid-template-columns: 62px minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 60px;
  padding: 6px 12px 6px 7px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  text-align: left;
}

button.miejsce {
  grid-template-columns: 62px minmax(0, 1fr) auto;
}

button.miejsce:hover {
  box-shadow: 0 3px 0 var(--granat-j);
}

.wybrane {
  padding-right: 8px;
}

.okno {
  overflow: hidden;
  border-radius: 7px;
  corner-shape: bevel;
}

.nazwa {
  display: grid;
  gap: 3px;
  font: 740 21px/1 var(--napis);
}

small {
  color: var(--szary);
  font: 620 17px/1.1 var(--napis);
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

.kierunki {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.kierunki button {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 2px 10px;
  min-height: 64px;
  padding: 8px 12px;
  border: 0;
  border-radius: 11px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: inset 0 0 0 2px var(--linia);
  text-align: left;
}

.kierunki .ikona {
  --ikona: 26px;
  grid-row: span 2;
  color: var(--granat);
}

.kierunki b {
  font: 760 22px/1 var(--napis);
}

.stad .ikona {
  rotate: 90deg;
}

.tu .ikona {
  rotate: -90deg;
}

.kierunki [aria-pressed='true'] {
  background: #dbe6f6;
  box-shadow: inset 0 0 0 3px var(--granat);
}

.kierunki .tu[aria-pressed='true'] {
  background: #dff1e5;
  box-shadow: inset 0 0 0 3px var(--zielen);
}

.kierunki .tu .ikona {
  color: var(--zielen-c);
}

.kierunki button:disabled {
  background: var(--papier-c);
  box-shadow: none;
  color: var(--szary);
  cursor: var(--mysz);
}

.kierunki button:disabled .ikona {
  color: var(--szary);
  opacity: 0.5;
}

.staly {
  display: flex;
  align-items: center;
  gap: 9px;
  font: 720 21px/1.1 var(--napis);
}

.ilu {
  display: grid;
  gap: 4px;
}

label span {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  font: 720 21px/1 var(--napis);
}

label b {
  font-size: 28px;
  font-weight: 830;
}

.wynik {
  --ikona: 18px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 18px;
  margin-top: 8px;
  font: 740 21px/1.1 var(--napis);
}

.wynik span {
  display: flex;
  align-items: center;
  gap: 7px;
}

.wynik .ikona {
  color: var(--granat-j);
}
</style>
