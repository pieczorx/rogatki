<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {CarInfo} from '../../../shared/protocol.ts'
import {przegrodyOf} from '../../../shared/wagony.ts'
import Rzecz from '../Rzecz.vue'
import {nazwaTowaru} from '../surowce.ts'

/** Przegrody wagonu mieszanego jedna przy drugiej: co w której jedzie i jak jest pełna. `duze` dopisuje nazwy i liczby. */
const props = defineProps<{wagon: CarInfo; duze?: boolean}>()

const lista = computed(() =>
  przegrodyOf(props.wagon).map(({load, room}, i) => ({
    i,
    towar: load?.goods,
    ile: load?.amount ?? 0,
    room,
    pelno: load && room ? Math.max(0.08, Math.min(1, load.amount / room)) : 0,
    slowem: load ? `${nazwaTowaru(load.goods)} ${load.amount}/${room}` : tr('wolna', undefined, 'przegroda')
  }))
)
const opis = computed(() => tr('Przegrody: {lista}', {lista: lista.value.map(p => p.slowem).join(', ')}))
</script>

<template>
  <span class="przegrody" :class="{duze}" role="img" :aria-label="opis" :title="duze ? undefined : opis">
    <span v-for="p in lista" :key="p.i" class="przegroda" :class="{wolna: !p.towar}" :style="{'--pelno': p.pelno}">
      <Rzecz v-if="p.towar" :towar="p.towar" :wys="duze ? 34 : 20" />
      <span v-if="duze" class="ile liczba">{{ p.ile }}<small>/{{ p.room }}</small></span>
    </span>
  </span>
</template>

<style scoped>
.przegrody {
  display: inline-flex;
  flex: none;
  gap: 2px;
  padding: 3px;
  border-radius: 8px;
  corner-shape: bevel;
  background: var(--granat);
  color: #fff;
}

/* Poziom w przegrodzie podnosi się razem z ładunkiem, tak jak w wagonie */
.przegroda {
  display: grid;
  place-items: center;
  width: 21px;
  height: 22px;
  border-radius: 4px;
  background: linear-gradient(to top, #e8a92c calc(var(--pelno) * 100%), rgb(255 255 255 / 0.18) 0);
}

.duze {
  display: flex;
  margin: 8px 0 2px;
  padding: 5px;
  gap: 4px;
}

.duze .przegroda {
  flex: 1;
  align-content: center;
  gap: 2px;
  width: auto;
  min-width: 0;
  height: 66px;
  border-radius: 6px;
}

.duze .wolna {
  color: rgb(255 255 255 / 0.7);
}

.ile {
  font: 780 18px/1 var(--napis);
  text-shadow: 0 1px 2px rgb(0 0 0 / 0.55);
}

small {
  font-size: 0.8em;
  opacity: 0.85;
}
</style>
