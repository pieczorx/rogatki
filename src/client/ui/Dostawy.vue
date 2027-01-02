<script setup lang="ts">
import {computed} from 'vue'
import {GOODS} from '../../shared/catalog/types.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {WycenaBudowy} from '../../shared/surowce.ts'
import Braki from './Braki.vue'
import {kursy, zegarem} from './dostawy.ts'
import Ikona from './Ikona.vue'
import {zl} from './slowa.ts'

/** Materiały na budowę w paru zdaniach: skąd jadą, za ile i na kiedy. Gdy czegoś nie ma, liczy się już tylko to, skąd to wziąć. */
const props = defineProps<{
  wycena: WycenaBudowy | null
  /** Serwer jeszcze liczy: pokazuje się to, co wiadomo z miejsca obok */
  liczy?: boolean
  /** Krótsza rada, gdy nie ma na nią miejsca */
  krotko?: boolean
  /** Jednym zdaniem: w katalogu na telefonie liczy się każdy wiersz, a szczegóły i tak pokaże miejsce budowy */
  zdaniem?: boolean
  /** Na ciemnej karcie narzędzia */
  ciemno?: boolean
}>()

/** Trzy miejsca wystarczą, żeby wiedzieć, na czym się stoi */
const NAJWYZEJ = 3
const wszystkie = computed(() => (props.wycena ? kursy(props.wycena) : []))
const widac = computed(() => wszystkie.value.slice(0, NAJWYZEJ))
const reszta = computed(() => wszystkie.value.length - widac.value.length)
</script>

<template>
  <div class="dostawy" :class="{liczy}" :aria-busy="liczy">
    <p v-if="!wycena">{{ tr('Liczę, skąd przyjadą materiały…') }}</p>
    <template v-else-if="wycena.brak">
      <Braki :braki="wycena.brak" :krotko="krotko || zdaniem" :ciemno="ciemno" />
      <p v-if="!krotko && !zdaniem" class="rada">{{ tr('Po trochu doniesiesz też w plecaku: odłóż towar w dowolnym swoim budynku.') }}</p>
    </template>
    <p v-else-if="zdaniem" class="gotowe">
      <Ikona znak="zegar" />
      {{
        wycena.koszt
          ? tr('Materiały z dostawą {cena}, gotowe w {czas}', {cena: zl(wycena.koszt), czas: zegarem(wycena.czas)})
          : tr('Gotowe w {czas}', {czas: zegarem(wycena.czas)})
      }}
    </p>
    <template v-else>
      <p v-for="k in widac" :key="k.klucz">
        <span class="probki"><i v-for="t in k.towary" :key="t.goods" :style="{background: GOODS[t.goods].color}" /></span>
        <span>{{ k.zdanie }}</span>
      </p>
      <p v-if="reszta">{{ tr('i jeszcze z {n} {n|miejsca|miejsc|miejsc}', {n: reszta}) }}</p>
      <p class="gotowe"><Ikona znak="zegar" /> {{ tr('Gotowe w {czas}', {czas: zegarem(wycena.czas)}) }}</p>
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
