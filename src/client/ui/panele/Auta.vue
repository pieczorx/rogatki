<script setup lang="ts">
import {autoType} from '../../../shared/catalog/auta.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {garageLimit} from '../../../shared/limity.ts'
import {autoModel} from '../../render/auta/index.ts'
import {wBaku} from '../../ladowanie.ts'
import {openPanel, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import {gdzieAuto, kierowca, mojeAuta, oLadowaniu} from '../garaz.ts'
import Ikona from '../Ikona.vue'
import Najblizszy from '../Najblizszy.vue'
import Obraz from '../Obraz.vue'
import Rejestracja from '../Rejestracja.vue'

const {auta} = mojeAuta()
</script>

<template>
  <Arkusz
    :tytul="tr('Moje auta')"
    :podtytul="auta?.length ? tr('{n} z {z} miejsc', {n: auta.length, z: garageLimit(ui.me?.level ?? 1)}) : undefined"
  >
    <p v-if="auta && !auta.length" class="pusto">
      <Ikona znak="auto" />
      {{ tr('Pusto. Auta stoją w salonach i komisach, a nie na przystanku.') }}
    </p>
    <ul v-else-if="auta" class="sekcja">
      <li v-for="(a, i) in auta" :key="a.id">
        <button type="button" class="wiersz" :data-start="i === 0 || undefined" @click="openPanel({kind: 'auto', id: a.id})">
          <Obraz :klucz="`auto|${a.type}|${a.color}`" :ksztalt="() => autoModel(a.type, a.color)" :szer="104" :wys="62" widok="skos" />
          <span class="co">
            <span class="nazwa">{{ tr(autoType(a.type).name) }}</span>
            <Rejestracja :numer="a.plate" :fuel="autoType(a.type).fuel" />
            <span class="gdzie"
              ><Ikona znak="strzalka" :style="{rotate: `${gdzieAuto(a).kat}deg`}" /> {{ kierowca(a) ?? gdzieAuto(a).napis }}</span
            >
            <span v-if="oLadowaniu(a)" class="gdzie kabel" :class="{zle: oLadowaniu(a)!.zle}"
              ><Ikona znak="trakcja" /> {{ Math.floor(wBaku(a) * 100) }}%. {{ oLadowaniu(a)!.napis }}</span
            >
          </span>
          <span class="bak" :class="{malo: wBaku(a) < 0.15}" role="img" :aria-label="tr('Paliwo {n}%', {n: Math.round(wBaku(a) * 100)})"
            ><i :style="{height: `${Math.max(4, wBaku(a) * 100)}%`}"
          /></span>
        </button>
      </li>
    </ul>
    <Najblizszy v-if="auta && !auta.length" />
    <template v-if="auta?.length" #dol><Najblizszy waski /></template>
  </Arkusz>
</template>

<style scoped>
.pusto {
  --ikona: 44px;
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 30px 20px 34px;
  color: var(--szary);
  font-size: 18px;
  text-align: center;
  text-wrap: balance;
}

.wiersz {
  padding-block: 9px;
}

.co {
  display: grid;
  flex: 1;
  justify-items: start;
  gap: 5px;
  min-width: 0;
}

.nazwa {
  font: 760 23px/1 var(--napis);
}

.gdzie {
  --ikona: 15px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--szary);
  font: 680 18px/1 var(--napis);
}

.kabel {
  align-items: start;
  color: #1d7a45;
  line-height: 1.1;
  text-align: left;
  text-wrap: balance;
}

.kabel.zle {
  color: var(--czerwien);
}

/* Bak stoi pionowo, jak rurka z poziomem */
.bak {
  display: flex;
  flex: none;
  align-items: end;
  align-self: stretch;
  width: 16px;
  background: repeating-linear-gradient(0deg, #ddd2ba 0 9px, transparent 9px 12px);
}

.bak i {
  width: 100%;
  background: repeating-linear-gradient(0deg, var(--zielen) 0 9px, transparent 9px 12px);
}

.malo i {
  background: repeating-linear-gradient(0deg, var(--czerwien) 0 9px, transparent 9px 12px);
}
</style>
