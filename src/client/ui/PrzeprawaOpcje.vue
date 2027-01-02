<script setup lang="ts">
import {computed} from 'vue'
import {bridgeCost, bridgeType} from '../../shared/catalog/mosty.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {bridgePicture} from '../render/models/mosty/index.ts'
import {kladzenie, ui} from '../state.ts'
import Ikona from './Ikona.vue'
import Obraz from './Obraz.vue'
import {kwota} from './slowa.ts'
import {uklad} from './uklad.ts'

/** Most, który stanie razem z drogą. Inny wybiera się tu obrazkiem, bez odkładania drogi. */
const most = computed(() => {
  const p = ui.plan?.przeprawa
  if (!p) return null
  const type = bridgeType(p.typ)
  return {...p, type, cena: bridgeCost(type, p.n), ktory: p.typy.indexOf(p.typ)}
})
const inny = (o: 1 | -1): void => {
  const m = most.value
  if (m) kladzenie.most = m.typy[(m.ktory + o + m.typy.length) % m.typy.length]!
}
/** Dłuższy most na obrazku byłby cienką kreską */
const naObrazku = computed(() => Math.min(most.value?.n ?? 1, 9))
</script>

<template>
  <div v-if="most" class="przeprawa" role="group" :aria-label="tr('Most na tej drodze')">
    <button v-if="most.typy.length > 1" type="button" :aria-label="tr('Poprzedni most')" :title="tr('Poprzedni most')" @click="inny(-1)">
      <Ikona znak="wstecz" />
    </button>
    <Obraz
      :klucz="`przeprawa ${most.type.id} ${naObrazku}`"
      :ksztalt="() => bridgePicture(most!.type.id, Math.max(most!.type.min, naObrazku))"
      :szer="uklad.ciasno ? 104 : 148"
      :wys="uklad.ciasno ? 41 : 58"
    />
    <p aria-live="polite">
      <strong>{{ tr(most.type.name) }}</strong>
      <span class="liczba">{{ kwota(most.cena) }}</span>
    </p>
    <button v-if="most.typy.length > 1" type="button" :aria-label="tr('Następny most')" :title="tr('Następny most')" @click="inny(1)">
      <Ikona znak="dalej" />
    </button>
  </div>
</template>

<style scoped>
.przeprawa {
  --ikona: 18px;
  display: flex;
  align-items: center;
  gap: 8px;
  justify-self: start;
  margin-top: 3px;
  border-radius: 8px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.12);
  pointer-events: auto;
}

p {
  display: grid;
  flex: 1;
  gap: 3px;
  min-width: 120px;
}

strong {
  font: 740 19px/1 var(--napis);
}

.liczba {
  color: var(--zolty-j);
  font: 720 18px/1 var(--napis);
}

button {
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  min-height: 58px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.12);
  color: #fff;
}

button:hover {
  background: rgb(255 255 255 / 0.26);
}

.ciasno .przeprawa {
  flex: 1 0 100%;
  order: 1;
  gap: 4px;
  min-width: 0;
}

.ciasno p {
  min-width: 0;
}

.ciasno strong {
  font-size: 17px;
}
</style>
