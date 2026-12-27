<script setup lang="ts">
import {computed, ref} from 'vue'
import {BUILDING_LIST, type BuildingGroup, type BuildingType, type Shelf} from '../../../shared/catalog/buildings.ts'
import {GOODS} from '../../../shared/catalog/types.ts'
import {ui, useTool} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {kwota, liczba} from '../slowa.ts'

const GRUPY: readonly (readonly [BuildingGroup, string, string])[] = [
  ['dom', 'Domy', 'Zwykłe domy stawiają się same przy drogach. Blok to skrót.'],
  ['uslugi', 'Usługi', 'Miasto rośnie szybciej, a na stację przychodzą goście.'],
  ['fabryka', 'Fabryki', 'Potrzebują surowca z wagonów i ludzi do pracy.'],
  ['kurort', 'Kurorty', 'Stoją tylko nad jeziorem albo morzem. Goście jadą pociągiem.'],
  ['wydobycie', 'Złoża', 'Stawia się je na złożu, także poza miastem.']
]
const POLKI: readonly (readonly [Shelf, string])[] = [
  ['handel', 'Sklepy i jedzenie'],
  ['urzedy', 'Urzędy i nauka'],
  ['rozrywka', 'Rozrywka'],
  ['technika', 'Prąd i woda']
]
const grupa = ref<BuildingGroup>('uslugi')
const polka = ref<Shelf>('handel')
const opis = computed(() => GRUPY.find(g => g[0] === grupa.value)![2])
const lista = computed(() =>
  BUILDING_LIST.filter(b => b.group === grupa.value && b.price !== null && (b.group !== 'uslugi' || b.shelf === polka.value)).toSorted(
    (a, b) => a.level - b.level || a.price! - b.price!
  )
)
const maMiasto = computed(() => [...world.towns.values()].some(t => t.owner === ui.me?.id))

/** Najważniejszy skutek jednym zdaniem, bez spisu wszystkich liczb */
function daje(b: BuildingType): string {
  const czesci: string[] = []
  if (b.housing) czesci.push(`mieszka ${liczba(b.housing)} osób`)
  if (b.makes)
    czesci.push(`${b.needs ? `${b.needs.map(g => GOODS[g].name.toLowerCase()).join(' i ')} → ` : ''}${GOODS[b.makes].name.toLowerCase()}`)
  if (b.mood && b.group === 'uslugi') czesci.push(`miasto rośnie +${Math.round(b.mood * 100)}%`)
  if (b.visitors && b.group === 'kurort') czesci.push(`${b.visitors} gości na minutę`)
  if (b.jobs && !b.makes && b.group !== 'kurort') czesci.push(`${b.jobs} miejsc pracy`)
  return czesci.slice(0, 2).join(', ')
}
const poziom = computed(() => ui.me?.level ?? 1)
const kasa = computed(() => ui.me?.money ?? 0)
</script>

<template>
  <Arkusz tytul="Budynki" podtytul="Wybierz, a potem wskaż miejsce">
    <template #gora>
      <nav class="zakladki" data-zakladki role="tablist" aria-label="Rodzaj budynku">
        <button v-for="[id, nazwa] in GRUPY" :key="id" type="button" role="tab" :aria-selected="grupa === id" @click="grupa = id">
          {{ nazwa }}
        </button>
      </nav>
    </template>
    <section class="sekcja">
      <p class="cicho">{{ opis }}</p>
      <div v-if="grupa === 'uslugi'" class="polki" role="group" aria-label="Rodzaj usług">
        <button v-for="[id, nazwa] in POLKI" :key="id" type="button" :aria-pressed="polka === id" @click="polka = id">{{ nazwa }}</button>
      </div>
      <p v-if="!maMiasto && grupa !== 'wydobycie'" class="uwaga"><Ikona znak="miasto" /> Najpierw kup wieś albo załóż miasto</p>
      <ul>
        <li v-for="b in lista" :key="b.id">
          <button
            type="button"
            class="wiersz"
            :class="{zamkniety: b.level > poziom}"
            :disabled="b.level > poziom || (b.price ?? 0) > kasa || (!maMiasto && !b.deposit)"
            data-start
            @click="useTool({kind: 'budynek', type: b.id})"
          >
            <Model :budynek="b.id" :szer="92" :wys="76" />
            <span class="nazwa">
              <strong>{{ b.name }}</strong>
              <span>{{ daje(b) }}</span>
              <small v-if="b.nearWater"><Ikona znak="woda" /> nad wodą</small>
              <small v-else-if="b.deposit"
                ><i :style="{background: GOODS[b.deposit].color}" /> na złożu: {{ GOODS[b.deposit].name.toLowerCase() }}</small
              >
              <em>{{ b.joke }}</em>
            </span>
            <span v-if="b.level > poziom" class="poziom"><Ikona znak="klodka" /> poz. {{ b.level }}</span>
            <span v-else class="cena liczba" :class="{drogi: b.price! > kasa}"
              >{{ kwota(b.price!) }}<small v-if="b.price! > kasa">brakuje {{ liczba(b.price! - kasa) }}</small></span
            >
          </button>
        </li>
      </ul>
    </section>
  </Arkusz>
</template>

<style scoped>
.zakladki {
  flex: none;
  padding: 0 8px;
}

.polki {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  margin: 10px 0;
}

.polki button {
  min-height: 40px;
  padding: 6px 12px 4px;
  border: 2px solid var(--druk);
  border-radius: 3px;
  background: transparent;
  color: inherit;
  font: 680 18px/1 var(--napis);
}

.polki [aria-pressed='true'] {
  background: var(--granat);
  border-color: var(--granat);
  color: var(--biel);
}

.uwaga {
  --ikona: 18px;
  margin-top: 8px;
}

.wiersz {
  min-height: 92px;
  margin: 0 -8px;
  width: calc(100% + 16px);
  padding: 8px;
}

li:last-child .wiersz {
  border: 0;
}

.nazwa {
  display: grid;
  flex: 1;
  gap: 3px;
  min-width: 0;
  font: 650 18px/1.05 var(--napis);
}

strong {
  font-size: 23px;
  font-weight: 760;
  line-height: 0.95;
}

.nazwa small {
  --ikona: 16px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--granat);
  font-size: 18px;
}

.nazwa i {
  width: 13px;
  height: 13px;
  border: 2px solid var(--druk);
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

.cena.drogi {
  background: var(--papier-c);
  box-shadow: none;
  color: var(--szary);
}

.cena small {
  color: var(--czerwien-c);
  font: 650 16px/1 var(--napis);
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

.zamkniety .model {
  opacity: 0.45;
  filter: grayscale(0.7);
}
</style>
