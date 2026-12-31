<script setup lang="ts">
import {computed, ref} from 'vue'
import {BUILD_RANGE} from '../../../shared/balance.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import type {Goods} from '../../../shared/catalog/types.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {limitOf, miejsceNa, PLAC, type StanMagazynu, type UstawTowar, zapasOf} from '../../../shared/surowce.ts'
import {act} from '../../state.ts'
import Ikona from '../Ikona.vue'
import Rzecz from '../Rzecz.vue'
import {liczba} from '../slowa.ts'
import {doMnie, jedzie, miejsceWPlecaku, nazwaTowaru, odswiezSurowce, pokazSurowce, pozycje, przyjmuje} from '../surowce.ts'
import Miarka from './Miarka.vue'

/**
 * Co leży w magazynie albo na placu zakładu, towar po towarze. Stuknięcie rozwija to, co da się z nim zrobić.
 * Panel surowców i panel budynku pokazują dokładnie to samo. Gość ze zgodą właściciela bierze towar, ale niczego nie ustawia.
 */
const props = defineProps<{
  m: Pick<StanMagazynu, 'id' | 'type' | 'x' | 'y' | 'stan' | 'ustaw' | 'naBudowe' | 'naZaklady'>
  moj: boolean
  gosc?: boolean
}>()
const emit = defineEmits<{zmiana: []}>()

const type = computed(() => buildingType(props.m.type))
const magazyn = computed(() => !!type.value.magazyn)
/** Zakład ma plac na każdy surowiec i wyrób, a magazyn tyle, ile w katalogu */
const miejsce = (g: Goods): number => (magazyn.value ? miejsceNa(type.value, g) : PLAC)

const wszystkie = ref(false)
/** Magazyn na wszystko ma ponad trzydzieści towarów: puste czekają schowane, dopóki ktoś nie zechce ich ustawić */
const zawsze = computed((): Goods[] =>
  magazyn.value ? przyjmuje(type.value) : [...(type.value.needs ?? []), ...(type.value.makes ? [type.value.makes] : [])]
)
const krotki = computed(() => zawsze.value.length <= 6)
const lista = computed(() => {
  const {stan, ustaw, id} = props.m
  const jest = new Set(pozycje(stan).map(p => p.g))
  const widac = (g: Goods): boolean => jest.has(g) || ustaw[g] !== undefined || jedzie(id, g) > 0
  const gs = krotki.value || wszystkie.value ? zawsze.value : zawsze.value.filter(widac)
  return [...new Set([...gs, ...jest])].map(g => ({
    g,
    n: Math.floor(stan[g] ?? 0),
    // Tego nie wydadzą do plecaka ani nie zabierze żaden pociąg
    naBudowe: props.m.naBudowe?.[g] ?? 0,
    naZaklady: props.m.naZaklady?.[g] ?? 0,
    luzem: Math.max(0, Math.floor(stan[g] ?? 0) - (props.m.naBudowe?.[g] ?? 0) - (props.m.naZaklady?.[g] ?? 0)),
    limit: magazyn.value ? limitOf(type.value, g, ustaw[g]) : PLAC,
    zapas: magazyn.value ? zapasOf(type.value, g, ustaw[g]) : 0,
    wDrodze: jedzie(id, g)
  }))
})

const otwarty = ref<Goods | null>(null)
/** Suwak pokazuje wartość spod palca, zanim serwer ją przyjmie */
const reka = ref<{g: Goods; co: keyof UstawTowar; n: number} | null>(null)
const pokazana = (g: Goods, co: keyof UstawTowar, jest: number): number =>
  reka.value?.g === g && reka.value.co === co ? reka.value.n : jest
const krok = (g: Goods): number => Math.max(5, Math.round(miejsce(g) / 40 / 5) * 5)

async function ustaw(g: Goods, zmiana: UstawTowar | null): Promise<void> {
  const nowe = zmiana && {...props.m.ustaw[g], ...zmiana}
  if (nowe?.limit !== undefined && nowe.zapas !== undefined) nowe.zapas = Math.min(nowe.zapas, nowe.limit)
  if (await act({t: 'ustaw-towar', id: props.m.id, goods: g, ustaw: nowe})) {
    await odswiezSurowce()
    emit('zmiana')
  }
  reka.value = null
}

const blisko = computed(() => doMnie(props.m) < BUILD_RANGE - 6)
const wezme = (n: number): number => Math.min(n, miejsceWPlecaku())
const czeka = ref(false)
async function wez(g: Goods, n: number): Promise<void> {
  if (czeka.value) return
  czeka.value = true
  if (await act({t: 'wez-towar', id: props.m.id, goods: g, count: wezme(n)})) emit('zmiana')
  czeka.value = false
}
</script>

