<script setup lang="ts">
import {computed, nextTick, ref, watch} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {Action} from '../../../shared/protocol.ts'
import {PROMIEN_TRAGARZA} from '../../../shared/transport.ts'
import {type Brama, ui, useTool} from '../../state.ts'
import {wolno} from '../../transport.ts'
import {world} from '../../world.ts'
import Ikona from '../Ikona.vue'
import Pewne from '../Pewne.vue'
import {zl} from '../slowa.ts'
import Podlacz from './Podlacz.vue'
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
const wszystkieRady = computed(() => stan.value?.rady ?? [])
const rady = computed(() => wszystkieRady.value.filter(r => !r.zwolnieni))
/** Tych gracz sam odprawił, więc gra ich nie namawia, tylko pamięta, że byli */
const zwolnieni = computed(() => wszystkieRady.value.length - rady.value.length)

/** Wszyscy moi tragarze przy tym miejscu: tylko tych zwalnia jeden przycisk */
const moi = computed(() => {
  const trasy = (stan.value?.trasy ?? []).filter(t => t.owner === ui.me?.id)
  return {tras: trasy.length, ilu: trasy.reduce((n, t) => n + t.ile, 0), koszt: trasy.reduce((n, t) => n + t.koszt, 0)}
})
const czyZwolnic = computed(() => {
  const {ilu, koszt: ile} = moi.value
  const n = {n: ilu, cena: zl(Math.ceil(ile))}
  return ile > 0
    ? tr('Zwolnij {n} {n|tragarza|tragarzy|tragarzy}, oszczędzisz {cena} na minutę', n)
    : tr('Zwolnij {n} {n|tragarza|tragarzy|tragarzy}', n)
})

/** Co właśnie powstało jednym kliknięciem. `zNowu`: wrócili ci, których gracz kiedyś zwolnił, więc cofnięcie znowu ich zwalnia. */
const cofnac = ref<{trasy: number[]; ilu: number; zNowu: boolean} | null>(null)
async function podlacz(zNowu = false): Promise<void> {
  const wynik = await zrob({t: 'podlacz', id: props.id, ...(zNowu && {zwolnieni: true})})
  const nowe = new Set(wynik?.podlaczeni)
  const ilu = (stan.value?.trasy ?? []).filter(t => nowe.has(t.id)).reduce((n, t) => n + t.ile, 0)
  if (ilu) cofnac.value = {trasy: [...nowe], ilu, zNowu}
}
async function cofnij(): Promise<void> {
  const c = cofnac.value
  if (c && (await zrob({t: 'zwolnij-wszystkich', id: props.id, trasy: c.trasy, ...(!c.zNowu && {cofam: true})}))) cofnac.value = null
}
async function zwolnijWszystkich(): Promise<void> {
  if (await zrob({t: 'zwolnij-wszystkich', id: props.id})) cofnac.value = null
}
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
  () => {
    edycja.value = props.bramka ? {co: 'bramka', klucz: kluczBramki(props.bramka)} : null
    cofnac.value = null
  }
)

async function zapisz(action: Action): Promise<void> {
  if (!(await zrob(action))) return
  cofnac.value = null
  otworz(null)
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
      :rady="wszystkieRady"
      :trasa="trasa"
      :czeka="czeka"
      @zapisz="zapisz"
      @koniec="otworz(null)"
      @wskaz="wskaz"
      @pokaz="pokaz"
    />

    <template v-else>
      <Podlacz v-if="rady.length" :rady="rady" :czeka="czeka" @podlacz="podlacz()" @wskaz="wskaz" @pokaz="pokaz" />
      <div v-if="cofnac" class="pasek dobrze" role="status">
        <Ikona znak="gotowe" />
        <span>{{ tr('Pracuje już {n} {n|nowy tragarz|nowych tragarzy|nowych tragarzy}.', {n: cofnac.ilu}) }}</span>
        <button type="button" class="guzik" :disabled="czeka" @click="cofnij"><Ikona znak="zawroc" /> {{ tr('Cofnij') }}</button>
      </div>
      <div v-else-if="zwolnieni" class="pasek">
        <Ikona znak="tragarz" />
        <span>
          {{ tr('{n} {n|trasa stoi, bo ją zwolniono|trasy stoją, bo je zwolniono|tras stoi, bo je zwolniono}.', {n: zwolnieni}) }}
        </span>
        <button type="button" class="guzik" :disabled="czeka" @click="podlacz(true)">{{ tr('Przywróć') }}</button>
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

      <p v-if="moje && pusto && !wszystkieRady.length" class="cicho">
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
      <Pewne
        v-if="moi.tras > 1"
        class="wszyscy"
        :opis="tr('Zwolnij wszystkich')"
        :pytanie="czyZwolnic"
        ikona="tragarz"
        :disabled="czeka"
        @tak="zwolnijWszystkich"
      />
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

.pasek {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
  padding: 6px 8px 4px 12px;
  border-radius: 8px;
  corner-shape: bevel;
  background: var(--papier-c);
  color: var(--szary);
  font: 680 19px/1.1 var(--napis);
}

.pasek.dobrze {
  background: #d9efdc;
  color: #14532d;
}

.pasek span {
  flex: 1;
}

.rzad {
  margin-top: 12px;
}

.wszyscy {
  margin-top: 8px;
}
</style>
