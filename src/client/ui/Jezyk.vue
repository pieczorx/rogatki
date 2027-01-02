<script setup lang="ts">
import {onBeforeUnmount, onMounted, useTemplateRef} from 'vue'
import {type LangId, language, LANGUAGES} from '../../shared/i18n/jezyki.ts'
import {lang, tr} from '../../shared/i18n/tlumacz.ts'
import {gameIn, rememberLang} from '../jezyk.ts'
import Flaga from './Flaga.vue'
import Ikona from './Ikona.vue'

/** Lista języków jak na stronie. Każdy ma swój adres, więc to zwykłe odnośniki, a `wybor` pozwala jeszcze coś zapisać. */
const emit = defineEmits<{wybor: []}>()
const lista = useTemplateRef('lista')
const teraz = language(lang())

function wybierz(id: LangId, e: MouseEvent): void {
  rememberLang(id)
  emit('wybor')
  if (id !== teraz.id) return
  e.preventDefault()
  zwin()
}

const zwin = (): void => void lista.value?.removeAttribute('open')
const obok = (e: PointerEvent): void => {
  if (!lista.value?.contains(e.target as Node)) zwin()
}
onMounted(() => document.addEventListener('pointerdown', obok, true))
onBeforeUnmount(() => document.removeEventListener('pointerdown', obok, true))
</script>

<template>
  <details ref="lista" class="jezyk" @keydown.esc="zwin">
    <summary class="szklo" :aria-label="tr('Język: {nazwa}', {nazwa: teraz.name})">
      <Flaga :kraj="teraz.flag" :wys="17" opis="" /> <span>{{ teraz.name }}</span> <Ikona znak="dalej" />
    </summary>
    <ul>
      <li v-for="l in LANGUAGES" :key="l.id">
        <a
          :href="gameIn(l.id)"
          :hreflang="l.id"
          :lang="l.id"
          :aria-current="l.id === teraz.id ? 'true' : undefined"
          @click="wybierz(l.id, $event)"
        >
          <Flaga :kraj="l.flag" :wys="20" opis="" /> {{ l.name }}
        </a>
      </li>
    </ul>
  </details>
</template>

<style scoped>
.jezyk {
  position: relative;
}

summary {
  --faza: 9px;
  --ikona: 15px;
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 44px;
  padding: 0 12px;
  cursor: var(--mysz-dlon);
  font: 700 19px/1 var(--napis);
  list-style: none;
  user-select: none;
}

summary::-webkit-details-marker {
  display: none;
}

summary .ikona {
  rotate: 90deg;
  transition: rotate 0.3s var(--sprezyna);
}

[open] summary .ikona {
  rotate: -90deg;
}

ul {
  position: absolute;
  z-index: 3;
  top: calc(100% + 6px);
  right: 0;
  min-width: 100%;
  padding: 5px;
  border-radius: 11px;
  corner-shape: bevel;
  background: var(--biel);
  box-shadow:
    0 4px 0 var(--linia),
    var(--cien);
}

a {
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 44px;
  padding: 0 16px 0 12px;
  border-radius: 8px;
  corner-shape: bevel;
  color: var(--druk);
  font: 700 20px/1 var(--napis);
  text-decoration: none;
  white-space: nowrap;
}

a:hover {
  background: var(--papier-c);
}

a[aria-current] {
  background: var(--zolty);
}
</style>
