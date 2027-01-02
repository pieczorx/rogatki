<script setup lang="ts">
import {computed, ref} from 'vue'
import {opisDaru} from '../../../shared/dary.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import type {Sms} from '../../../shared/protocol.ts'
import {obrazek} from '../../fotki.ts'
import {act} from '../../state.ts'
import Obrazek from './Obrazek.vue'

/** Zdjęcie albo paczka w rozmowie. Paczkę rozpakowuje się samemu, więc prezent da się zostawić na później. */
const props = defineProps<{sms: Sms; kto: string}>()

const dar = computed(() => props.sms.dar!)
const adres = computed(() => (dar.value.t === 'zdjecie' ? obrazek(dar.value.id) : null))
const duze = ref(false)
const wTrakcie = ref(false)

async function rozpakuj(): Promise<void> {
  if (wTrakcie.value) return
  wTrakcie.value = true
  await act({t: 'rozpakuj', from: props.sms.with, at: props.sms.at})
  wTrakcie.value = false
}
</script>

<template>
  <button
    v-if="dar.t === 'zdjecie' && adres"
    type="button"
    class="fotka"
    :class="{duze}"
    :aria-expanded="duze"
    :aria-label="duze ? tr('Zmniejsz zdjęcie') : tr('Powiększ zdjęcie')"
    @click="duze = !duze"
  >
    <img :src="adres" :alt="sms.mine ? tr('Zdjęcie do: {kto}', {kto}) : tr('Zdjęcie od: {kto}', {kto})" width="320" height="240" />
  </button>
  <p v-else-if="dar.t === 'zdjecie'" class="wyblakle">{{ adres === null ? tr('Zdjęcie wyblakło') : tr('Zdjęcie się wywołuje') }}</p>
  <div v-else class="prezent sciete" :class="{czeka: sms.czeka}">
    <Obrazek :dar="dar" :wys="58" />
    <div>
      <b>{{ say(opisDaru(dar)) }}</b>
      <small v-if="!sms.czeka">{{ sms.mine ? tr('Rozpakowane') : tr('Już u ciebie') }}</small>
      <small v-else-if="sms.mine">{{ tr('Czeka na rozpakowanie') }}</small>
      <button v-else type="button" class="guzik pelny" :disabled="wTrakcie" @click="rozpakuj">{{ tr('Rozpakuj') }}</button>
    </div>
  </div>
</template>

<style scoped>
/* Odbitka z białą ramką, jak te w albumie */
.fotka {
  display: block;
  width: 216px;
  max-width: 100%;
  padding: 6px 6px 15px;
  border: 0;
  background: #fff;
  box-shadow: 0 2.5px 0 #c3d2cf;
  cursor: var(--mysz-dlon);
  transition: width 0.3s var(--sprezyna);
}

.fotka.duze {
  width: 320px;
  cursor: var(--mysz-dlon);
}

.fotka img {
  display: block;
  width: 100%;
  height: auto;
}

.dymki p.wyblakle,
.wyblakle {
  padding: 26px 22px;
  background: repeating-linear-gradient(135deg, #d8d2c2 0 9px, #cfc8b6 9px 18px);
  color: #4b4a45;
  font: 660 17px/1.2 var(--napis);
}

.prezent {
  --faza: 11px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 15px 10px 10px;
  background: #fff;
  box-shadow: 0 2.5px 0 #c3d2cf;
  text-align: left;
}

.prezent.czeka {
  background: #ffe9ad;
  box-shadow: 0 2.5px 0 #cfa640;
}

.prezent > div {
  display: grid;
  justify-items: start;
  gap: 4px;
}

.prezent b {
  font: 760 20px/1.05 var(--napis);
}

.prezent small {
  padding: 0;
  color: #55665f;
  font: 640 16px/1.2 var(--napis);
}

.prezent .guzik {
  min-height: 44px;
}

@media (prefers-reduced-motion: reduce) {
  .fotka {
    transition: none;
  }
}
</style>
