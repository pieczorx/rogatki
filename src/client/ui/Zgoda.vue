<script setup lang="ts">
import {computed, ref} from 'vue'
import {addressOf} from '../../shared/i18n/adresy.ts'
import {lang} from '../../shared/i18n/tlumacz.ts'
import {pozwala} from '../../strona/reklamy.ts'
import {ZGODA} from '../../strona/zgoda.ts'
import {reklama} from '../reklamy.ts'
import {oReklamach, zapisz, zgoda} from '../zgoda.ts'

/**
 * To samo pytanie, które widać na stronach: „tak” i „nie” są tak samo duże, a domyślnej odpowiedzi nie ma.
 * `wybor` otwiera od razu przełączniki, bo w ustawieniach jest się po to, żeby coś zmienić.
 */
const props = defineProps<{wybor?: boolean}>()
const emit = defineEmits<{zapisane: []}>()

const t = ZGODA[lang()]
const rozwiniete = ref(props.wybor)
const statystyki = ref(zgoda.statystyki === true)
const reklamy = ref(pozwala(reklama.zgoda))
/** Jednym napisem, bo Vue zjada spację na końcu `<template v-if>` i zdania się zlepiały. W ustawieniach nie ma „Odrzuć”, do którego odsyła `mlodzi`. */
const tresc = computed(() => [t.tresc, oReklamach() === 'pytaj' ? t.oReklamach : '', props.wybor ? '' : t.mlodzi].filter(Boolean).join(' '))
const oObu = computed(() => oReklamach() === 'pytaj' || (rozwiniete.value && oReklamach() !== null))

function odpowiedz(tak: boolean): void {
  zapisz(tak, oObu.value ? tak : undefined, tak ? 'wszystko' : 'nic')
  statystyki.value = tak
  reklamy.value = oObu.value ? tak : reklamy.value
  emit('zapisane')
}
function wybrane(): void {
  zapisz(statystyki.value, oReklamach() === null ? undefined : reklamy.value, 'wybor')
  emit('zapisane')
}
</script>

<template>
  <section class="zgoda" role="group" :aria-label="t.tytul">
    <h3 v-if="!wybor">{{ t.tytul }}</h3>
    <p>
      {{ tresc }}
      <a :href="addressOf('cookies', lang())" target="_blank" rel="noopener">{{ t.wiecej }}</a>
    </p>
    <p v-if="zgoda.gpc" class="gpc">{{ t.gpc }}</p>
    <div v-if="rozwiniete" class="wybory">
      <label>
        <input type="checkbox" checked disabled />
        <span><b>{{ t.niezbedne[0] }}</b> <i>{{ t.zawsze }}</i><small>{{ t.niezbedne[1] }}</small></span>
      </label>
      <label>
        <input v-model="statystyki" type="checkbox" :disabled="zgoda.gpc" />
        <span><b>{{ t.statystyki[0] }}</b><small>{{ t.statystyki[1] }}</small></span>
      </label>
      <label v-if="oReklamach() !== null">
        <input v-model="reklamy" type="checkbox" :disabled="zgoda.gpc" />
        <span><b>{{ t.reklamy[0] }}</b><small>{{ t.reklamy[1] }}</small></span>
      </label>
    </div>
    <div v-if="!zgoda.gpc" class="odpowiedzi">
      <button v-if="rozwiniete" type="button" class="guzik pelny" @click="wybrane">{{ t.zapisz }}</button>
      <template v-if="!wybor">
        <button type="button" class="guzik" @click="odpowiedz(false)">{{ t.nie }}</button>
        <button type="button" class="guzik" @click="odpowiedz(true)">{{ t.tak }}</button>
      </template>
      <button v-if="!rozwiniete" type="button" class="wybieram" @click="rozwiniete = true">{{ t.wybieram }}</button>
    </div>
  </section>
</template>

<style scoped>
.zgoda {
  padding: 18px 20px 16px;
  border-radius: 16px;
  corner-shape: bevel;
  background: var(--biel);
  color: var(--druk);
  box-shadow:
    0 5px 0 var(--linia),
    var(--cien);
  font-size: 16px;
  line-height: 1.4;
}

h3 {
  font: 780 27px/1.02 var(--napis);
}

p {
  margin-top: 8px;
}

a {
  color: inherit;
  font-weight: 650;
}

.gpc {
  font-weight: 650;
}

.odpowiedzi {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 14px;
}

.odpowiedzi > :is(.pelny, .wybieram) {
  grid-column: 1 / -1;
}

.wybieram {
  min-height: 40px;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 650;
  text-decoration: underline;
  cursor: var(--mysz-dlon);
}

.wybory {
  display: grid;
  margin-top: 12px;
}

label {
  display: grid;
  grid-template-columns: 24px 1fr;
  gap: 12px;
  padding: 10px 0;
  border-top: 1px solid var(--linia);
  cursor: var(--mysz-dlon);
}

label:has(:disabled) {
  cursor: var(--mysz);
}

input {
  width: 24px;
  height: 24px;
  margin: 0;
  accent-color: var(--zielen-c);
}

i {
  font-size: 14px;
  font-style: normal;
  opacity: 0.75;
}

small {
  display: block;
  font-size: 15px;
  line-height: 1.35;
}
</style>
