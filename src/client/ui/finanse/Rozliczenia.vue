<script setup lang="ts">
import {computed} from 'vue'
import {razem} from '../../../shared/finanse.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {Finanse, Kategoria, ZKim} from '../../../shared/surowce.ts'
import {ikonaKategorii, nazwaKategorii} from '../finanse.ts'
import Ikona from '../Ikona.vue'
import {kwota} from '../slowa.ts'

/** Opłaty między graczami: z kim, za co i w którą stronę. Bez tego „minus tysiąc” na wykresie nie mówi, kto go wziął. */
const {zKim} = defineProps<{zKim: NonNullable<Finanse['zKim']>}>()

const ruch = (z: ZKim): number => razem(z.plus) + razem(z.minus)
const lista = computed(() =>
  Object.entries(zKim)
    .filter(([, z]) => ruch(z) >= 1)
    .sort(([, a], [, b]) => ruch(b) - ruch(a))
    .slice(0, 8)
    .map(([id, z]) => ({
      id,
      kto: z.kto || tr('ktoś'),
      saldo: razem(z.plus) - razem(z.minus),
      pozycje: (['minus', 'plus'] as const).flatMap(strona =>
        (Object.entries(z[strona]) as [Kategoria, number][])
          .filter(([, ile]) => ile >= 1)
          .map(([co, ile]) => ({klucz: strona + co, znak: ikonaKategorii(co), nazwa: nazwaKategorii(co, strona), ile, strona}))
      )
    }))
)
</script>

<template>
  <section v-if="lista.length" class="sekcja">
    <h3>{{ tr('Opłaty między graczami') }} <small>{{ tr('od wersji 0.14') }}</small></h3>
    <ul class="ludzie">
      <li v-for="o in lista" :key="o.id">
        <b>{{ o.kto }}</b>
        <b class="liczba" :class="o.saldo < 0 ? 'mniej' : 'wiecej'">{{ o.saldo < 0 ? '−' : '+' }}{{ kwota(Math.abs(o.saldo)) }}</b>
        <span v-for="p in o.pozycje" :key="p.klucz" class="za">
          <Ikona :znak="p.znak" /> {{ p.nazwa }} <span class="liczba">{{ p.strona === 'minus' ? '−' : '+' }}{{ kwota(p.ile) }}</span>
        </span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
small {
  color: var(--szary);
  font: 620 18px/1.05 var(--napis);
}

.ludzie {
  display: grid;
  gap: 12px;
}

li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 5px 12px;
  font: 700 21px/1 var(--napis);
}

li > b:first-child {
  overflow-wrap: anywhere;
}

.mniej {
  color: var(--czerwien-c);
}

.wiecej {
  color: var(--zielen-c);
}

.za {
  --ikona: 17px;
  display: flex;
  grid-column: 1 / -1;
  align-items: center;
  gap: 7px;
  color: var(--szary);
  font: 620 18px/1 var(--napis);
}

.za .liczba {
  margin-left: auto;
}
</style>
