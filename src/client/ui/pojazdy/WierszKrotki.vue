<script setup lang="ts">
import {computed} from 'vue'
import {statekType} from '../../../shared/catalog/statki.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {Dojazd} from '../../../shared/protocol.ts'
import type {Layer} from '../../../shared/rail.ts'
import {statekShape} from '../../render/statki/index.ts'
import {openPanel, ui} from '../../state.ts'
import Ikona from '../Ikona.vue'
import Linia from '../Linia.vue'
import Model from '../Model.vue'
import Obraz from '../Obraz.vue'
import {odleglosc, stanPojazdu, STATUS} from '../slowa.ts'

/**
 * Pojazd przy przystanku, w dwóch ciasnych liniach jak w „Moich pojazdach”. Bywa cudzy, więc zamiast zarobku i kursu ma
 * właściciela i odległość. `tutaj` to lista tych, które stoją: tam nie trzeba już mówić, gdzie są.
 */
const {w, layer, tutaj = false} = defineProps<{w: Dojazd; layer: Layer; tutaj?: boolean}>()

const woda = computed(() => layer === 'woda')
const stan = computed(() => {
  if (!tutaj && w.stoi) return tr('Stoi tutaj')
  if (!tutaj && w.jedzie) return woda.value ? tr('Płynie tutaj') : tr('Jedzie tutaj')
  if (w.status) return stanPojazdu(w.status, layer)
  return woda.value ? tr('Bez kapitana') : tr('Bez maszynisty')
})
/** Czyje, co robi i co to jest, od najważniejszego, bo koniec może się nie zmieścić. Kto nie zmienił nazwy, ma już w niej rodzaj. */
const opis = computed(() => {
  const {name} = w.statek === undefined ? vehicle(w.type) : statekType(w.type)
  return [w.owner !== ui.me?.id && w.ownerName, stan.value, w.name !== name && tr(name)].filter(Boolean).join(' · ')
})
const calosc = computed(() => [tr(w.name), w.kurs && !tutaj && tr('Staje tu w kursie'), opis.value].filter(Boolean).join('\n'))
const otworz = (): void => openPanel({kind: w.statek === undefined ? 'pociag' : 'statek', id: w.id})
</script>

<template>
  <button type="button" class="pojazd" :title="calosc" @click="otworz">
    <i :class="w.status && STATUS[w.status].ton" aria-hidden="true" />
    <Obraz
      v-if="w.statek !== undefined"
      :klucz="`statek|${w.type}|${w.statek}`"
      :ksztalt="() => statekShape(w.type, w.statek!)"
      :szer="88"
      :wys="42"
      widok="bok"
    />
    <Model v-else :pojazd="vehicle(w.type)" :malowanie="w.paint" :szer="88" :wys="42" widok="bok" przytnij />
    <span class="opis">
      <span class="linijka">
        <Linia v-if="w.linia" :numer="w.linia" />
        <b class="nazwa">{{ tr(w.name) }}</b>
        <b v-if="!tutaj && !w.stoi" class="daleko">{{ odleglosc(w.far) }}</b>
      </span>
      <span class="linijka">
        <small v-if="w.kurs && !tutaj" class="kurs"><Ikona znak="stacja" />{{ tr('Staje tu w kursie') }}</small>
        <small>{{ opis }}</small>
      </span>
    </span>
    <Ikona znak="dalej" class="dalej" />
  </button>
</template>

<style scoped>
.pojazd {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 48px;
  padding: 0 10px;
  border: 0;
  border-radius: 7px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  color: var(--druk);
  text-align: left;
}

.pojazd:hover {
  background: #fff9e6;
}

.pojazd:active {
  translate: 0 1px;
}

.pojazd:focus-visible {
  outline-offset: -4px;
}

i {
  flex: none;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--linia);
}

i.dobrze {
  background: var(--zielen);
}

i.zle {
  background: var(--czerwien);
}

.opis {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
}

.linijka {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  height: 20px;
}

.linijka .linia {
  min-width: 26px;
  padding: 2px 5px 1px;
  font-size: 16px;
}

.nazwa,
small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nazwa {
  font: 740 20px/1.05 var(--napis);
}

small {
  color: var(--szary);
  font: 600 17px/1.1 var(--napis);
}

.kurs {
  --ikona: 15px;
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 4px;
  color: var(--granat);
  font-weight: 700;
}

.daleko {
  margin-left: auto;
  padding-left: 4px;
  font: 760 19px/1 var(--napis);
  white-space: nowrap;
}

.dalej {
  --ikona: 14px;
  flex: none;
  color: var(--granat);
}
</style>
