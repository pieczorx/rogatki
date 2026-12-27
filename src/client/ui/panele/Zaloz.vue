<script setup lang="ts">
import {ref} from 'vue'
import {FOUND_COST, TOOL_LEVEL} from '../../../shared/balance.ts'
import {villageName} from '../../../shared/names.ts'
import {act, openPanel} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'

const props = defineProps<{x: number; y: number}>()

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
  <Arkusz rodzaj="miasto" tytul="Nowe miasto" podtytul="Rynek stanie tam, gdzie wskazuje znacznik">
    <form class="sekcja" @submit.prevent="nazwa.trim() && zaloz()">
      <label for="nazwa-miasta">Jak się nazywa?</label>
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
        <button type="button" class="guzik" aria-label="Wylosuj nazwę" @click="nazwa = villageName(Math.random)">
          <Ikona znak="kostka" />
        </button>
      </div>
      <p>Na start dostaje rynek, kawałek drogi i pierwsze domy. Przez godzinę nikt go nie odkupi.</p>
      <Bilet
        opis="Załóż miasto"
        :cena="FOUND_COST"
        :poziom="TOOL_LEVEL.miasto"
        :powod="nazwa.trim() ? undefined : 'wpisz nazwę'"
        :czeka="czeka"
        @kup="zaloz"
      />
    </form>
  </Arkusz>
</template>

<style scoped>
.sekcja {
  display: grid;
  gap: 12px;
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
