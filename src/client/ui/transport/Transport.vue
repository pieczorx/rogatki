<script setup lang="ts">
import {computed, nextTick, ref, watch} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {Action} from '../../../shared/protocol.ts'
import {PROMIEN_TRAGARZA} from '../../../shared/transport.ts'
import {type Brama, useTool} from '../../state.ts'
import {nazwaKonca, wolno} from '../../transport.ts'
import {world} from '../../world.ts'
import Ikona from '../Ikona.vue'
import Rzecz from '../Rzecz.vue'
import {zl} from '../slowa.ts'
import {nazwaTowaru} from '../surowce.ts'
import {kluczBramki, podswietlanie, sledzTransport, strumienie} from './stan.ts'
import Tragarze from './Tragarze.vue'
import UstawBramke from './UstawBramke.vue'
import Wiersz from './Wiersz.vue'

/**
 * Wszystko, co wchodzi do tego miejsca i z niego wychodzi: tragarzami i taśmą, na jednej liście. Formularz zajmuje miejsce listy,
 * bo na telefonie obie rzeczy naraz byłyby trzy ekrany od siebie.
 */
const props = defineProps<{id: number; bramka?: Brama}>()
const {stan, czeka, zrob} = sledzTransport(() => props.id)
const {wskaz, pokaz} = podswietlanie()

type Edycja = {co: 'nowi'} | {co: 'trasa'; id: number} | {co: 'bramka'; klucz: string}
const edycja = ref<Edycja | null>(null)
const lista = strumienie(stan)
const pusto = computed(() => !lista.value.tu.length && !lista.value.stad.length)
const koszt = computed(() => (stan.value?.trasy ?? []).reduce((sum, t) => sum + t.koszt, 0))
const rady = computed(() => stan.value?.rady ?? [])
/** W cudzym miejscu bez zgody niczego się nie podłącza, ale widać, co przez nie idzie */
const moje = computed(() => wolno((world.buildings.get(props.id) ?? world.stations.get(props.id))?.owner ?? null))

const trasa = computed(() => {
  const e = edycja.value
  return e?.co === 'trasa' ? stan.value?.trasy.find(t => t.id === e.id) : undefined
})
const otwarta = computed(() => {
  const e = edycja.value
  return e?.co === 'bramka' ? stan.value?.bramki.find(b => kluczBramki({x: b.x, y: b.y, dir: b.bramka.dir}) === e.klucz) : undefined
})
const formularz = computed(() => edycja.value?.co === 'nowi' || trasa.value !== undefined || otwarta.value !== undefined)
const tytul = computed(() =>
  otwarta.value ? tr('Bramka taśmy') : trasa.value ? tr('Tragarze') : edycja.value?.co === 'nowi' ? tr('Nowi tragarze') : tr('Transport')
)

const sekcja = ref<HTMLElement>()
/** Formularz bywa wyższy od listy, a bramka kliknięta na mapie otwiera panel od góry */
async function przewin(): Promise<void> {
  await nextTick()
  sekcja.value?.scrollIntoView({block: 'start', behavior: 'smooth'})
}
function otworz(e: Edycja | null): void {
  edycja.value = e
  wskaz(null)
  void przewin()
}
watch(
  () => props.bramka,
  b => (edycja.value = b ? {co: 'bramka', klucz: kluczBramki(b)} : null),
  {immediate: true}
)
watch(
  () => otwarta.value !== undefined && props.bramka !== undefined,
  jest => jest && void przewin()
)
watch(
  () => props.id,
  () => (edycja.value = props.bramka ? {co: 'bramka', klucz: kluczBramki(props.bramka)} : null)
)

async function zapisz(action: Action): Promise<void> {
  if (await zrob(action)) otworz(null)
}
async function zdejmij(): Promise<void> {
  const b = otwarta.value
  if (b && (await zrob({t: 'bramka', x: b.x, y: b.y, dir: b.bramka.dir, ustaw: null}))) otworz(null)
}
</script>

