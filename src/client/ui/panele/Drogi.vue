<script setup lang="ts">
import {computed} from 'vue'
import {type RoadType, ROADS} from '../../../shared/drogi.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {roadPicture} from '../../render/models/nawierzchnie.ts'
import {ui, useTool} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import Obraz from '../Obraz.vue'
import {kwota} from '../slowa.ts'

const NAJSZYBSZA = Math.max(...ROADS.map(r => r.limit))
const lista = ROADS.toSorted((a, b) => a.level - b.level || a.limit - b.limit)
const poziom = computed(() => ui.me?.level ?? 1)

const TEMPO = [tr('Auto tu wlecze się'), tr('Auto tu telepie się'), tr('Auto tu jedzie'), tr('Auto tu śmiga'), tr('Auto tu pędzi')] as const
const ile = (r: RoadType): number => (r.limit - 2) / (NAJSZYBSZA - 2)
const slowo = (r: RoadType): string => TEMPO[Math.min(4, Math.floor(ile(r) * 5))]!
</script>

<template>
  <Arkusz :tytul="tr('Drogi')" :podtytul="tr('Po starej drodze: ulepszenie za dopłatą')">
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
              <span class="tempo" role="img" :aria-label="slowo(r)">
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
