<script setup lang="ts">
import {nextTick, ref} from 'vue'
import type {Znaleziona} from '../../../shared/konto.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {przejmij, sprawdzKod} from '../../konto.ts'
import {maPostac} from '../../profile.ts'

/** Powrót do postaci kodem; stoi w Ustawieniach i w oknie na ekranie startowym */
const emit = defineEmits<{gotowe: []}>()

const kod = ref('')
const blad = ref('')
const czeka = ref(false)
/** Znaleziona postać czeka na zgodę, bo ta, która jest tu teraz, zniknie z przeglądarki */
const nowa = ref<Znaleziona | null>(null)

function odNowa(): void {
  nowa.value = null
  blad.value = ''
}

async function wczytaj(): Promise<void> {
  if (czeka.value) return
  if (!nowa.value) {
    odNowa()
    czeka.value = true
    const wynik = await sprawdzKod(kod.value)
    czeka.value = false
    if (typeof wynik === 'string') {
      blad.value = wynik
      return
    }
    nowa.value = wynik
    if (maPostac()) return
  }
  przejmij(kod.value, nowa.value)
  // Najpierw zapis w przeglądarce, bo Ustawienia zaraz odświeżą stronę
  await nextTick()
  emit('gotowe')
}
</script>

<template>
  <div>
    <form class="przejmij" :aria-busy="czeka" @submit.prevent="wczytaj">
      <input
        v-model="kod"
        class="pole"
        type="password"
        :placeholder="tr('Kod postaci')"
        :aria-label="tr('Kod postaci')"
        autocomplete="off"
        enterkeyhint="go"
        :readonly="czeka"
        @input="odNowa"
      />
      <button type="submit" class="guzik" :class="{'grozny pelny': nowa}" :disabled="!kod.trim() || czeka">
        {{ nowa ? tr('Zamień') : tr('Wczytaj') }}
      </button>
    </form>
    <p v-if="blad" class="uwaga" role="alert">{{ blad }}</p>
    <p v-else-if="nowa" class="uwaga" role="status">
      {{
        tr('To {imie}, poziom {n}. Postać, która jest tu teraz, zniknie z tej przeglądarki. Jeśli ma zostać, najpierw skopiuj jej kod.', {
          imie: nowa.name,
          n: nowa.level
        })
      }}
    </p>
  </div>
</template>

<style scoped>
.przejmij {
  display: flex;
  gap: 8px;
}

.pole {
  flex: 1;
  min-width: 0;
}

.uwaga {
  margin-top: 8px;
}
</style>
