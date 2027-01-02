<script setup lang="ts">
import {computed, ref} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {MiejsceTransportu, RadaTransportu} from '../../../shared/transport.ts'
import {nazwaKonca} from '../../transport.ts'
import Ikona from '../Ikona.vue'
import Rzecz from '../Rzecz.vue'
import {nazwaTowaru} from '../surowce.ts'

/**
 * „Podłącz, co trzeba”: jedno zdanie i przycisk. Które to miejsca, widać od razu tylko wtedy, gdy są najwyżej dwa. Przy większej
 * liczbie lista wysuwa się pod spodem po najechaniu, z klawiatury albo po dotknięciu, więc przycisk nigdy nie ucieka spod palca.
 */
const {rady, czeka} = defineProps<{rady: readonly RadaTransportu[]; czeka: boolean}>()
const emit = defineEmits<{podlacz: []; wskaz: [m: MiejsceTransportu | null]; pokaz: [m: MiejsceTransportu]}>()

const OD_RAZU = 2
const miejsc = computed(() => new Set(rady.map(r => r.drugi.id)).size)
const tragarzy = computed(() => rady.reduce((sum, r) => sum + r.ile, 0))
const duzo = computed(() => miejsc.value > OD_RAZU)

const nad = ref(false)
const fokus = ref(false)
const przypiete = ref(false)
const widac = computed(() => !duzo.value || nad.value || fokus.value || przypiete.value)
/** Palec też wysyła „najechanie”, ale od niego jest samo dotknięcie */
const najechal = (e: PointerEvent, tak: boolean): void => void (e.pointerType === 'mouse' && (nad.value = tak))
/** Fokus po kliknięciu myszą zostawiałby listę otwartą na zawsze */
const fokusuje = (e: FocusEvent): void => void (fokus.value = (e.target as HTMLElement).matches(':focus-visible'))
</script>

<template>
  <div class="karta plakat">
    <p class="zdanie">
      {{
        tr('Potrzeba tu {n} {n|tragarza|tragarzy|tragarzy} do {m} {m|miejsca|miejsc|miejsc}.', {
          n: tragarzy,
          m: miejsc
        })
      }}
    </p>
    <button type="button" class="guzik pelny podlacz" data-krok="podlacz" :disabled="czeka" @click="emit('podlacz')">
      <Ikona znak="tragarz" /> {{ tr('Podłącz, co trzeba') }}
    </button>
    <div
      class="gdzie"
      @pointerenter="najechal($event, true)"
      @pointerleave="najechal($event, false)"
      @focusin="fokusuje"
      @focusout="fokus = false"
    >
      <button v-if="duzo" type="button" class="ktore" :aria-expanded="widac" @click="przypiete = !przypiete">
        {{ tr('Które to miejsca?') }} <Ikona znak="dalej" class="wysun" />
      </button>
      <div class="zwija" :class="{widac}" :inert="!widac">
        <ul>
          <li v-for="(r, i) in rady" :key="i" :class="r.kierunek">
            <button
              type="button"
              class="miejsce"
              :title="tr('Pokaż: {co}', {co: nazwaKonca(r.drugi)})"
              @click="emit('pokaz', r.drugi)"
              @pointerenter="emit('wskaz', r.drugi)"
              @pointerleave="emit('wskaz', null)"
            >
              <Ikona znak="strzalka" class="strzalka" />
              <span class="nazwa">{{
                r.kierunek === 'stad' ? tr('do: {kto}', {kto: nazwaKonca(r.drugi)}) : tr('z: {kto}', {kto: nazwaKonca(r.drugi)})
              }}</span>
              <Rzecz v-for="g in r.towary.slice(0, 3)" :key="g" :towar="g" :wys="24" :opis="nazwaTowaru(g)" />
              <span class="ilu liczba"><Ikona znak="tragarz" /> {{ r.ile }}</span>
            </button>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.karta {
  --faza: 10px;
  display: grid;
  gap: 9px;
  margin-bottom: 4px;
  padding: 12px 15px 11px;
}

.zdanie {
  font: 740 22px/1.1 var(--napis);
}

.podlacz {
  --ikona: 26px;
  width: 100%;
  min-height: 56px;
  font-size: 25px;
}

.gdzie {
  display: grid;
}

.ktore {
  --ikona: 15px;
  display: flex;
  align-items: center;
  gap: 7px;
  justify-self: start;
  min-height: 44px;
  margin-block: -6px;
  padding: 0;
  border: 0;
  background: none;
  font: 700 18px/1 var(--napis);
  text-decoration: underline;
  text-decoration-thickness: 1.5px;
  text-underline-offset: 3px;
}

.wysun {
  rotate: 90deg;
  transition: rotate 0.25s var(--sprezyna);
}

[aria-expanded='true'] .wysun {
  rotate: -90deg;
}

.zwija {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden;
  transition:
    grid-template-rows 0.2s cubic-bezier(0.2, 0.8, 0.2, 1),
    visibility 0.2s;
}

.zwija.widac {
  grid-template-rows: 1fr;
  visibility: visible;
}

ul {
  overflow: hidden;
}

.miejsce {
  --ikona: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 40px;
  padding: 2px 0;
  border: 0;
  background: none;
  font: 720 20px/1.05 var(--napis);
  text-align: left;
}

.miejsce:hover .nazwa {
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 3px;
}

li + li {
  border-top: 1.5px solid rgb(27 35 56 / 0.16);
}

.strzalka {
  rotate: 90deg;
}

.tu .strzalka {
  rotate: -90deg;
}

.nazwa {
  flex: 1;
  min-width: 0;
}

.ilu {
  display: flex;
  align-items: center;
  gap: 4px;
}

@media (prefers-reduced-motion: reduce) {
  .zwija,
  .wysun {
    transition: none;
  }
}
</style>