<template>
  <section v-if="stan && (moje || !pusto)" ref="sekcja" class="sekcja transport" data-krok="transport">
    <h3>
      {{ tytul }}
      <small v-if="!formularz && koszt > 0">{{ tr('tragarze: {cena} na minutę', {cena: zl(Math.ceil(koszt))}) }}</small>
    </h3>

    <UstawBramke v-if="otwarta" :b="otwarta" :czeka="czeka" @zrob="zrob" @koniec="otworz(null)" @zdjeta="zdejmij" @pokaz="pokaz" />
    <Tragarze
      v-else-if="formularz"
      :id="id"
      :key="trasa?.id ?? 0"
      :sasiedzi="stan.sasiedzi"
      :rady="rady"
      :trasa="trasa"
      :czeka="czeka"
      @zapisz="zapisz"
      @koniec="otworz(null)"
      @wskaz="wskaz"
      @pokaz="pokaz"
    />

    <template v-else>
      <div v-if="rady.length" class="rady plakat">
        <p>{{ tr('Towar sam nie przejdzie. Gra wie, kogo tu brakuje:') }}</p>
        <ul>
          <li v-for="(r, i) in rady" :key="i" :class="r.kierunek">
            <Ikona znak="strzalka" class="strzalka" />
            <span class="nazwa">{{
              r.kierunek === 'stad' ? tr('do: {kto}', {kto: nazwaKonca(r.drugi)}) : tr('z: {kto}', {kto: nazwaKonca(r.drugi)})
            }}</span>
            <Rzecz v-for="g in r.towary.slice(0, 3)" :key="g" :towar="g" :wys="24" :opis="nazwaTowaru(g)" />
            <span class="ilu">{{ tr('{n} {n|tragarz|tragarzy|tragarzy}', {n: r.ile}) }}</span>
          </li>
        </ul>
        <button type="button" class="guzik pelny podlacz" data-krok="podlacz" :disabled="czeka" @click="zrob({t: 'podlacz', id})">
          <Ikona znak="tragarz" /> {{ tr('Podłącz, co trzeba') }}
        </button>
        <p class="cicho">{{ tr('Płacisz tylko za to, co przeniosą.') }}</p>
      </div>

      <template v-for="k in ['tu', 'stad'] as const" :key="k">
        <template v-if="lista[k].length">
          <h4>{{ k === 'tu' ? tr('Wchodzi') : tr('Wychodzi') }}</h4>
          <ul class="lista">
            <li v-for="s in lista[k]" :key="s.klucz">
              <Wiersz
                :s="s"
                :moge="world.moge(s.owner)"
                :wypraszam="moje && !!s.trasa"
                @zwolnij="s.trasa && zrob({t: 'zwolnij-tragarzy', id: s.trasa.id})"
                @wskaz="wskaz"
                @pokaz="pokaz"
                @zmien="
                  otworz(
                    s.trasa
                      ? {co: 'trasa', id: s.trasa.id}
                      : {co: 'bramka', klucz: kluczBramki({x: s.bramka!.x, y: s.bramka!.y, dir: s.bramka!.bramka.dir})}
                  )
                "
              />
            </li>
          </ul>
        </template>
      </template>

      <p v-if="moje && pusto && !rady.length" class="cicho">
        {{
          stan.sasiedzi.length
            ? tr('Nikt tu jeszcze nic nie nosi.')
            : tr('Do {n} pól stąd nie ma z kim wymieniać towaru. Postaw bliżej magazyn albo rampę, albo pociągnij taśmę.', {
                n: PROMIEN_TRAGARZA
              })
        }}
      </p>
      <div v-if="moje" class="rzad">
        <button
          v-if="stan.sasiedzi.length"
          type="button"
          class="guzik"
          :class="{pelny: !rady.length && pusto}"
          data-krok="tragarze"
          @click="otworz({co: 'nowi'})"
        >
          <Ikona znak="tragarz" /> {{ tr('Zatrudnij tragarzy') }}
        </button>
        <button type="button" class="guzik" @click="useTool({kind: 'tasma', z: id})">
          <Ikona znak="tasma" /> {{ tr('Pociągnij taśmę stąd') }}
        </button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.transport {
  --ikona: 20px;
  scroll-margin-top: 8px;
}

h3 small {
  color: var(--szary);
  font: 620 18px/1 var(--napis);
}

h4 {
  margin: 12px 0 0;
  color: var(--szary);
  font: 760 19px/1 var(--napis);
}

h3 + h4 {
  margin-top: 0;
}

.lista > li + li {
  border-top: 2px solid var(--papier-c);
}

.rady {
  --faza: 10px;
  display: grid;
  gap: 9px;
  margin-bottom: 4px;
  padding: 12px 15px 14px;
  line-height: 1.3;
}

.rady ul {
  display: grid;
  gap: 5px;
}

.rady li {
  --ikona: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  font: 720 20px/1.1 var(--napis);
}

.rady .strzalka {
  rotate: 90deg;
}

.rady .tu .strzalka {
  rotate: -90deg;
}

.rady .nazwa {
  flex: 1;
  min-width: 0;
}

.rady .ilu {
  font-weight: 620;
}

.podlacz {
  --ikona: 26px;
  width: 100%;
  min-height: 56px;
  font-size: 25px;
}

.rzad {
  margin-top: 12px;
}
</style>
