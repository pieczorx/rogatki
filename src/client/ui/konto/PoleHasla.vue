<script setup lang="ts">
import {ref} from 'vue'
import {HASLO} from '../../../shared/konto.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import Ikona from '../Ikona.vue'

/**
 * Hasło z okiem do podejrzenia, więc nie trzeba go wpisywać dwa razy. Bez `maxlength`: pole obcięłoby po cichu wklejone
 * hasło, a serwer powie wprost, że jest za długie.
 */
const haslo = defineModel<string>({required: true})
const props = defineProps<{
  /** Nowe hasło, więc przeglądarka ma je zaproponować, a nie podpowiedzieć stare */
  nowe?: boolean
  /** Napis nad polem, powtórzony dla czytnika ekranu */
  opis?: string
}>()

const widac = ref(false)
const pole = ref<HTMLInputElement>()
const napis = (): string => (props.nowe ? tr('Hasło, min. {n} znaków', {n: HASLO.min}) : tr('Hasło'))
defineExpose({focus: () => pole.value?.focus()})
</script>

<template>
  <div class="haslo">
    <input
      ref="pole"
      v-model="haslo"
      class="pole"
      :type="widac ? 'text' : 'password'"
      :name="nowe ? 'new-password' : 'password'"
      :autocomplete="nowe ? 'new-password' : 'current-password'"
      autocapitalize="none"
      autocorrect="off"
      spellcheck="false"
      enterkeyhint="go"
      required
      :placeholder="opis && !nowe ? undefined : napis()"
      :aria-label="opis ?? napis()"
    />
    <button type="button" :aria-pressed="widac" :aria-label="tr('Pokaż hasło')" :title="tr('Pokaż hasło')" @click="widac = !widac">
      <Ikona znak="oko" />
    </button>
  </div>
</template>

<style scoped>
.haslo {
  position: relative;
}

.pole {
  padding-right: 52px;
}

/* Edge dokłada własne oko obok naszego */
.pole::-ms-reveal {
  display: none;
}

button {
  --ikona: 22px;
  position: absolute;
  inset: 0 0 0 auto;
  display: grid;
  place-items: center;
  width: 48px;
  border: 0;
  background: none;
  color: var(--szary);
}

button:hover,
button[aria-pressed='true'] {
  color: var(--granat);
}

/* Przekreślone oko: hasło widać i da się je schować */
button[aria-pressed='true']::after {
  position: absolute;
  width: 26px;
  height: 3px;
  border-radius: 2px;
  background: currentcolor;
  box-shadow: 0 2px 0 #fff;
  rotate: -40deg;
  content: '';
}

button:focus-visible {
  outline-offset: -6px;
}
</style>
