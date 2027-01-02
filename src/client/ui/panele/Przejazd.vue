<script setup lang="ts">
import {computed, ref} from 'vue'
import {CATEGORIES, SIGN_COST, TOOL_LEVEL} from '../../../shared/balance.ts'
import {tileKey} from '../../../shared/geo.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {CrossingCategory} from '../../../shared/protocol.ts'
import {TEMPO_ROGATEK} from '../../../shared/pierwszenstwo.ts'
import {coPrzecina, wPoprzek} from '../../../shared/przejazdy.ts'
import {act} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Scena from '../Scena.vue'
import {przejazd} from '../sceny.ts'
import Stempel from '../Stempel.vue'
import {uklad} from '../uklad.ts'
import RodzajePrzejazdu from './RodzajePrzejazdu.vue'

const props = defineProps<{x: number; y: number}>()

/** `ryzyko` to tylko długość paska: ma pokazać, że każdy szczebel naprawdę coś zmienia */
const OPISY: Record<CrossingCategory, {nazwa: string; opis: string; ryzyko: number}> = {
  D: {nazwa: tr('Krzyż św. Andrzeja'), opis: tr('Kierowca sam ma się domyślić.'), ryzyko: 1},
  C: {nazwa: tr('Światła i dzwonek'), opis: tr('Miga na czerwono, więc część przyspiesza.'), ryzyko: 0.65},
  B: {nazwa: tr('Półrogatki'), opis: tr('Da się objechać i każdy o tym wie.'), ryzyko: 0.5},
  A: {nazwa: tr('Pełne rogatki i dróżnik'), opis: tr('Dróżnik widział już wszystko.'), ryzyko: 0.18},
  W: {nazwa: tr('Wiadukt', undefined, 'przejazd'), opis: tr('Auta górą, pociąg dołem, święty spokój.'), ryzyko: 0}
}

/** Przy tramwaju nikt nie utknie, za to im lepsze rogatki, tym szybciej tramwaj przejeżdża */
const PRZY_TRAMWAJU: Partial<Record<CrossingCategory, {nazwa: string; opis: string}>> = {
  D: {nazwa: tr('Bez rogatek'), opis: tr('Auta same patrzą, czy coś jedzie, a tramwaj na wszelki wypadek zwalnia.')},
  C: {nazwa: OPISY.C.nazwa, opis: tr('Miga i dzwoni, więc auta stają, zanim tramwaj dojedzie.')},
  A: {nazwa: OPISY.A.nazwa, opis: tr('Nikt się nie wciśnie, więc tramwaj nie musi zwalniać.')}
}

const stoi = computed(() => world.crossings.get(tileKey(props.x, props.y)))
const tramwaj = computed(() => coPrzecina(world, props.x, props.y)?.layer === 'tram')
// Dopóki nikt nie postawił rogatek, przejazdu tramwajowego nie ma w żadnym spisie, a jest gdzie je postawić
const c = computed(() => stoi.value ?? (tramwaj.value ? {category: 'D' as const, sign: false, accidents: 0} : undefined))
const o = (k: CrossingCategory): {nazwa: string; opis: string} => (tramwaj.value ? PRZY_TRAMWAJU[k] : undefined) ?? OPISY[k]
const szczeble = computed(() => (tramwaj.value ? CATEGORIES.filter(k => k !== 'W') : CATEGORIES))
const obrazek = (k: CrossingCategory, sign: boolean) => ({
  klucz: `przejazd:${tramwaj.value ? 'tram' : ''}${k}${sign}`,
  ksztalt: () => przejazd(k, sign, tramwaj.value)
})
const tempo = (k: CrossingCategory): string =>
  Number.isFinite(TEMPO_ROGATEK[k])
    ? tr('Tramwaj przejedzie tu najwyżej {n} km/h.', {n: TEMPO_ROGATEK[k] * 10})
    : tr('Tramwaj przejedzie tu z pełną prędkością.')
/** Rodzaj oglądany na liście: duży obrazek pokazuje go, zanim ktoś zapłaci */
const podglad = ref<CrossingCategory | null>(null)
const naObrazku = computed(() => podglad.value ?? c.value?.category ?? 'D')
const szeroki = computed(() => !tramwaj.value && wPoprzek(world, props.x, props.y) !== null)
const rodzaj = (k: CrossingCategory) => ({...o(k), ryzyko: OPISY[k].ryzyko, ...(tramwaj.value && {tempo: tempo(k)})})
const naTablicy = computed(() => {
  if (!c.value) return tr('Już go nie ma')
  if (tramwaj.value) return tr('Tramwaj przecina tu ulicę')
  return c.value.accidents ? tr('Wypadki: {n}', {n: c.value.accidents}) : tr('Bez wypadku, na razie')
})
const procent = (k: CrossingCategory): number => Math.round(OPISY[k].ryzyko * 100)
</script>

