<script setup lang="ts">
import {computed, onMounted, ref} from 'vue'
import {GWIAZDKA_KASA, GWIAZDKA_PUNKTUALNOSC, GWIAZDKA_TLOK} from '../../../shared/cele/gwiazdki.ts'
import type {LiniaZGwiazdkami} from '../../../shared/cele/typy.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {act} from '../../state.ts'
import Ikona from '../Ikona.vue'

/** Własne linie z gwiazdkami za tłok, zarobek i punktualność. Serwer liczy je dopiero, gdy ktoś o nie zapyta. */
const linie = ref<LiniaZGwiazdkami[] | null>(null)
const wszystkie = ref(false)
onMounted(async () => (linie.value = (await act({t: 'gwiazdki'}))?.linie ?? []))

const IKONY = {rail: 'pociag', tram: 'tramwaj', bus: 'autobus', woda: 'prom'} as const
const procent = (n: number): string => `${Math.round(n * 100)}%`
const PIERWSZE = 4
const widoczne = computed(() =>
  (linie.value ?? []).slice(0, wszystkie.value ? undefined : PIERWSZE).map(l => ({
    ...l,
    klucz: `${l.warstwa} ${l.linia} ${l.od} ${l.do}`,
    gwiazdki: [
      {co: tr('tłok'), ile: procent(l.tlok), jest: l.tlok >= GWIAZDKA_TLOK},
      {co: tr('zarobek'), ile: tr('{n:zl}/min', {n: l.zarobek}), jest: l.zarobek >= GWIAZDKA_KASA},
      {co: tr('o czasie'), ile: procent(l.punktualnosc), jest: l.punktualnosc >= GWIAZDKA_PUNKTUALNOSC}
    ]
  }))
)
</script>

<template>
  <section class="sekcja">
    <h3>{{ tr('Gwiazdki dla linii') }}</h3>
    <p class="zasady cicho">
      {{
        tr('Po jednej za tłok od {tlok}%, zarobek od {kasa:zl} na minutę i {czas}% przyjazdów o czasie.', {
          tlok: GWIAZDKA_TLOK * 100,
          kasa: GWIAZDKA_KASA,
          czas: GWIAZDKA_PUNKTUALNOSC * 100
        })
      }}
    </p>
    <ul v-if="widoczne.length">
      <li v-for="l in widoczne" :key="l.klucz" class="wiersz">
        <span class="numer"><Ikona :znak="IKONY[l.warstwa]" /> <b v-if="l.linia" class="liczba">{{ l.linia }}</b></span>
        <span class="skad">{{ l.od }} – {{ l.do }}</span>
        <span class="gwiazdki">
          <span v-for="g in l.gwiazdki" :key="g.co" :class="{jest: g.jest}">
            <Ikona znak="gwiazda" /> <span class="liczba">{{ g.ile }}</span> <small>{{ g.co }}</small>
          </span>
        </span>
      </li>
    </ul>
    <p v-else class="cicho">
      {{ linie ? tr('Linia dostaje ocenę po kilku kursach z maszynistą. Na razie żadna tyle nie przejechała.') : tr('Liczę…') }}
    </p>
    <button v-if="(linie?.length ?? 0) > PIERWSZE && !wszystkie" type="button" class="odnosnik" @click="wszystkie = true">
      {{ tr('Pokaż wszystkie: {n}', {n: linie!.length}) }}
    </button>
  </section>
</template>

<style scoped>
.zasady {
  margin-bottom: 10px;
  line-height: 1.3;
}

.wiersz {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 6px 10px;
  padding: 8px 12px 9px 10px;
}

.numer {
  --ikona: 20px;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  padding: 3px 9px 2px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--granat);
  color: #fff;
  font: 790 20px/1 var(--napis);
}

.skad {
  overflow: hidden;
  font: 720 21px/1.05 var(--napis);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gwiazdki {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.gwiazdki > span {
  --ikona: 22px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: 7px;
  color: var(--szary);
  font: 720 18px/1 var(--napis);
  white-space: nowrap;
}

.gwiazdki .ikona {
  grid-row: 1 / 3;
  color: var(--linia);
}

.gwiazdki .jest {
  color: var(--druk);
}

.gwiazdki .jest .ikona {
  color: #eeb01f;
  filter: drop-shadow(0 1.5px 0 var(--zolty-c));
}

small {
  font: 620 15px/1 var(--napis);
  opacity: 0.8;
}
</style>
