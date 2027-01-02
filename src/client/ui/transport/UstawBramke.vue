<script setup lang="ts">
import {computed, ref} from 'vue'
import type {Goods} from '../../../shared/catalog/types.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {Action} from '../../../shared/protocol.ts'
import type {BramkaTransportu, MiejsceTransportu, Przeplyw} from '../../../shared/transport.ts'
import {nazwaKonca} from '../../transport.ts'
import Ikona from '../Ikona.vue'
import Pewne from '../Pewne.vue'
import Przelacznik from '../Przelacznik.vue'
import Towary from './Towary.vue'
import Zostaw from './Zostaw.vue'

/** Bramka taśmy: co wydaje z budynku i co do niego wpuszcza. Każda zmiana działa od razu, bo nic nie kosztuje. */
const {b, czeka} = defineProps<{b: BramkaTransportu; czeka: boolean}>()
const emit = defineEmits<{zrob: [action: Action]; koniec: []; zdjeta: []; pokaz: [m: MiejsceTransportu]}>()

const wy = computed(() => b.bramka.wy)
const we = computed(() => b.bramka.we)
const nazwy = (gdzie: readonly MiejsceTransportu[]): string => [...new Set(gdzie.map(nazwaKonca))].join(', ')

/** Ktoś wyłączył ostatni kierunek: bramka, która nic nie robi, nie istnieje, więc zamiast odmowy jest rada */
const ostatni = ref<'wy' | 'we' | null>(null)
const rada = computed(() => tr('Coś musi tędy iść. Żeby nie szło nic, zdejmij bramkę.'))
const gdzie = (): {x: number; y: number; dir: BramkaTransportu['bramka']['dir']} => ({x: b.x, y: b.y, dir: b.bramka.dir})
function ustaw(strona: 'wy' | 'we', nowy: Przeplyw | null): void {
  ostatni.value = !nowy && !(strona === 'wy' ? we.value : wy.value) ? strona : null
  if (ostatni.value) return
  const teraz = {wy: wy.value, we: we.value, [strona]: nowy ?? undefined}
  emit('zrob', {t: 'bramka', ...gdzie(), ustaw: {...(teraz.wy && {wy: teraz.wy}), ...(teraz.we && {we: teraz.we})}})
}
const zTowarem = (p: Przeplyw, towary: Goods[] | null): Przeplyw => ({
  ...(towary && {towary}),
  ...(p.zostaw !== undefined && {zostaw: p.zostaw})
})
const zZapasem = (p: Przeplyw, zostaw: number | null): Przeplyw => ({...(p.towary && {towary: p.towary}), ...(zostaw && {zostaw})})
</script>

<template>
  <div class="formularz" :aria-busy="czeka">
    <div class="strona">
      <Przelacznik
        :wlaczony="!!wy"
        :opis="b.dokad.length ? tr('Jedzie do: {kto}', {kto: nazwy(b.dokad)}) : tr('Ta taśma nigdzie stąd nie dojeżdża')"
        @zmien="ustaw('wy', $event ? {} : null)"
      >
        {{ tr('Wydaje towar na taśmę') }}
      </Przelacznik>
      <p v-if="ostatni === 'wy'" class="uwaga"><Ikona znak="krzyk" /> {{ rada }}</p>
      <template v-if="wy">
        <Towary
          :wybrane="wy.towary ?? null"
          :mozliwe="b.mozliweWy"
          :sami="tr('Sama wie, co wydać')"
          @zmien="ustaw('wy', zTowarem(wy, $event))"
        />
        <Zostaw :ile="wy.zostaw ?? null" :napis="tr('Ma tu zostać')" @zmien="ustaw('wy', zZapasem(wy, $event))" />
      </template>
    </div>
    <div class="strona">
      <Przelacznik
        :wlaczony="!!we"
        :opis="b.skad.length ? tr('Przyjeżdża z: {kto}', {kto: nazwy(b.skad)}) : tr('Tą taśmą nic tu nie przyjeżdża')"
        @zmien="ustaw('we', $event ? {} : null)"
      >
        {{ tr('Przyjmuje towar z taśmy') }}
      </Przelacznik>
      <p v-if="ostatni === 'we'" class="uwaga"><Ikona znak="krzyk" /> {{ rada }}</p>
      <Towary
        v-if="we"
        :wybrane="we.towary ?? null"
        :mozliwe="b.mozliweWe"
        :sami="tr('Bierze, co się przyda')"
        @zmien="ustaw('we', zTowarem(we, $event))"
      />
    </div>
    <div class="rzad">
      <button type="button" class="guzik pelny" @click="emit('koniec')"><Ikona znak="gotowe" /> {{ tr('Gotowe') }}</button>
      <Pewne :opis="tr('Zdejmij bramkę')" :pytanie="tr('Na pewno?')" ikona="burz" :disabled="czeka" @tak="emit('zdjeta')" />
    </div>
    <p class="cicho">{{ tr('Bez bramki taśma zostaje, ale tu już się nie zatrzyma.') }}</p>
  </div>
</template>

<style scoped>
.formularz {
  --ikona: 20px;
  display: grid;
  gap: 14px;
}

.strona {
  display: grid;
  gap: 10px;
}

.strona + .strona {
  padding-top: 10px;
  border-top: 2px solid var(--papier-c);
}
</style>
