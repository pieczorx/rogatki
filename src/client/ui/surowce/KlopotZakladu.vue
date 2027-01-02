<script setup lang="ts">
import {computed, ref} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {StanZakladu} from '../../../shared/surowce.ts'
import {actions} from '../../state.ts'
import Ikona from '../Ikona.vue'
import Skad from '../Skad.vue'
import {klopotSlownie} from '../surowce.ts'

/** Czemu zakład stoi i co z tym zrobić: jedno zdanie, jedna rada i przycisk do miejsca kłopotu */
const props = defineProps<{z: StanZakladu}>()
const k = computed(() => klopotSlownie(props.z))
const czego = computed(() => (props.z.klopot?.rodzaj === 'brak-surowca' ? props.z.klopot.goods : undefined))
const skad = ref(false)
</script>

<template>
  <div v-if="k" class="klopot sciete" role="status">
    <p class="tekst"><Ikona znak="krzyk" /> {{ k.tekst }}</p>
    <p class="rada">{{ k.rada }}</p>
    <div class="rzad">
      <button v-if="k.guzik" type="button" class="guzik pelny" @click="k.guzik.run()">
        <Ikona :znak="k.guzik.ikona" /> {{ k.guzik.napis }}
      </button>
      <button type="button" class="guzik" @click="actions.lookAt((z.klopot?.gdzie ?? z).x + 0.5, (z.klopot?.gdzie ?? z).y + 0.5)">
        <Ikona znak="oko" /> {{ tr('Pokaż miejsce') }}
      </button>
      <button v-if="czego" type="button" class="guzik" :aria-expanded="skad" @click="skad = !skad">
        <Ikona znak="zloze" /> {{ skad ? tr('Zwiń', undefined, 'skąd') : tr('Skąd to?') }}
      </button>
    </div>
    <Skad v-if="czego && skad" :towar="czego" />
  </div>
</template>

<style scoped>
.klopot {
  --faza: 10px;
  --ikona: 20px;
  display: grid;
  gap: 7px;
  padding: 11px 14px 13px;
  background: #fdeccb;
}

.tekst {
  --ikona: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  font: 760 23px/1.05 var(--napis);
}

.tekst .ikona {
  color: var(--czerwien);
}

.rada {
  line-height: 1.3;
}
</style>
