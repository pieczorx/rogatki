<script setup lang="ts">
import {computed, ref} from 'vue'
import {traitName} from '../../../shared/catalog/rzeczy.ts'
import {statekType} from '../../../shared/catalog/statki.ts'
import {msg, tr} from '../../../shared/i18n/tlumacz.ts'
import {BAR, BAR_IDS, type ZBaruId} from '../../../shared/zajecia.ts'
import {serverNow, ui} from '../../state.ts'
import {world} from '../../world.ts'
import {zamow} from '../../zajecia.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import {zl} from '../slowa.ts'

/** Bar na promie: coś dla siebie albo kolejka dla wszystkich na pokładzie */
const wszystkim = ref(false)
const statek = computed(() => (ui.me?.statek == null ? undefined : world.statki.get(ui.me.statek)))
/** Ilu graczy płynie razem ze mną, licząc i mnie */
const razem = computed(() => Math.max(1, [...world.players.values()].filter(w => w.info.statek === ui.me?.statek).length))
const cena = (id: ZBaruId): number => BAR[id].price * (wszystkim.value ? razem.value : 1)
const opis = (id: ZBaruId): string => {
  const {buff} = BAR[id]
  return tr('{co} przez {m} min', {co: msg(traitName(buff.trait)), m: buff.s / 60})
}
const dziala = (id: ZBaruId): boolean => {
  const {trait, k} = BAR[id].buff
  const b = ui.me?.buffs[trait]
  return !!b && b.k === k && b.until > serverNow()
}
</script>

<template>
  <Arkusz :tytul="tr('Bar na pokładzie')" :podtytul="statek ? (statek.info.name || tr(statekType(statek.info.type).name)) : ''">
    <ul class="lada">
      <li v-for="(id, i) in BAR_IDS" :key="id">
        <button
          type="button"
          class="sciete"
          :disabled="(ui.me?.money ?? 0) < cena(id)"
          :data-start="i === 0 || undefined"
          @click="zamow(id, wszystkim)"
        >
          <span class="danie" :class="id" aria-hidden="true">
            <svg v-if="id === 'herbata'" viewBox="0 0 80 72">
              <path class="para" d="M30 20c5-6-5-9 0-16M46 20c5-6-5-9 0-16" />
              <path fill="#e9eef5" d="M16 26h46v20a16 16 0 0 1-16 16H32a16 16 0 0 1-16-16z" />
              <path fill="#b8552a" d="M20 30h38v6H20z" />
              <path fill="none" stroke="#e9eef5" stroke-width="6" d="M62 32h5a8 8 0 0 1 0 16h-6" />
              <path fill="#f2c53a" d="m50 22 14 4-4 12-14-5z" />
              <path fill="#c9d2de" d="M8 62h62l-6 7H14z" />
            </svg>
            <svg v-else viewBox="0 0 80 72">
              <path fill="#d99a45" d="M12 26 58 14l12 34-46 14z" />
              <path fill="none" stroke="#a8692a" stroke-width="3" d="m23 23 12 36M35 20l12 36M46 17l12 35M16 37l46-13M20 49l46-13" />
              <path fill="#fffaf0" d="M26 26c4-10 14-8 16-4 8-6 16 2 12 8 6 6-2 14-9 10-6 7-16 3-15-4-8-1-9-9-4-10z" />
              <path fill="#d2382c" d="m38 20 8-3 3 8-7 6-6-5z" />
              <path fill="#5f9a4a" d="m40 18 4-5 3 5z" />
            </svg>
          </span>
          <span class="slowa">
            <strong>{{ tr(BAR[id].name) }}</strong>
            <span>{{ opis(id) }}</span>
            <em>{{ tr(BAR[id].joke) }}</em>
          </span>
          <b class="liczba">{{ zl(cena(id)) }}</b>
          <Ikona v-if="dziala(id)" class="dziala" znak="gotowe" />
        </button>
      </li>
    </ul>
    <label v-if="razem > 1" class="kolejka sciete">
      <input v-model="wszystkim" type="checkbox" />
      <span>{{ tr('Kolejka dla wszystkich: {n} {n|osoba|osoby|osób}', {n: razem}) }}</span>
    </label>
  </Arkusz>
</template>

<style scoped>
.lada {
  display: grid;
  gap: 11px;
}

.lada button {
  --faza: 12px;
  position: relative;
  display: grid;
  grid-template-columns: 84px 1fr auto;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 10px 16px 10px 10px;
  border: 0;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  font: 620 18px/1.2 var(--napis);
  text-align: left;
  transition: translate 0.3s var(--sprezyna);
}

.lada button:hover:not(:disabled) {
  translate: 0 -2px;
}

.lada button:active:not(:disabled) {
  translate: 0 3px;
}

.lada button:disabled {
  opacity: 0.5;
}

.danie {
  display: grid;
  place-items: center;
  height: 76px;
  border-radius: 8px;
  corner-shape: bevel;
  background: #cfe6f2;
}

.danie.gofr {
  background: #f6dfb4;
}

.danie svg {
  width: 72px;
}

.para {
  fill: none;
  stroke: #fff;
  stroke-width: 4;
  animation: paruje 2.4s ease-in-out infinite;
}

@keyframes paruje {
  50% {
    translate: 0 -3px;
    opacity: 0.4;
  }
}

.slowa {
  display: grid;
  gap: 3px;
}

.slowa strong {
  font-size: 24px;
  font-weight: 800;
}

.slowa em {
  opacity: 0.7;
  font-size: 16px;
  font-style: normal;
}

.lada b {
  font: 820 27px/1 var(--napis);
}

.dziala {
  --ikona: 22px;
  position: absolute;
  top: 6px;
  right: 8px;
  color: #2f8f5a;
}

.kolejka {
  --faza: 9px;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 50px;
  margin-top: 12px;
  padding: 8px 14px;
  background: rgb(20 40 80 / 0.07);
  font: 700 19px/1.1 var(--napis);
}

.kolejka input {
  width: 24px;
  height: 24px;
}
</style>
