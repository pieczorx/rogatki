<script setup lang="ts">
import {computed, nextTick, ref, watch} from 'vue'
import {actions, ui} from '../state.ts'
import Ikona from './Ikona.vue'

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
  <section class="czat" :class="{otwarty: ui.chatOpen}" aria-label="Czat" :data-nawigacja="ui.chatOpen || undefined">
    <ul v-if="linie.length" ref="lista" :class="{przewijane: ui.chatOpen}" aria-live="polite">
      <li v-for="l in linie" :key="l.id"><b>{{ l.name }}</b> {{ l.text }}</li>
    </ul>
    <p v-else-if="ui.chatOpen" class="pusto">Nikt jeszcze nic nie mówi.</p>
    <form v-if="ui.chatOpen" @submit.prevent="wyslij">
      <input
        ref="pole"
        data-start
        v-model="tekst"
        class="pole"
        maxlength="160"
        placeholder="Napisz do wszystkich"
        aria-label="Wiadomość"
        autocomplete="off"
        enterkeyhint="send"
        @keydown.stop
        @keydown.esc="ui.chatOpen = false"
      />
      <button type="submit" class="guzik pelny" aria-label="Wyślij"><Ikona znak="wyslij" /></button>
      <button type="button" class="guzik" aria-label="Zamknij czat" @click="ui.chatOpen = false"><Ikona znak="zamknij" /></button>
    </form>
  </section>
</template>

<style scoped>
.czat {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 340px;
}

ul {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
}

li {
  max-width: 100%;
  padding: 4px 10px;
  background: rgb(247 245 238 / 0.94);
  font-size: 15px;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

li b {
  color: var(--granat);
  font: 750 18px/1 var(--napis);
}

.otwarty {
  padding: 10px;
  background: var(--biel);
  box-shadow: var(--cien);
  pointer-events: auto;
}

.otwarty ul {
  max-height: 240px;
}

.otwarty li {
  padding: 3px 0;
  background: none;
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
  padding: 6px 12px;
}

.ciasno .czat {
  width: 100%;
}
</style>
