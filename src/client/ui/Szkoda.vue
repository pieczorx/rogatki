<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {trwa} from '../../shared/ladowanie.ts'
import {type RodzajSzkody, type Szkoda, zywiolOf} from '../../shared/zywioly.ts'
import {act, serverNow} from '../state.ts'
import Bilet from './Bilet.vue'
import Ikona from './Ikona.vue'

/** Uszkodzona rzecz w jej własnym panelu: co się stało, naprawa jednym przyciskiem i co postawić na przyszłość */
const props = defineProps<{szkoda: Szkoda; co: RodzajSzkody; id: number; moja: boolean}>()
const emit = defineEmits<{zmiana: []}>()

const teraz = ref(serverNow())
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (teraz.value = serverNow()), 1000)))
onBeforeUnmount(() => clearInterval(zegar))

const opis = computed(() => {
  const {przez} = props.szkoda
  if (przez === 'teslunia')
    return {
      nazwa: tr('Okopcona'),
      ikona: 'plomien',
      slad: tr('Spotkała pociąg. Paliła się dwa razy, bo za pierwszym nikt nie patrzył.'),
      rada: tr('Straż, hydrant albo wóz strażacki obok przejazdu gasi taki pożar kilka razy szybciej.')
    }
  const z = zywiolOf(przez)
  return {nazwa: tr(z.nazwa), ikona: z.ikona, slad: tr(z.slad), rada: tr(z.rada)}
})
const samo = computed(() => trwa(props.szkoda.do - teraz.value))
async function napraw(): Promise<void> {
  if (await act({t: 'napraw-szkode', co: props.co, id: props.id})) emit('zmiana')
}
</script>

<template>
  <section class="sekcja szkoda">
    <h3>
      <span><Ikona :znak="opis.ikona" /> {{ opis.nazwa }}</span>
    </h3>
    <p>{{ opis.slad }} {{ co === 'budynek' ? tr('Nie zarabia, dopóki ktoś go nie naprawi.') : tr('Jeździ, ale powoli.') }}</p>
    <template v-if="moja">
      <Bilet :opis="tr('Napraw')" :cena="szkoda.koszt" @kup="napraw" />
      <p class="cicho">{{ tr('Za {czas} gmina naprawi to sama i za darmo.', {czas: samo}) }}</p>
      <p class="rada"><Ikona znak="uwaga" /> {{ opis.rada }}</p>
    </template>
  </section>
</template>

<style scoped>
.szkoda {
  display: grid;
  gap: 9px;
}

h3 {
  margin-bottom: 0;
}

h3 span {
  --ikona: 24px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--czerwien-c);
}

.rada {
  --ikona: 19px;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 9px;
  padding: 10px 12px;
  border-radius: 9px;
  corner-shape: bevel;
  background: var(--karton);
  font-size: 15px;
}
</style>
