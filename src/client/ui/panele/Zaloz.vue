<script setup lang="ts">
import {ref} from 'vue'
import {FOUND_COST, TOOL_LEVEL} from '../../../shared/balance.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {villageName} from '../../../shared/names.ts'
import {plotAt, quotePlots} from '../../../shared/ziemia.ts'
import {act, openPanel, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'
import Scena from '../Scena.vue'
import {panorama} from '../sceny.ts'
import {kwota} from '../slowa.ts'

const props = defineProps<{x: number; y: number}>()

const rynek = Array.from({length: 25}, (_, i) => plotAt(props.x - 2 + (i % 5), props.y - 2 + Math.floor(i / 5)))
const ziemia = quotePlots(world, ui.me?.id ?? 0, [...new Set(rynek)]).cost
const nazwa = ref(villageName(Math.random))
const czeka = ref(false)

async function zaloz(): Promise<void> {
  if (czeka.value) return
  czeka.value = true
  const wynik = await act({t: 'zaloz-miasto', x: props.x, y: props.y, name: nazwa.value})
  czeka.value = false
  if (wynik?.id !== undefined) openPanel({kind: 'miasto', id: wynik.id})
}
</script>

<template>
  <Arkusz rodzaj="miasto" :tytul="tr('Nowe miasto')" :podtytul="tr('Rynek stanie tam, gdzie wskazuje znacznik')">
    <template #gora>
      <Scena klucz="nowe-miasto" :ksztalt="kadr => panorama(45, 11, kadr)" :wys="190">
        <p class="nazwa">{{ nazwa.trim() || '?' }}</p>
      </Scena>
    </template>
    <form class="sekcja" @submit.prevent="nazwa.trim() && zaloz()">
      <label for="nazwa-miasta">{{ tr('Jak się nazywa?') }}</label>
      <div class="para">
        <input
          id="nazwa-miasta"
          v-model="nazwa"
          class="pole"
          maxlength="24"
          autocomplete="off"
          spellcheck="false"
          enterkeyhint="done"
          data-start
        />
        <button type="button" class="guzik" :aria-label="tr('Wylosuj nazwę')" @click="nazwa = villageName(Math.random)">
          <Ikona znak="kostka" />
        </button>
      </div>
      <p>{{ tr('W cenie rynek, tablica i kawałek drogi. Domów nie ma, bo te postawisz już po swojemu.') }}</p>
      <Bilet
        :opis="tr('Załóż miasto')"
        :cena="FOUND_COST + ziemia"
        :poziom="TOOL_LEVEL.miasto"
        :powod="nazwa.trim() ? undefined : tr('wpisz nazwę')"
        :czeka="czeka"
        @kup="zaloz"
      />
      <p v-if="ziemia" class="cicho">{{ tr('W tym ziemia pod rynek za {cena}.', {cena: kwota(ziemia)}) }}</p>
    </form>
  </Arkusz>
</template>

<style scoped>
.sekcja {
  display: grid;
  gap: 12px;
}

/* Tablica przy wjeździe zmienia się razem z wpisywaną nazwą */
.nazwa {
  max-width: 100%;
  margin: 0 auto;
  overflow: hidden;
  padding: 8px 18px 6px;
  border-radius: 10px;
  corner-shape: bevel;
  background: #2b8056;
  color: #fff;
  box-shadow:
    inset 0 0 0 3px #2b8056,
    inset 0 0 0 4.5px #fff,
    0 4px 0 #134a30;
  font: 800 30px/1 var(--napis);
  text-overflow: ellipsis;
  white-space: nowrap;
}

label {
  font: 740 23px/1 var(--napis);
}

.para {
  display: flex;
  gap: 8px;
}

.pole {
  flex: 1;
  min-width: 0;
  font-size: 27px;
}
</style>
