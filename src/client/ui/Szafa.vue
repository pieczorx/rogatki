<script setup lang="ts">
import {computed, ref} from 'vue'
import {wearable} from '../../shared/catalog/rzeczy.ts'
import {type Garment, GARMENT_LIST, garment} from '../../shared/catalog/ubrania.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {putOn, takeOff, type Wear} from '../../shared/ludzie.ts'
import {profile} from '../profile.ts'
import {lookKey} from '../render/chars/figure.ts'
import type {Trick} from '../render/chars/moves.ts'
import {portrait} from '../render/chars/portrait.ts'
import {ui} from '../state.ts'
import Ikona from './Ikona.vue'
import {DZIALY, nazwaStroju, odlozStroj, pelnoStrojow, ruch, stroje, taSama, ubior, wyrzucStroj, znaczki} from './moda.ts'
import Obraz from './Obraz.vue'
import Ubranie from './Ubranie.vue'

/** Szafa z tym, co się ma: zakładanie jest za darmo. Zdarzenie mówi, jak postać ma zareagować. */
const emit = defineEmits<{zmiana: [Trick]}>()

const STROJE = 'stroje'
/** Każdy ma to od początku, więc nikt tego nie trzyma w szafie na serwerze */
const DARMOWE = GARMENT_LIST.filter(g => g.price === 0).map(g => g.id)

const mam = computed((): Garment[] => {
  const ids = new Set([...DARMOWE, ...(ui.me?.wardrobe ?? []), ...Object.values(profile.look.wear)])
  return [...ids].flatMap(id => garment(id) ?? [])
})
const dzialy = computed(() => [
  ...DZIALY.map(d => ({...d, rzeczy: mam.value.filter(g => d.slots.includes(g.slot))})).filter(d => d.rzeczy.length),
  {id: STROJE, nazwa: tr('Stroje'), rzeczy: []}
])
const wybrany = ref('calosc')
const dzial = computed(() => dzialy.value.find(d => d.id === wybrany.value) ?? dzialy.value[0]!)
const naSobie = (g: Garment): boolean => profile.look.wear[g.slot] === g.id
const zapisany = computed(() => stroje.some(w => taSama(w, profile.look.wear)))

function ubierz(wear: Wear, jak: Trick): void {
  profile.look = {...profile.look, wear}
  emit('zmiana', jak)
}
const przelacz = (g: Garment): void => ubierz(naSobie(g) ? takeOff(profile.look.wear, g.slot) : putOn(profile.look.wear, g), ruch(g))

/** Ze stroju zapisanego na innym koncie zostaje to, co wisi w tej szafie */
const przebierz = (wear: Wear): void =>
  ubierz(
    ubior(
      {},
      Object.values(wear).filter(id => wearable(id, ui.me?.wardrobe ?? []))
    ),
    'taniec'
  )
</script>

<template>
  <div class="szafa">
    <nav class="zakladki" data-zakladki role="tablist" :aria-label="tr('Co zmieniasz')">
      <button v-for="d in dzialy" :key="d.id" type="button" role="tab" :aria-selected="dzial.id === d.id" @click="wybrany = d.id">
        {{ d.nazwa }}
      </button>
    </nav>

    <ul v-if="dzial.id === STROJE" class="przewijane">
      <li>
        <button type="button" class="nowy" :disabled="zapisany || pelnoStrojow()" @click="odlozStroj(profile.look.wear)">
          <Ikona znak="plus" />
          <span class="nazwa">
            {{ zapisany ? tr('Ten strój już tu wisi') : pelnoStrojow() ? tr('Brak wolnych wieszaków') : tr('Zapisz to, co na mnie') }}
          </span>
        </button>
      </li>
      <li v-for="(w, i) in stroje" :key="lookKey({...profile.look, wear: w})">
        <button type="button" :aria-pressed="taSama(w, profile.look.wear)" @click="przebierz(w)">
          <span class="kadr">
            <Obraz
              :klucz="`strój:false:${lookKey({...profile.look, wear: w})}`"
              :ksztalt="() => portrait({...profile.look, wear: w}, false)"
              widok="bok"
              :wys="120"
              :szer="92"
            />
          </span>
          <span class="nazwa">{{ nazwaStroju(w) }}</span>
        </button>
        <button type="button" class="wyrzuc" :aria-label="tr('Wyrzuć strój')" @click="wyrzucStroj(i)"><Ikona znak="zamknij" /></button>
      </li>
    </ul>
    <ul v-else :key="dzial.id" class="przewijane">
      <li v-for="g in dzial.rzeczy" :key="g.id">
        <button type="button" :aria-pressed="naSobie(g)" @click="przelacz(g)">
          <span class="kadr"><Ubranie :id="g.id" :wys="84" /></span>
          <span class="znaczki"><Ikona v-for="z in znaczki(g)" :key="z.znak" :znak="z.znak" :opis="z.opis" /></span>
          <span class="nazwa">{{ tr(g.name) }}</span>
        </button>
      </li>
    </ul>
    <p v-if="mam.length <= DARMOWE.length" class="cicho">{{ tr('Reszta garderoby wisi w sklepach.') }}</p>
  </div>
</template>

<style scoped>
.szafa {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.zakladki {
  flex: none;
  padding-inline: 6px;
  border-radius: 12px;
  corner-shape: bevel;
}

ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(98px, 1fr));
  align-content: start;
  gap: 10px 8px;
  min-height: 0;
  padding: 12px 2px;
}

li {
  position: relative;
}

/* Pusta półka na stroje ma jeden kafelek; na całą szerokość trafia w niego pad schodzący z ostatniej zakładki */
li:only-child:has(.nowy) {
  grid-column: 1 / -1;
}

li button:first-child {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  height: 100%;
  min-height: 128px;
  padding: 0;
  overflow: clip;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  color: var(--druk);
  box-shadow: 0 4px 0 var(--linia);
  font: 680 17px/1 var(--napis);
  text-align: center;
  text-wrap: balance;
}

li button[aria-pressed='true'] {
  background: #fff3cf;
  box-shadow:
    inset 0 0 0 4px var(--zolty),
    0 4px 0 var(--zolty-c);
}

li button:focus-visible {
  outline: 4px solid var(--granat);
  outline-offset: -4px;
}

/* Drążek w szafie, na którym wszystko wisi */
.kadr {
  display: grid;
  place-items: center;
  width: 100%;
  padding: 11px 0 0;
  background: linear-gradient(#b98147, #a8733f) 0 5px / 100% 4px no-repeat;
}

.znaczki {
  --ikona: 15px;
  position: absolute;
  top: 13px;
  right: 7px;
  display: grid;
  gap: 3px;
  color: var(--granat-j);
}

.nazwa {
  display: grid;
  flex: 1;
  place-items: center;
  min-height: 34px;
  padding: 3px 6px 7px;
}

li .nowy {
  --ikona: 34px;
  justify-content: center;
  background: var(--papier-c);
  color: var(--granat);
}

.nowy .nazwa {
  flex: none;
}

.nowy:disabled {
  color: var(--szary);
}

/* Na tyle nisko, żeby pad schodzący z zakładek trafiał w strój, a nie w kosz */
.wyrzuc {
  --ikona: 15px;
  position: absolute;
  top: 16px;
  right: 2px;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 0;
  background: none;
  color: var(--szary);
}

.wyrzuc:hover {
  color: var(--czerwien-c);
}
</style>
