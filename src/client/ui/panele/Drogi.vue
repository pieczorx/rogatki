<script setup lang="ts">
import {computed, ref} from 'vue'
import {CAR_ROADS, type RoadType, roadType, WALKWAYS} from '../../../shared/drogi.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {roadPicture} from '../../render/models/nawierzchnie.ts'
import {ui, useTool} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import Obraz from '../Obraz.vue'
import {kwota} from '../slowa.ts'

const props = defineProps<{
  /** Od razu na zakładce z chodnikami */
  pieszo?: boolean | undefined
}>()

const pieszo = ref(props.pieszo ?? (ui.tool?.kind === 'droga' && roadType(ui.tool.road).foot === true))
const NAJSZYBSZA = Math.max(...CAR_ROADS.map(r => r.limit))
const lista = computed(() =>
  (pieszo.value ? WALKWAYS : CAR_ROADS).toSorted((a, b) => a.level - b.level || a.limit - b.limit || a.cost - b.cost)
)
/** O ile procent raźniej, osobno dla butów i dla dwóch kółek */
const razniej = (r: RoadType): {znak: string; ile: number; opis: string}[] => {
  const {krok = 1, kolka} = r
  const buty = Math.round((krok - 1) * 100)
  const kola = Math.round(((kolka ?? krok) - 1) * 100)
  return [
    {znak: 'osoba', ile: buty, opis: tr('Pieszo o {n}% szybciej', {n: buty})},
    ...(kolka ? [{znak: 'rower', ile: kola, opis: tr('Na kółkach o {n}% szybciej niż po asfalcie', {n: kola})}] : [])
  ]
}
const poziom = computed(() => ui.me?.level ?? 1)

const TEMPO = [tr('Auto tu wlecze się'), tr('Auto tu telepie się'), tr('Auto tu jedzie'), tr('Auto tu śmiga'), tr('Auto tu pędzi')] as const
const ile = (r: RoadType): number => (r.limit - 2) / (NAJSZYBSZA - 2)
const slowo = (r: RoadType): string => TEMPO[Math.min(4, Math.floor(ile(r) * 5))]!
</script>

<template>
  <Arkusz :tytul="tr('Drogi')" :podtytul="pieszo ? tr('Przez ulicę: same malują się pasy') : tr('Po starej drodze: ulepszenie za dopłatą')">
    <template #gora>
      <nav class="zakladki" data-zakladki role="tablist" :aria-label="tr('Dla kogo')">
        <button type="button" role="tab" :aria-selected="!pieszo" @click="pieszo = false"><Ikona znak="auto" /> {{ tr('Dla kół') }}</button>
        <button type="button" role="tab" :aria-selected="pieszo" @click="pieszo = true">
          <Ikona znak="osoba" /> {{ tr('Dla butów') }}
        </button>
      </nav>
    </template>
    <section class="sekcja">
      <ul>
        <li v-for="r in lista" :key="r.id">
          <button
            type="button"
            class="wiersz"
            :class="{zamkniety: r.level > poziom}"
            :disabled="r.level > poziom"
            data-start
            @click="useTool({kind: 'droga', road: r.id})"
          >
            <Obraz :klucz="`droga ${r.id}`" :ksztalt="() => roadPicture(r.id)" :szer="140" :wys="92" />
            <span class="nazwa">
              <strong>{{ tr(r.name) }}</strong>
              <span v-if="r.foot" class="krok">
                <span v-for="k in razniej(r)" :key="k.znak" role="img" :aria-label="k.opis" :title="k.opis">
                  <Ikona :znak="k.znak" /> +{{ k.ile }}%
                </span>
              </span>
              <span v-else class="tempo" role="img" :aria-label="slowo(r)">
                <span class="tor"><i :style="{width: `${ile(r) * 100}%`}" /></span>
                <Ikona znak="auto" :style="{left: `calc(${ile(r) * 100}% - ${ile(r) * 26}px)`}" />
              </span>
              <em>{{ tr(r.joke) }}</em>
            </span>
            <span v-if="r.level > poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poz. {n}', {n: r.level}) }}</span>
            <span v-else class="cena liczba">{{ kwota(r.cost) }}<small>{{ tr('za pole') }}</small></span>
          </button>
        </li>
      </ul>
    </section>
  </Arkusz>
</template>

<style scoped>
.zakladki {
  --ikona: 20px;
  flex: none;
  padding: 0 8px;
}

.zakladki button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.krok {
  --ikona: 20px;
  display: flex;
  gap: 6px 14px;
  color: var(--granat);
  font: 720 19px/1 var(--napis);
}

.krok span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.wiersz {
  min-height: 96px;
  margin: 0 -8px;
  width: calc(100% + 16px);
  padding: 6px 8px;
}

li:last-child .wiersz {
  border: 0;
}

.nazwa {
  display: grid;
  flex: 1;
  gap: 5px;
  min-width: 0;
}

strong {
  font: 760 23px/0.95 var(--napis);
}

/* Autko stoi tam, dokąd w tym czasie dojedzie */
.tempo {
  --ikona: 26px;
  position: relative;
  display: block;
  height: 24px;
  color: var(--granat);
}

.tempo .ikona {
  position: absolute;
  bottom: 3px;
}

.tor {
  position: absolute;
  inset: auto 0 0;
  height: 7px;
  overflow: hidden;
  border-radius: 2px;
  background: var(--linia);
}

.tor i {
  display: block;
  height: 100%;
  background: var(--zolty);
}

em {
  color: var(--szary);
  font: 450 15px/1.25 var(--tekst);
}

.cena {
  display: grid;
  flex: none;
  justify-items: end;
  padding: 7px 10px 5px;
  border-radius: 3px;
  background: var(--karton);
  box-shadow: 0 2px 0 var(--karton-c);
  font: 780 22px/1 var(--napis);
  white-space: nowrap;
}

.cena small {
  font: 600 16px/1 var(--napis);
}

.poziom {
  --ikona: 14px;
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--szary);
  font: 650 19px/1 var(--napis);
  white-space: nowrap;
}

.zamkniety {
  color: var(--szary);
}

.zamkniety .obraz,
.zamkniety .tempo {
  opacity: 0.45;
  filter: grayscale(0.7);
}
</style>
