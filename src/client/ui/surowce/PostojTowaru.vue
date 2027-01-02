<script setup lang="ts">
import {computed, ref} from 'vue'
import type {Goods} from '../../../shared/catalog/types.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {CZEKA_NA_PELNY_MS, type Postoj} from '../../../shared/surowce.ts'
import {zegarem} from '../dostawy.ts'
import Ikona from '../Ikona.vue'
import Rzecz from '../Rzecz.vue'
import {nazwaTowaru} from '../surowce.ts'

/** Co pociąg robi z towarem na jednym przystanku. Domyślnie sam wie, a każda zmiana zapisuje się od razu. */
const props = defineProps<{postoj: Postoj | undefined; towary: Goods[]; nazwa: string}>()
const emit = defineEmits<{ustaw: [postoj: Postoj | null]}>()

type Tryb = 'sam' | 'wybrane' | 'oprocz' | 'nic'
/** Wybrane, zanim padnie pierwszy towar: serwer nie zapisuje pustego „tylko te” inaczej niż „nic”, a pustego „oprócz” wcale */
const wybiera = ref<'wybrane' | 'oprocz' | null>(null)
const tryb = computed((): Tryb => {
  const {laduj, oprocz} = props.postoj ?? {}
  return wybiera.value ?? (laduj?.length ? 'wybrane' : laduj ? 'nic' : oprocz ? 'oprocz' : 'sam')
})
const TRYBY: readonly (readonly [Tryb, string])[] = [
  ['sam', tr('Co trzeba')],
  ['wybrane', tr('Tylko te')],
  ['oprocz', tr('Bez tych')],
  ['nic', tr('Nic')]
]
const OPISY: Record<Tryb, string> = {
  sam: tr('Bierze to, na co ktoś dalej czeka.'),
  wybrane: tr('Stuknij towary, które ma zabierać.'),
  oprocz: tr('Stuknij towary, których ma nie ruszać.'),
  nic: tr('Tu niczego nie zabierze.')
}
const zaznaczone = computed((): readonly Goods[] => (tryb.value === 'oprocz' ? props.postoj?.oprocz : props.postoj?.laduj) ?? [])

interface Zmiana {
  laduj?: Goods[] | null
  oprocz?: Goods[] | null
  nieWyladowuj?: boolean
  pelny?: boolean
}
function zapisz(zmiana: Zmiana): void {
  const {
    laduj = props.postoj?.laduj,
    oprocz = props.postoj?.oprocz,
    nieWyladowuj = !!props.postoj?.nieWyladowuj,
    pelny = !!props.postoj?.pelny
  } = zmiana
  const nowy: Postoj = {...(laduj ? {laduj} : oprocz?.length && {oprocz}), ...(nieWyladowuj && {nieWyladowuj}), ...(pelny && {pelny})}
  emit('ustaw', Object.keys(nowy).length ? nowy : null)
}
function ustawTryb(t: Tryb): void {
  if (t === tryb.value) return
  wybiera.value = t === 'wybrane' || t === 'oprocz' ? t : null
  zapisz({laduj: t === 'nic' ? [] : null, oprocz: null, ...(t === 'nic' && {pelny: false})})
}
function przelacz(g: Goods): void {
  const mam = zaznaczone.value
  const nowe = mam.includes(g) ? mam.filter(x => x !== g) : [...mam, g]
  // Odznaczony ostatni towar wraca do „sam wie”, bo „nic” ma własny przycisk
  const lista = nowe.length ? nowe : null
  zapisz(tryb.value === 'oprocz' ? {laduj: null, oprocz: lista} : {laduj: lista, oprocz: null})
}
</script>

<template>
  <div class="postoj">
    <p class="co">{{ tr('Co tu ładuje') }}</p>
    <div class="wybor" role="group" :aria-label="tr('Co ładuje na przystanku {nazwa}', {nazwa})">
      <button v-for="[id, napis] in TRYBY" :key="id" type="button" :aria-pressed="tryb === id" @click="ustawTryb(id)">{{ napis }}</button>
    </div>
    <p class="opis">{{ OPISY[tryb] }}</p>
    <div
      v-if="tryb === 'wybrane' || tryb === 'oprocz'"
      class="towary"
      :class="{bez: tryb === 'oprocz'}"
      role="group"
      :aria-label="tryb === 'oprocz' ? tr('Wszystko oprócz tych towarów') : tr('Tylko te towary')"
    >
      <button v-for="g in towary" :key="g" type="button" :aria-pressed="zaznaczone.includes(g)" @click="przelacz(g)">
        <Rzecz :towar="g" :wys="38" />
        <span>{{ nazwaTowaru(g) }}</span>
        <i v-if="zaznaczone.includes(g)" aria-hidden="true"><Ikona :znak="tryb === 'oprocz' ? 'zamknij' : 'gotowe'" /></i>
      </button>
    </div>
    <label class="przelacznik">
      <input type="checkbox" :checked="!postoj?.nieWyladowuj" @change="zapisz({nieWyladowuj: !postoj?.nieWyladowuj})" />
      {{ tr('Wyładowuje tutaj') }}
    </label>
    <label v-if="tryb !== 'nic'" class="przelacznik">
      <input type="checkbox" :checked="!!postoj?.pelny" @change="zapisz({pelny: !postoj?.pelny})" />
      <span>{{ tr('Czeka na pełne wagony') }} <small>{{ tr('najwyżej {ile}', {ile: zegarem(CZEKA_NA_PELNY_MS)}) }}</small></span>
    </label>
  </div>
</template>

<style scoped>
.postoj {
  display: grid;
  flex-basis: 100%;
  gap: 8px;
  margin: 0 0 10px 40px;
  padding: 11px 14px 9px;
  border-radius: 10px;
  corner-shape: bevel;
  background: var(--papier-c);
}

.co {
  font: 700 19px/1 var(--napis);
}

.wybor button {
  padding-inline: 4px;
  white-space: nowrap;
}

.opis {
  color: var(--szary);
  font-size: 15px;
  line-height: 1.25;
}

/* Kafelek ma nazwę pod obrazkiem, bo sama bryłka węgla i rudy to dla wielu to samo */
.towary {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(74px, 1fr));
  gap: 7px;
}

.towary button {
  position: relative;
  display: grid;
  justify-items: center;
  align-content: end;
  gap: 3px;
  min-width: 0;
  min-height: 68px;
  padding: 5px 3px 7px;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  font: 690 17px/0.95 var(--napis);
}

.towary span {
  max-width: 100%;
  overflow-wrap: anywhere;
}

.towary [aria-pressed='true'] {
  background: var(--zolty);
  box-shadow: 0 3px 0 var(--zolty-c);
}

.towary i {
  --ikona: 13px;
  position: absolute;
  top: -5px;
  right: -4px;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border: 2px solid #fff;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--zielen-c);
  color: #fff;
}

.bez [aria-pressed='true'] {
  background: #f3d8d1;
  box-shadow: 0 3px 0 #d9aca1;
  color: #7f2116;
}

.bez [aria-pressed='true'] span {
  text-decoration: line-through;
  text-decoration-thickness: 2px;
}

.bez i {
  background: var(--czerwien-c);
}

.przelacznik {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  font: 660 20px/1.05 var(--napis);
  cursor: var(--mysz-dlon);
}

.przelacznik input {
  flex: none;
  width: 26px;
  height: 26px;
  margin: 0;
  accent-color: var(--granat);
  cursor: var(--mysz-dlon);
}

small {
  color: var(--szary);
  font: 600 17px/1 var(--napis);
}
</style>
