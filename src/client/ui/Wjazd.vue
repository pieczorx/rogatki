<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {act, openPanel, phone, ui} from '../state.ts'
import {lista} from './dostawy.ts'
import Ikona from './Ikona.vue'
import StawkaTorow from './StawkaTorow.vue'
import Twarz from './Twarz.vue'
import {kolorZnajomego} from './znajomi.ts'

/** Kto może jeździć po moich torach. Obcy płacą za każde pole, więc domyślnie wjeżdża każdy. */
const ustaw = (on: boolean): void => void (ui.me?.closed !== on && act({t: 'tylko-moje', on}))

/** Kto dostał w telefonie zgodę na ruszanie moich rzeczy, ten jeździ i po zamkniętych torach */
const TWARZY = 5
const zaproszeni = computed(() => phone.state?.friends.filter(z => z.moze) ?? [])
const imiona = computed(() => lista(zaproszeni.value.slice(0, TWARZY).map(z => z.name)))
</script>

<template>
  <div>
    <h3>{{ tr('Kto jeździ po twoich torach?') }}</h3>
    <div class="wybor" role="group" :aria-label="tr('Kto jeździ po twoich torach?')">
      <button type="button" :aria-pressed="!ui.me?.closed" @click="ustaw(false)">{{ tr('Każdy, za opłatą') }}</button>
      <button type="button" :aria-pressed="ui.me?.closed" @click="ustaw(true)">{{ tr('Ja i zaproszeni') }}</button>
    </div>
    <button v-if="ui.me?.closed" type="button" class="goscie" @click="openPanel({kind: 'telefon'})">
      <span v-if="zaproszeni.length" class="twarze" aria-hidden="true">
        <Twarz v-for="z in zaproszeni.slice(0, TWARZY)" :key="z.id" :look="z.look" :kolor="kolorZnajomego(z.id)" :wys="40" />
      </span>
      <Ikona v-else znak="telefon" />
      <span class="reszta">
        <strong>{{ zaproszeni.length ? tr('Wjeżdżają też: {kto}', {kto: imiona}) : tr('Na razie jeździsz tu tylko ty') }}</strong>
        <small>{{ tr('Znajomych wpuszczasz w telefonie, przy rozmowie') }}</small>
      </span>
      <Ikona znak="dalej" />
    </button>
    <StawkaTorow v-if="ui.me && !ui.me.closed" />
  </div>
</template>

<style scoped>
.goscie {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 56px;
  margin-top: 8px;
  padding: 8px 10px;
  border: 0;
  border-radius: 11px;
  corner-shape: bevel;
  background: var(--papier-c);
  text-align: left;
  cursor: var(--mysz-dlon);
}

.twarze {
  display: flex;
}

/* Kilka osób zachodzi na siebie, żeby zostało miejsce na imiona */
.twarze > * + * {
  margin-left: -12px;
}

.reszta {
  display: grid;
  flex: 1;
  gap: 3px;
  min-width: 0;
}

strong {
  font: 720 19px/1.1 var(--napis);
}

small {
  color: var(--szary);
}
</style>
