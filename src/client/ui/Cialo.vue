<script setup lang="ts">
import {computed, onBeforeUnmount, ref, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {
  type BeardId,
  BEARDS,
  BODIES,
  type BodyId,
  type BodyLook,
  bodyChanged,
  bodyOf,
  CAVE_WEAR,
  FACES,
  HAIR_COLORS,
  type HairId,
  HAIRS,
  type HumanLook,
  SKINS
} from '../../shared/ludzie.ts'
import {randomBody} from '../profile.ts'
import type {Trick} from '../render/chars/moves.ts'
import {GOTOWI} from './gotowi.ts'
import Ikona from './Ikona.vue'
import Miniatura from './Miniatura.vue'
import {zapomnij} from './portrety.ts'
import {uklad} from './uklad.ts'

/** Konfigurator ciała: gotowe postacie i pięć rzeczy, które da się w nich zmienić. Zdarzenie mówi, jak postać ma zareagować. */
const props = defineProps<{cialo: BodyLook}>()
const emit = defineEmits<{zmiana: [BodyLook, Trick]}>()

type Karta = 'gotowe' | 'sylwetka' | 'karnacja' | 'twarz' | 'wlosy' | 'zarost'
const KARTY: Record<Karta, {nazwa: string; jak: Trick}> = {
  gotowe: {nazwa: tr('Postacie'), jak: 'obrot'},
  sylwetka: {nazwa: tr('Sylwetka'), jak: 'obrot'},
  karnacja: {nazwa: tr('Karnacja'), jak: 'salut'},
  twarz: {nazwa: tr('Twarz'), jak: 'okulary'},
  wlosy: {nazwa: tr('Włosy'), jak: 'czapka'},
  zarost: {nazwa: tr('Zarost'), jak: 'okulary'}
}
/** Na telefonie gotowe postacie są pierwszą kartą, a na dużym ekranie stoją nad kartami przez cały czas */
const karty = computed(() => (Object.keys(KARTY) as Karta[]).filter(k => k !== 'gotowe' || uklad.ciasno))
const wybrana = ref<Karta>('gotowe')
const karta = computed(() => (karty.value.includes(wybrana.value) ? wybrana.value : 'wlosy'))

const obraz = (zmiana: Partial<BodyLook> = {}): HumanLook => ({...bodyOf(props.cialo), ...zmiana, wear: {}})

interface Kafel {
  klucz: string
  nazwa: string
  zmiana: Partial<BodyLook>
  look: HumanLook
}
const kafle = computed((): Kafel[] => {
  const lista = <T extends string>(z: Record<T, string>, pole: keyof BodyLook): Kafel[] =>
    (Object.keys(z) as T[]).map(id => ({klucz: id, nazwa: z[id], zmiana: {[pole]: id}, look: obraz({[pole]: id})}))
  switch (karta.value) {
    case 'sylwetka':
      return lista<BodyId>(BODIES, 'body').map(k => ({...k, look: {...k.look, wear: CAVE_WEAR}}))
    case 'twarz':
      return FACES.map((nazwa, face) => ({klucz: nazwa, nazwa, zmiana: {face}, look: obraz({face})}))
    case 'wlosy':
      return lista<HairId>(HAIRS, 'hair')
    case 'zarost':
      return lista<BeardId>(BEARDS, 'beard')
    default:
      return []
  }
})
const wybrany = (zmiana: Partial<BodyLook>): boolean => !bodyChanged(props.cialo, {...props.cialo, ...zmiana})

/** Próbki koloru: karnacja na swojej karcie, a kolor włosów nad fryzurami i zarostem */
const probki = computed(() => {
  if (karta.value === 'karnacja') return {pole: 'skin' as const, nazwa: tr('Karnacja'), lista: SKINS}
  return karta.value === 'wlosy' || karta.value === 'zarost'
    ? {pole: 'hairColor' as const, nazwa: tr('Kolor włosów'), lista: HAIR_COLORS}
    : null
})

const gotowa = computed(() => GOTOWI.find(g => !bodyChanged(g.cialo, props.cialo)))

watch(karta, zapomnij, {flush: 'pre'})
onBeforeUnmount(zapomnij)

const zmien = (zmiana: Partial<BodyLook>, jak = KARTY[karta.value].jak): void => emit('zmiana', {...bodyOf(props.cialo), ...zmiana}, jak)
</script>

<template>
  <div class="cialo">
    <section v-if="!uklad.ciasno" class="gotowi">
      <h2>{{ gotowa ? tr(gotowa.nazwa) : tr('Kto wychodzi z jaskini?') }}</h2>
      <ul>
        <li v-for="g in GOTOWI" :key="g.nazwa">
          <button
            type="button"
            :aria-pressed="g === gotowa"
            :aria-label="tr(g.nazwa)"
            :title="tr(g.nazwa)"
            @click="zmien(g.cialo, 'obrot')"
          >
            <Miniatura :look="{...g.cialo, wear: {}}" glowa />
          </button>
        </li>
      </ul>
    </section>
    <button type="button" class="losuj" @click="zmien(randomBody(), 'podskok')">
      <Ikona znak="kostka" /> <span>{{ tr('Zaskocz mnie') }}</span>
    </button>

    <nav class="zakladki" data-zakladki role="tablist" :aria-label="tr('Co zmieniasz')">
      <button v-for="k in karty" :key="k" type="button" role="tab" :aria-selected="karta === k" @click="wybrana = k">
        {{ KARTY[k].nazwa }}
      </button>
    </nav>
    <div :key="karta" class="karta przewijane">
      <template v-if="probki">
        <p class="kolor">{{ probki.nazwa }}: <b>{{ tr(probki.lista[cialo[probki.pole]]!.name) }}</b></p>
        <ul class="probki" :class="{duze: karta === 'karnacja'}">
          <li v-for="(p, i) in probki.lista" :key="p.name">
            <button
              type="button"
              :style="{'--kolor': p.color}"
              :aria-pressed="cialo[probki.pole] === i"
              :aria-label="tr(p.name)"
              :title="tr(p.name)"
              @click="zmien({[probki.pole]: i})"
            />
          </li>
        </ul>
      </template>
      <ul v-if="karta === 'gotowe'" class="kafle">
        <li class="traf">
          <button type="button" @click="zmien(randomBody(), 'podskok')">
            <span class="kadr"><Ikona znak="kostka" /></span>
            <span class="nazwa">{{ tr('Zaskocz mnie') }}</span>
          </button>
        </li>
        <li v-for="g in GOTOWI" :key="g.nazwa">
          <button type="button" :aria-pressed="g === gotowa" @click="zmien(g.cialo)">
            <span class="kadr"><Miniatura :look="{...g.cialo, wear: {}}" glowa /></span>
            <span class="nazwa">{{ tr(g.nazwa) }}</span>
          </button>
        </li>
      </ul>
      <ul v-else-if="kafle.length" class="kafle" :class="{cale: karta === 'sylwetka'}">
        <li v-for="k in kafle" :key="k.klucz">
          <button type="button" :aria-pressed="wybrany(k.zmiana)" @click="zmien(k.zmiana)">
            <span class="kadr"><Miniatura :look="k.look" :glowa="karta !== 'sylwetka'" /></span>
            <span class="nazwa">{{ tr(k.nazwa) }}</span>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.cialo {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.gotowi {
  flex: none;
}

/* Prawą część wiersza zajmuje „Zaskocz mnie” */
h2 {
  display: flex;
  align-items: center;
  min-height: 48px;
  padding: 0 190px 0 4px;
  font: 780 27px/1 var(--napis);
  text-wrap: balance;
}

.gotowi ul {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 7px 6px;
  padding: 6px 0 14px;
}

.gotowi li button,
.kafle button {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 0;
  overflow: clip;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  font: 680 17px/1 var(--napis);
  text-align: center;
  text-wrap: balance;
}

.gotowi li button {
  aspect-ratio: 1;
  background: #cfe4ea;
}

.gotowi li button[aria-pressed='true'],
.kafle button[aria-pressed='true'] {
  background: var(--zolty);
  box-shadow:
    inset 0 0 0 4px var(--zolty),
    0 4px 0 var(--zolty-c);
}

.gotowi li button[aria-pressed='true'] :deep(canvas) {
  padding: 4px;
}

button:focus-visible {
  outline: 4px solid var(--granat);
  outline-offset: -4px;
}

.losuj {
  --ikona: 22px;
  position: absolute;
  top: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 14px;
  border: 0;
  border-radius: 11px;
  corner-shape: bevel;
  background: var(--granat);
  box-shadow: 0 4px 0 var(--granat-c);
  color: #fff;
  font: 720 20px/1 var(--napis);
}

/* Na telefonie „Zaskocz mnie” jest pierwszym kafelkiem */
.ciasno .losuj {
  display: none;
}

.losuj:hover {
  background: var(--granat-j);
}

.losuj:active {
  box-shadow: 0 1px 0 var(--granat-c);
  translate: 0 3px;
}

.zakladki {
  flex: none;
  padding-inline: 6px;
  border-radius: 12px;
  corner-shape: bevel;
}

/* Sześć kart mieści się na telefonie w jednym rzędzie, bo o schowanej nikt by się nie dowiedział */
@media (width <= 480px), (height <= 540px) {
  .zakladki {
    gap: 0;
    padding-inline: 3px;
  }

  .zakladki button {
    padding-inline: 5px;
    font-size: 17.5px;
  }
}

.karta {
  flex: 1;
  min-height: 0;
  padding: 10px 2px 26px;
  /* Lista jest dłuższa niż panel: przycięte w pół słowa nazwy wyglądałyby na błąd */
  mask-image: linear-gradient(#0000, #000 8px calc(100% - 30px), #0000 calc(100% - 2px));
}

.kolor {
  padding: 0 4px 7px;
  color: var(--szary);
  font: 640 18px/1.1 var(--napis);
}

.kolor b {
  color: var(--druk);
  font-weight: 760;
}

.probki {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 7px;
  padding-bottom: 14px;
}

.probki.duze {
  grid-template-columns: repeat(6, 1fr);
}

.probki button {
  display: block;
  width: 100%;
  height: 44px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: var(--kolor);
  box-shadow:
    inset 0 -5px 0 rgb(0 0 0 / 0.16),
    inset 0 0 0 1.5px rgb(0 0 0 / 0.16);
}

.probki.duze button {
  height: 58px;
}

.probki button[aria-pressed='true'] {
  box-shadow:
    inset 0 0 0 4px var(--granat),
    inset 0 0 0 7px var(--biel);
}

.kafle {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(98px, 1fr));
  align-content: start;
  gap: 10px 8px;
}

.kadr {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  background: #cfe4ea;
}

.traf .kadr {
  --ikona: 52%;
  display: grid;
  place-items: center;
  background: var(--granat);
  color: #fff;
}

.cale {
  grid-template-columns: repeat(5, 1fr);
}

.cale .kadr {
  aspect-ratio: 4 / 5;
}

.nazwa {
  display: grid;
  flex: 1;
  place-items: center;
  min-height: 34px;
  padding: 3px 5px 5px;
}
</style>
