<script setup lang="ts">
import {useHere} from './strona.ts'
import {WIKI} from './tresc/wiki.ts'

/**
 * Pole wyszukiwarki, najwyżej jedno na stronie. Bez skryptów to zwykły formularz, który otwiera wiki,
 * a podpowiedzi dokłada `klient/szukaj.ts`: strona z tym polem musi go wczytać w swoim skrypcie.
 */
defineProps<{duze?: boolean}>()
const {lang, href} = useHere()
const s = WIKI[lang].search
</script>

<template>
  <form
    class="szukaj"
    :class="{duze}"
    role="search"
    :action="href('wiki')"
    :data-szukaj="`/szukaj/${lang}.json`"
    :data-napisy="JSON.stringify(s)"
  >
    <label class="ukryte" for="szukaj-pole">{{ s.label }}</label>
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path d="M7 3h6l4 4v6l-4 4H7l-4-4V7z M15 15l6 6" fill="none" stroke="currentColor" stroke-width="3" />
    </svg>
    <input
      id="szukaj-pole"
      type="search"
      name="q"
      :placeholder="s.hint"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      enterkeyhint="search"
      required
    />
    <kbd aria-hidden="true">/</kbd>
    <button type="submit" class="guzik cichy">{{ s.submit }}</button>
    <div id="szukaj-lista" class="lista" role="listbox" :aria-label="s.list" hidden></div>
    <p class="ukryte" role="status"></p>
  </form>
</template>
