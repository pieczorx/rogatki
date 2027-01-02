<script setup lang="ts">
import {ref, useId, watch} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {liczba} from '../slowa.ts'

/** Ile sztuk każdego towaru ma zostać w środku. Puste pole znaczy, że wolno zabrać wszystko. */
const props = defineProps<{ile: number | null; napis: string}>()
const emit = defineEmits<{zmien: [ile: number | null]}>()

const SZYBKIE = [50, 100, 200] as const
/** Więcej serwer i tak nie przyjmie */
const MAX = 20_000

const id = useId()
const wpisane = ref<number | ''>(props.ile || '')
watch(
  () => props.ile,
  n => (wpisane.value = n || '')
)
function ustaw(n: number | ''): void {
  const ile = Math.min(MAX, Math.max(0, Math.round(Number(n) || 0)))
  wpisane.value = ile || ''
  if ((ile || null) !== props.ile) emit('zmien', ile || null)
}
</script>

<template>
  <div class="zostaw">
    <label :for="id">{{ napis }}</label>
    <span class="rzadek">
      <input
        :id="id"
        v-model="wpisane"
        class="pole liczba"
        type="number"
        inputmode="numeric"
        min="0"
        :max="MAX"
        step="10"
        placeholder="0"
        @change="ustaw(wpisane)"
      />
      <button v-for="n in SZYBKIE" :key="n" type="button" class="guzik liczba" :aria-pressed="ile === n" @click="ustaw(ile === n ? '' : n)">
        {{ liczba(n) }}
      </button>
    </span>
    <small>{{ ile ? tr('Zabierają dopiero to, czego jest więcej.') : tr('Puste: wolno zabrać wszystko.') }}</small>
  </div>
</template>

<style scoped>
.zostaw {
  display: grid;
  gap: 6px;
}

label {
  font: 720 21px/1 var(--napis);
}

.rzadek {
  display: flex;
  gap: 7px;
}

.pole {
  flex: 1 1 90px;
  min-width: 0;
  width: 90px;
}

.guzik {
  flex: none;
  min-width: 54px;
  padding-inline: 10px;
}

[aria-pressed='true'] {
  --lico: #dff1e5;
  --bok: var(--zielen);
}

small {
  color: var(--szary);
  font: 500 15px/1.25 var(--tekst);
}
</style>