<template>
  <ul class="stan">
    <li v-for="t in lista" :key="t.g" :class="{otwarty: otwarty === t.g}">
      <button
        type="button"
        class="towar"
        :aria-expanded="moj || gosc ? otwarty === t.g : undefined"
        :disabled="!moj && !gosc"
        @click="otwarty = otwarty === t.g ? null : t.g"
      >
        <Rzecz :towar="t.g" :wys="40" :class="{pusty: !t.n}" />
        <span class="srodek">
          <span class="nazwa">
            {{ nazwaTowaru(t.g) }}
            <small v-if="t.wDrodze" class="jedzie">{{ tr('+{n} w drodze', {n: liczba(t.wDrodze)}) }}</small>
            <small v-else-if="!t.limit">{{ tr('nie przyjmuje') }}</small>
          </span>
          <Miarka :ile="t.n" :miejsce="miejsce(t.g)" :limit="t.limit" :zapas="t.zapas" />
        </span>
        <span class="ile liczba">{{ liczba(t.n) }}<small>/{{ liczba(t.limit) }}</small></span>
        <Ikona v-if="moj || gosc" znak="dalej" class="strzalka" />
      </button>
      <div v-if="(moj || gosc) && otwarty === t.g" class="ustaw">
        <template v-if="magazyn && moj">
          <label>
            <span>{{ tr('Przyjmuj najwyżej') }} <b class="liczba">{{ liczba(pokazana(t.g, 'limit', t.limit)) }}</b></span>
            <input
              type="range"
              min="0"
              :max="miejsce(t.g)"
              :step="krok(t.g)"
              :value="pokazana(t.g, 'limit', t.limit)"
              @input="reka = {g: t.g, co: 'limit', n: Number(($event.target as HTMLInputElement).value)}"
              @change="ustaw(t.g, {limit: Number(($event.target as HTMLInputElement).value)})"
            />
          </label>
          <label v-if="t.limit">
            <span>{{ tr('Zostaw na budowy') }} <b class="liczba">{{ liczba(pokazana(t.g, 'zapas', t.zapas)) }}</b></span>
            <input
              type="range"
              min="0"
              :max="t.limit"
              :step="krok(t.g)"
              :value="pokazana(t.g, 'zapas', t.zapas)"
              @input="reka = {g: t.g, co: 'zapas', n: Number(($event.target as HTMLInputElement).value)}"
              @change="ustaw(t.g, {zapas: Number(($event.target as HTMLInputElement).value)})"
            />
          </label>
        </template>
        <p v-if="t.naBudowe" class="cicho">
          {{ tr('W tym {n} na budowy i do zakładów: pociąg tego nie sprzeda.', {n: liczba(t.naBudowe)}) }}
        </p>
        <p v-if="t.naZaklady" class="cicho">
          {{ tr('W tym {n} z hurtowni: tylko dla zakładu obok, a nie na budowy.', {n: liczba(t.naZaklady)}) }}
        </p>
        <div class="rzad">
          <button v-if="moj && magazyn && t.limit" type="button" class="guzik" @click="pokazSurowce('magazyny', {do: m.id, goods: t.g})">
            <Ikona znak="towary" /> {{ tr('Zamów') }}
          </button>
          <button
            v-if="t.luzem"
            type="button"
            class="guzik"
            :disabled="!blisko || wezme(t.luzem) < 1 || czeka"
            :title="blisko ? undefined : tr('podejdź bliżej')"
            @click="wez(t.g, t.luzem)"
          >
            <Ikona znak="zbierz" />
            {{
              !blisko
                ? tr('Weź: podejdź bliżej')
                : wezme(t.luzem) < 1
                  ? tr('Plecak pełny')
                  : tr('Weź do plecaka {n}', {n: wezme(t.luzem)})
            }}
          </button>
          <button v-if="moj && m.ustaw[t.g]" type="button" class="guzik" @click="ustaw(t.g, null)">
            {{ tr('Ustaw jak na początku') }}
          </button>
        </div>
      </div>
    </li>
    <li v-if="!krotki">
      <button type="button" class="guzik reszta" @click="wszystkie = !wszystkie">
        {{ wszystkie ? tr('Schowaj puste') : tr('Pokaż wszystkie towary') }}
      </button>
    </li>
  </ul>
</template>

<style scoped>
.stan > li + li {
  border-top: 2px solid var(--papier-c);
}

.towar {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 4px 11px;
  width: 100%;
  min-height: 56px;
  padding: 6px 2px;
  border: 0;
  background: none;
  text-align: left;
}

.towar:disabled {
  cursor: default;
}

.srodek {
  display: grid;
  gap: 5px;
  min-width: 0;
}

.nazwa {
  font: 720 21px/1 var(--napis);
}

small {
  color: var(--szary);
  font: 640 17px/1 var(--napis);
}

.jedzie {
  color: var(--zielen-c);
}

.ile {
  align-self: end;
  min-width: 74px;
  font: 800 23px/1 var(--napis);
  text-align: right;
}

.pusty {
  filter: grayscale(1);
  opacity: 0.45;
}

.strzalka {
  --ikona: 15px;
  align-self: end;
  margin-bottom: 2px;
  color: var(--szary);
  rotate: 90deg;
  transition: rotate 0.35s var(--sprezyna);
}

.otwarty .strzalka {
  rotate: -90deg;
}

.ustaw {
  --ikona: 19px;
  display: grid;
  gap: 4px;
  padding: 6px 12px 10px;
  margin-bottom: 8px;
  border-radius: 10px;
  corner-shape: bevel;
  background: var(--papier-c);
}

label span {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  font: 680 20px/1 var(--napis);
}

label b {
  font-size: 23px;
  font-weight: 820;
}

.rzad {
  margin-top: 4px;
}

.reszta {
  margin-top: 10px;
}
</style>
