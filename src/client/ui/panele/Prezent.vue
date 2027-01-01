<script setup lang="ts">
import {computed} from 'vue'
import {GIFTS} from '../../../shared/balance.ts'
import {type FindId, findOf} from '../../../shared/finds.ts'
import {msg, tr} from '../../../shared/i18n/tlumacz.ts'
import {bag} from '../../party.ts'
import {act, openPanel, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Skarb from '../Skarb.vue'

/** Prezent dla kogoś obok: pieniądze albo coś z kieszeni */
const props = defineProps<{player: number}>()

const komu = computed(() => world.players.get(props.player)?.info.name ?? msg('kogoś, kto już poszedł'))
const kieszen = computed(() => (Object.entries(bag().pocket) as [FindId, number][]).filter(([, n]) => n > 0))

async function daj(co: {money: number} | {find: FindId}): Promise<void> {
  if (await act({t: 'daj', player: props.player, ...co})) openPanel(null)
}
</script>

<template>
  <Arkusz
    :tytul="tr('Prezent')"
    :podtytul="tr('Dla: {kto}', {kto: komu})"
    :kraj="world.players.get(player)?.info.country"
    :bilet="world.players.get(player)?.info.bilet"
  >
    <section class="sekcja">
      <h3>{{ tr('Z portfela') }}</h3>
      <div class="kwoty">
        <button
          v-for="(kwota, i) in GIFTS"
          :key="kwota"
          type="button"
          class="banknot liczba"
          :class="`b${i}`"
          :disabled="(ui.me?.money ?? 0) < kwota"
          :data-start="i === 0 || undefined"
          @click="daj({money: kwota})"
        >
          <b>{{ kwota }}</b> zł
        </button>
      </div>
    </section>
    <section class="sekcja">
      <h3>{{ tr('Z kieszeni') }}</h3>
      <ul v-if="kieszen.length" class="rzeczy">
        <li v-for="[id, n] in kieszen" :key="id">
          <button type="button" class="sciete" @click="daj({find: id})">
            <Skarb :find="id" :wys="62" />
            <span>{{ tr(findOf(id).name) }}</span>
            <b v-if="n > 1" class="liczba">{{ n }}</b>
          </button>
        </li>
      </ul>
      <p v-else class="cicho">{{ tr('Pusto. Są tylko okruszki.') }}</p>
    </section>
  </Arkusz>
</template>

<style scoped>
.kwoty {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.banknot {
  position: relative;
  min-height: 62px;
  border: 0;
  border-radius: 6px;
  corner-shape: bevel;
  background:
    radial-gradient(circle at 82% 50%, rgb(255 255 255 / 0.5) 0 15px, transparent 16px),
    repeating-linear-gradient(115deg, rgb(255 255 255 / 0.16) 0 6px, transparent 6px 12px), var(--lico);
  box-shadow:
    inset 0 0 0 3px rgb(255 255 255 / 0.5),
    0 4px 0 var(--bok);
  color: var(--druk);
  font: 700 19px/1 var(--napis);
  transition: translate 0.3s var(--sprezyna);
}

.banknot b {
  font-size: 32px;
  font-weight: 840;
}

.banknot:hover:not(:disabled) {
  translate: 0 -2px;
}

.banknot:active:not(:disabled) {
  translate: 0 3px;
}

.banknot:disabled {
  opacity: 0.45;
}

.b0 {
  --lico: #d9b28c;
  --bok: #a37a52;
}

.b1 {
  --lico: #9fc3e6;
  --bok: #5f8cb8;
}

.b2 {
  --lico: #a5d3a0;
  --bok: #649a5f;
}

.rzeczy {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
  gap: 9px;
}

.rzeczy button {
  --faza: 9px;
  position: relative;
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 2px;
  width: 100%;
  height: 100%;
  padding: 7px 5px 9px;
  border: 0;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  font: 680 17px/1 var(--napis);
  transition: translate 0.3s var(--sprezyna);
}

.rzeczy button:hover {
  translate: 0 -2px;
}

.rzeczy button:active {
  translate: 0 2px;
}

.rzeczy b {
  position: absolute;
  top: 5px;
  right: 7px;
  min-width: 24px;
  padding: 4px 5px 3px;
  border-radius: 5px;
  corner-shape: bevel;
  background: var(--granat);
  color: #fff;
  font: 760 16px/1 var(--napis);
}
</style>
