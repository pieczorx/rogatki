<script setup lang="ts">
import {statekType} from '../../../shared/catalog/statki.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {garageLimit} from '../../../shared/limity.ts'
import type {StatekInfo} from '../../../shared/protocol.ts'
import {statekShape} from '../../render/statki/index.ts'
import {openPanel, serverNow, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import {drogaLawety, gdzieStatek, mojeStatki} from '../flotylla.ts'
import Ikona from '../Ikona.vue'
import {nazwaCelu} from '../pamiec.ts'
import Obraz from '../Obraz.vue'
import {ileCzasu} from '../slowa.ts'

const {statki} = mojeStatki(2000)

function stan(s: StatekInfo): {ikona: string; napis: string; kat: number} {
  if (s.hauled)
    return {ikona: s.haul?.rail ? 'pociag' : 'laweta', napis: tr('W drodze, {czas}', {czas: ileCzasu(s.hauled - serverNow())}), kat: 0}
  if (s.sunk !== undefined) return {ikona: 'kotwica', napis: tr('Na dnie. Załata go każda stocznia.'), kat: 0}
  const {napis, kat} = gdzieStatek(s)
  const t = s.kurs
  const cel = t?.driver?.kind === 'maszynista' && t.status === 'jazda' ? t.stops[t.next] : undefined
  return {ikona: 'strzalka', napis: cel === undefined ? napis : tr('{gdzie}, płynie do: {cel}', {gdzie: napis, cel: nazwaCelu(cel)}), kat}
}
</script>

<template>
  <Arkusz
    :tytul="tr('Moje statki')"
    :podtytul="statki?.length ? tr('{n} z {z} miejsc', {n: statki.length, z: garageLimit(ui.me?.level ?? 1)}) : undefined"
  >
    <p v-if="statki && !statki.length" class="pusto">
      <Ikona znak="kotwica" />
      {{ tr('Suchy dok i cisza. Statki budują stocznie nad wodą, a stocznię postawi każdy.') }}
    </p>
    <ul v-else-if="statki" class="sekcja">
      <li v-for="(s, i) in statki" :key="s.id">
        <button type="button" class="wiersz" :data-start="i === 0 || undefined" @click="openPanel({kind: 'statek', id: s.id})">
          <Obraz :klucz="`statek|${s.type}|${s.color}`" :ksztalt="() => statekShape(s.type, s.color)" :szer="124" :wys="66" widok="skos" />
          <span class="co">
            <span class="nazwa">{{ s.name }}</span>
            <small v-if="s.name !== tr(statekType(s.type).name)">{{ tr(statekType(s.type).name) }}</small>
            <span class="gdzie"><Ikona :znak="stan(s).ikona" :style="{rotate: `${stan(s).kat}deg`}" /> {{ stan(s).napis }}</span>
            <span v-if="s.hauled" class="droga"><i :style="{width: `${drogaLawety(s) * 100}%`}" /></span>
          </span>
          <span
            v-if="statekType(s.type).fuel"
            class="bak"
            :class="{malo: s.fuel < 0.15}"
            role="img"
            :aria-label="tr('Paliwo {n}%', {n: Math.round(s.fuel * 100)})"
            ><i :style="{height: `${Math.max(4, s.fuel * 100)}%`}"
          /></span>
        </button>
      </li>
    </ul>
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

.co small {
  color: var(--szary);
  font: 620 17px/1 var(--napis);
}

.gdzie {
  --ikona: 15px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--szary);
  font: 680 18px/1 var(--napis);
}

.droga {
  width: 100%;
  height: 9px;
  background: repeating-linear-gradient(90deg, #ddd2ba 0 9px, transparent 9px 12px);
}

.droga i {
  display: block;
  height: 100%;
  background: repeating-linear-gradient(90deg, var(--zolty-c) 0 9px, transparent 9px 12px);
  transition: width 2s linear;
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
