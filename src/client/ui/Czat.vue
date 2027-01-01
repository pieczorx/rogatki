<script setup lang="ts">
import {computed, nextTick, ref, watch} from 'vue'
import {CHAT_LENGTH} from '../../shared/characters.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {actions, ui} from '../state.ts'
import Flaga from './Flaga.vue'
import Ikona from './Ikona.vue'
import Tekst from './Tekst.vue'
import Znaczek from './Znaczek.vue'

/** Rozmowa: zamknięta pokazuje przez chwilę nowe linie, otwarta całość i pole do pisania */
const WIDAC_MS = 12_000

const tekst = ref('')
const pole = ref<HTMLInputElement>()
const lista = ref<HTMLElement>()
const swieze = ref(new Set<number>())

watch(
  () => ui.chat.at(-1)?.id,
  id => {
    if (id === undefined) return
    swieze.value.add(id)
    setTimeout(() => swieze.value.delete(id), WIDAC_MS)
    void naDol()
  }
)
watch(
  () => ui.chatOpen,
  async jest => {
    if (!jest) return
    await naDol()
    pole.value?.focus()
  }
)

async function naDol(): Promise<void> {
  await nextTick()
  if (lista.value) lista.value.scrollTop = lista.value.scrollHeight
}

const linie = computed(() => (ui.chatOpen ? ui.chat : ui.chat.filter(l => swieze.value.has(l.id)).slice(-4)))

function wyslij(): void {
  const t = tekst.value.trim()
  if (t) actions.chat(t)
  tekst.value = ''
  // Puste pole i Enter zamyka: tym samym klawiszem się wchodzi i wychodzi
  if (!t) ui.chatOpen = false
}
</script>

<template>
  <section class="czat" :class="{otwarty: ui.chatOpen}" :aria-label="tr('Czat')" :data-nawigacja="ui.chatOpen || undefined">
    <ul v-if="linie.length" ref="lista" :class="{przewijane: ui.chatOpen}" aria-live="polite">
      <li v-for="l in linie" :key="l.id">
        <b><Flaga :kraj="l.country" /> {{ l.name }}<Znaczek :bilet="l.bilet" /></b> <Tekst :t="l.text" />
      </li>
    </ul>
    <p v-else-if="ui.chatOpen" class="pusto">{{ tr('Nikt jeszcze nic nie mówi.') }}</p>
    <form v-if="ui.chatOpen" @submit.prevent="wyslij">
      <input
        ref="pole"
        data-start
        v-model="tekst"
        class="pole"
        :maxlength="CHAT_LENGTH"
        :placeholder="tr('Napisz do wszystkich')"
        :aria-label="tr('Wiadomość')"
        autocomplete="off"
        enterkeyhint="send"
        @keydown.stop
        @keydown.esc="ui.chatOpen = false"
      />
      <button type="submit" class="guzik pelny" :aria-label="tr('Wyślij')"><Ikona znak="wyslij" /></button>
      <button type="button" class="guzik" :aria-label="tr('Zamknij czat')" @click="ui.chatOpen = false"><Ikona znak="zamknij" /></button>
    </form>
  </section>
</template>

<style scoped>
.czat {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 320px;
}

ul {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

li {
  max-width: 100%;
  padding: 5px 11px;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--szklo);
  color: #fff;
  font-size: 15px;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

li b {
  color: var(--zolty-j);
  font: 760 18px/1 var(--napis);
}

.otwarty {
  padding: 11px;
  border-radius: 13px;
  corner-shape: bevel;
  background: var(--biel);
  box-shadow:
    0 5px 0 var(--linia),
    var(--cien);
  pointer-events: auto;
}

.otwarty ul {
  max-height: 240px;
}

.otwarty li {
  padding: 3px 0;
  background: none;
  color: inherit;
}

.otwarty li b {
  color: var(--granat-j);
}

.pusto {
  color: var(--szary);
}

form {
  display: flex;
  gap: 6px;
}

.pole {
  flex: 1;
  min-width: 0;
  font: 500 16px/1.2 var(--tekst);
}

.guzik {
  --ikona: 18px;
  padding: 6px 13px;
}

.ciasno .czat {
  width: 100%;
}
</style>
