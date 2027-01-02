<script setup lang="ts">
import {computed} from 'vue'
import {UKRYTE, UKRYTE_IDS} from '../../../shared/cele/ukryte.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {ui} from '../../state.ts'

/** Ukryte cele: dopóki ktoś nie trafi, widać tylko, ile ich jest */
const mam = computed(() => (ui.me?.cele.ukryte ?? []).flatMap(id => (UKRYTE[id] ? [{id, ...UKRYTE[id]}] : [])).toReversed())
const reszta = computed(() => UKRYTE_IDS.length - mam.value.length)
</script>

<template>
  <section class="sekcja">
    <h3>{{ tr('Ukryte cele') }} <span class="cicho liczba">{{ tr('{n} z {z}', {n: mam.length, z: UKRYTE_IDS.length}) }}</span></h3>
    <ul v-if="mam.length" class="znane">
      <li v-for="u in mam" :key="u.id"><b>{{ tr(u.nazwa) }}</b> {{ tr(u.zart) }}</li>
    </ul>
    <div v-if="reszta" class="koperty" aria-hidden="true"><i v-for="n in reszta" :key="n">?</i></div>
    <p class="cicho">
      {{
        reszta
          ? tr('Nikt nie powie, za co są. Zwykle za coś, czego nikt rozsądny by nie zrobił.')
          : tr('Wszystkie odkryte. Nikt nie pyta, jak.')
      }}
    </p>
  </section>
</template>

<style scoped>
.znane {
  display: grid;
  gap: 8px;
  margin-bottom: 12px;
}

.znane li {
  padding: 9px 13px 10px;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  font-size: 15px;
  line-height: 1.3;
}

.znane b {
  display: block;
  margin-bottom: 2px;
  font: 780 22px/1 var(--napis);
}

/* Zaklejone koperty: znak zapytania zamiast adresu */
.koperty {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(34px, 1fr));
  gap: 6px;
  margin-bottom: 9px;
}

i {
  display: grid;
  place-items: center;
  height: 34px;
  border-radius: 7px;
  corner-shape: bevel;
  background:
    linear-gradient(28deg, #0000 50%, rgb(255 255 255 / 0.4) 0) 0 0 / 50% 50% no-repeat,
    linear-gradient(-28deg, #0000 50%, rgb(255 255 255 / 0.4) 0) 100% 0 / 50% 50% no-repeat,
    var(--karton);
  box-shadow: 0 2px 0 var(--karton-c);
  color: #7d5a2c;
  font: 840 20px/1 var(--napis);
}
</style>
