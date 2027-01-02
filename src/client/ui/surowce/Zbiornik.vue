<script setup lang="ts">
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import {DLA_GRACZY} from '../../../shared/paliwo.ts'
import type {BuildingDetails} from '../../../shared/protocol.ts'
import {openPanel} from '../../state.ts'
import Ikona from '../Ikona.vue'
import Rzecz from '../Rzecz.vue'
import {liczba} from '../slowa.ts'
import Miarka from './Miarka.vue'

/** Wspólny zbiornik stacji: ile w nim jest i skąd wziąć więcej. Dowóz ustawia się niżej, w części „Transport”. */
defineProps<{d: BuildingDetails & {stacja: NonNullable<BuildingDetails['stacja']>}; moj: boolean}>()
</script>

<template>
  <section class="sekcja">
    <h3>
      {{ tr('Zbiornik') }}
      <small v-if="d.stacja.stanowisk > 1">{{ tr('wspólny dla {n} {n|stanowiska|stanowisk|stanowisk}', {n: d.stacja.stanowisk}) }}</small>
    </h3>
    <p class="stan">
      <Rzecz towar="paliwo" :wys="40" />
      <Miarka :ile="d.stacja.jest" :miejsce="d.stacja.miejsce" wozi />
      <span class="liczba">{{ liczba(d.stacja.jest) }}<small>/{{ liczba(d.stacja.miejsce) }}</small></span>
    </p>
    <template v-if="moj">
      <p v-if="d.klopot?.powod" class="uwaga"><Ikona znak="krzyk" /> {{ say(d.klopot.powod) }}</p>
      <p class="cicho">
        {{
          tr('Paliwo robi rafineria z ropy, a hurtownia go nie wozi. Mieszkańcy kupują sami, ale {n} sztuk zawsze zostawiają graczom.', {
            n: DLA_GRACZY
          })
        }}
      </p>
      <div class="rzad">
        <button type="button" class="guzik" @click="openPanel({kind: 'budynki', grupa: 'morze'})">
          <Ikona znak="zloze" /> {{ tr('Skąd wziąć paliwo') }}
        </button>
      </div>
    </template>
    <p v-else-if="d.stacja.jest < 1" class="cicho">
      {{ d.owner === null ? tr('Gmina dolewa z dna do ćwiartki baku.') : tr('Nie ma czym zatankować, dopóki ktoś nie dowiezie paliwa.') }}
    </p>
  </section>
</template>

<style scoped>
.stan {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto;
  align-items: center;
  gap: 11px;
  font: 740 24px/1 var(--napis);
}

.stan small {
  color: var(--szary);
  font-size: 18px;
}

.uwaga,
.cicho {
  margin-top: 8px;
}

.rzad {
  --ikona: 20px;
  margin-top: 12px;
}
</style>