<template>
  <Arkusz :tytul="tr('Przejazd')" :podtytul="naTablicy">
    <!-- Na telefonie obrazki są na kartach, a miejsce oddaje się liście -->
    <template v-if="c && !(uklad.ciasno && podglad)" #gora>
      <Scena v-bind="obrazek(naObrazku, c.sign)" widok="dom" :wys="196" :opis="o(naObrazku).nazwa" cala>
        <span v-if="podglad && podglad !== c.category" class="potem">{{ o(podglad).nazwa }}</span>
      </Scena>
    </template>
    <template v-if="c">
      <section class="sekcja">
        <h2>{{ o(c.category).nazwa }}</h2>
        <p>{{ o(c.category).opis }}</p>
        <p v-if="tramwaj" class="cicho">{{ tempo(c.category) }}</p>
        <div v-else class="ryzyko" role="img" :aria-label="tr('Ryzyko {n} na 100', {n: procent(c.category)})">
          <span>{{ tr('Ryzyko') }}</span>
          <span class="skala"><i :style="{width: `${procent(c.category)}%`}" /></span>
        </div>
      </section>

      <RodzajePrzejazdu
        v-model="podglad"
        :x="x"
        :y="y"
        :teraz="c.category"
        :szczeble="szczeble"
        :rodzaj="rodzaj"
        :obrazek="k => obrazek(k, c!.sign)"
        :szeroki="szeroki"
      />
      <section v-if="!tramwaj && c.category !== 'W'" class="sekcja">
        <div class="tabliczka">
          <span class="wylam" aria-hidden="true">{{ tr('WYŁAM MNIE') }}</span>
          <p>
            {{
              c.sign
                ? tr('Tabliczka wisi. Kierowcy rzadziej stoją pod szlabanem i myślą.')
                : tr('Kierowca zamknięty na torach zwykle nie wie, że szlaban wolno wyłamać. Tabliczka mu powie.')
            }}
          </p>
          <Stempel v-if="c.sign" :napis="tr('Wisi')" maly />
        </div>
        <Bilet
          v-if="!c.sign"
          :opis="tr('Powieś tabliczkę')"
          :cena="SIGN_COST"
          :poziom="TOOL_LEVEL.przejazd"
          @kup="act({t: 'tabliczka', x, y})"
        />
        <p v-if="c.accidents" class="cicho licznik">
          {{ tr('{n} {n|auto wylądowało|auta wylądowały|aut wylądowało} tu w stogu siana.', {n: c.accidents}) }}
        </p>
      </section>
    </template>
    <p v-else class="sekcja">{{ tr('Tor albo droga zniknęły, a przejazd razem z nimi.') }}</p>
  </Arkusz>
</template>

<style scoped>
h2 {
  margin-bottom: 2px;
  font-size: 32px;
  font-weight: 820;
}

/* Na obrazku stoi coś, czego tu jeszcze nie ma */
.potem {
  padding: 7px 13px 6px;
  border-radius: 8px;
  corner-shape: bevel;
  background: var(--zolty);
  box-shadow: 0 3px 0 var(--zolty-c);
  color: var(--druk);
  font: 760 20px/1 var(--napis);
}

.ryzyko {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 12px;
  margin: 12px 0 2px;
  font: 700 19px/1 var(--napis);
}

.skala {
  position: relative;
  height: 14px;
  background: repeating-linear-gradient(90deg, #ddd2ba 0 9px, transparent 9px 12px);
}

.skala i {
  position: absolute;
  inset: 0 auto 0 0;
  background: repeating-linear-gradient(90deg, var(--czerwien) 0 9px, transparent 9px 12px);
}

.tabliczka {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 12px;
}

.wylam {
  flex: none;
  width: min-content;
  padding: 8px 11px 6px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--zolty);
  box-shadow:
    inset 0 0 0 3px var(--druk),
    0 3px 0 var(--zolty-c);
  font: 830 23px/0.9 var(--napis);
  text-align: center;
  rotate: -3deg;
}

.tabliczka p {
  flex: 1;
  font-size: 15px;
  line-height: 1.3;
}

.licznik {
  margin-top: 10px;
}
</style>
