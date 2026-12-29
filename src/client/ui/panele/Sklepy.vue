<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {BUILDING_LIST, buildingType} from '../../../shared/catalog/buildings.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import {windName} from '../../../shared/miasta.ts'
import {rodzajeSklepu, type SklepyObok} from '../../../shared/sklepy-obok.ts'
import {openPanel} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import {drogowskaz, prowadz, prowadziDo} from '../drogowskaz.ts'
import {gdzie} from '../garaz.ts'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {obok, odswiezSklepy, RODZAJE} from '../sklepyObok.ts'
import {odleglosc} from '../slowa.ts'
import {uklad} from '../uklad.ts'

/** Najbliższy sklep każdego rodzaju. Nieodkryty ma tylko stronę świata, bo szukanie to połowa zabawy. */
const tyk = ref(0)
let zegar = 0
onMounted(() => {
  void odswiezSklepy()
  zegar = window.setInterval(() => tyk.value++, 1000)
})
onBeforeUnmount(() => clearInterval(zegar))

/** Zanim ktoś zobaczy sklep, na obrazku stoi najtańszy taki budynek z katalogu */
const przyklad = (s: SklepyObok): string =>
  BUILDING_LIST.filter(b => rodzajeSklepu(b)[0] === s.co).toSorted((a, b) => (a.price ?? 0) - (b.price ?? 0))[0]!.id

const lista = computed(() => {
  void tyk.value
  return obok.value?.map(s => {
    const [cel] = s.znane
    const typ = cel?.type ?? przyklad(s)
    return {...s, ...RODZAJE[s.co], cel, typ, droga: cel && gdzie(cel), strona: s.wiatr === undefined ? null : say(windName(s.wiatr))}
  })
})
</script>

<template>
  <Arkusz :tytul="tr('Sklepy w okolicy')">
    <ul v-if="lista" class="sekcja">
      <li v-for="s in lista" :key="s.co" class="sklep sciete" :class="{daleki: !s.cel}">
        <Model :budynek="s.typ" :szer="uklad.ciasno ? 84 : 104" :wys="uklad.ciasno ? 70 : 84" />
        <div class="co">
          <b
            ><i :style="{background: s.kolor}"><Ikona :znak="s.ikona" /></i> {{ s.nazwa }}</b
          >
          <small v-if="!uklad.ciasno">{{ s.poCo }}</small>
          <span v-if="s.droga" class="droga">
            <Ikona znak="strzalka" :style="{rotate: `${s.droga.kat}deg`}" /> {{ tr(buildingType(s.typ).name) }},
            {{ odleglosc(s.droga.far) }}
          </span>
          <span v-if="s.strona" class="slychac">
            <Ikona znak="strzalka" :style="{rotate: `${s.wiatr! * 45}deg`}" />
            {{
              s.cel
                ? tr('Podobno bliżej jest jeden, {strona}', {strona: s.strona})
                : tr('Ludzie mówią, że trzeba iść {strona}', {strona: s.strona})
            }}
          </span>
          <span v-else-if="!s.cel" class="slychac">{{ tr('Nikt w okolicy nie słyszał. Możesz postawić własny.') }}</span>
        </div>
        <template v-if="s.cel">
          <button v-if="prowadziDo(s.cel)" type="button" class="guzik" @click="drogowskaz.cel = null">{{ tr('Zwiń strzałkę') }}</button>
          <button v-else type="button" class="guzik" @click="prowadz(s.cel)">{{ tr('Prowadź') }}</button>
        </template>
      </li>
    </ul>
    <template #dol>
      <button type="button" class="guzik" @click="openPanel({kind: 'mapa'})"><Ikona znak="mapa" /> {{ tr('Pokaż na mapie') }}</button>
    </template>
  </Arkusz>
</template>

<style scoped>
.sekcja {
  display: grid;
  gap: 10px;
}

.sklep {
  --faza: 12px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 4px 12px;
  padding: 6px 12px 8px 8px;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
}

.daleki :deep(img),
.daleki :deep(canvas) {
  filter: grayscale(1) opacity(0.45);
}

.co {
  display: grid;
  gap: 4px;
}

b {
  display: flex;
  align-items: center;
  gap: 8px;
  font: 780 23px/1 var(--napis);
}

i {
  --ikona: 16px;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 6px;
  corner-shape: bevel;
  color: #fff;
}

small {
  color: var(--szary);
  font-size: 15px;
  line-height: 1.2;
}

.droga,
.slychac {
  --ikona: 15px;
  display: flex;
  align-items: center;
  gap: 7px;
  font: 700 19px/1.1 var(--napis);
}

.slychac {
  color: var(--granat-j);
}

.ciasno .sklep {
  gap: 4px 9px;
}

.ciasno :is(.droga, .slychac) {
  font-size: 18px;
}
</style>
