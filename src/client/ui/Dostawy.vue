<script setup lang="ts">
import {computed} from 'vue'
import {GOODS} from '../../shared/catalog/types.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {WycenaBudowy} from '../../shared/surowce.ts'
import {kursy, rada, zegarem} from './dostawy.ts'
import Ikona from './Ikona.vue'
import {zl} from './slowa.ts'

/** Materiały na budowę w paru zdaniach: skąd jadą, za ile i na kiedy, a pod spodem, kiedy budynek będzie gotowy */
const props = defineProps<{
  wycena: WycenaBudowy | null
  /** Serwer jeszcze liczy: pokazuje się to, co wiadomo z miejsca obok */
  liczy?: boolean
  /** Bez rady, gdy nie ma na nią miejsca */
  krotko?: boolean
  /** Jednym zdaniem: w katalogu na telefonie liczy się każdy wiersz, a szczegóły i tak pokaże miejsce budowy */
  zdaniem?: boolean
}>()

/** Trzy miejsca wystarczą, żeby wiedzieć, na czym się stoi */
const NAJWYZEJ = 3
const wszystkie = computed(() => (props.wycena ? kursy(props.wycena) : []))
const widac = computed(() => wszystkie.value.slice(0, NAJWYZEJ))
const reszta = computed(() => wszystkie.value.length - widac.value.length)
const podpowiedz = computed(() => (props.krotko || !props.wycena ? null : rada(props.wycena)))
</script>

<template>
  <div class="dostawy" :class="{liczy}" :aria-busy="liczy">
    <p v-if="!wycena">{{ tr('Liczę, skąd przyjadą materiały…') }}</p>
    <p v-else-if="zdaniem" class="gotowe">
      <Ikona znak="zegar" />
      {{
        wycena.koszt
          ? tr('Materiały z dostawą {cena}, gotowe w {czas}', {cena: zl(wycena.koszt), czas: zegarem(wycena.czas)})
          : tr('Gotowe w {czas}', {czas: zegarem(wycena.czas)})
      }}
    </p>
    <template v-else>
      <p v-for="k in widac" :key="k.klucz" :class="{hurt: k.hurt}">
        <span class="probki"><i v-for="t in k.towary" :key="t.goods" :style="{background: GOODS[t.goods].color}" /></span>
        <span>{{ k.zdanie }}</span>
      </p>
      <p v-if="reszta">{{ tr('i jeszcze z {n} {n|miejsca|miejsc|miejsc}', {n: reszta}) }}</p>
      <p class="gotowe"><Ikona znak="zegar" /> {{ tr('Gotowe w {czas}', {czas: zegarem(wycena.czas)}) }}</p>
      <p v-if="podpowiedz" class="rada">{{ podpowiedz }}</p>
    </template>
  </div>
</template>

<style scoped>
.dostawy {
  display: grid;
  gap: 3px;
  font-size: 16px;
  font-weight: 560;
  line-height: 1.25;
  transition: opacity 0.15s;
}

.liczy {
  opacity: 0.65;
}

p {
  display: flex;
  align-items: baseline;
  gap: 7px;
}

.probki {
  display: inline-flex;
  flex: none;
  gap: 2px;
}

.probki i {
  width: 11px;
  height: 11px;
  border: 1.5px solid currentcolor;
}

.hurt {
  color: var(--dostawy-drogo, var(--czerwien-c));
}

.gotowe {
  --ikona: 15px;
  align-items: center;
}

.rada {
  font-size: 15px;
  font-weight: 480;
  text-wrap: pretty;
}
</style>
