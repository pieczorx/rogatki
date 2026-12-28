<script lang="ts">
import {reactive} from 'vue'
import type {BuildingGroup, Shelf} from '../../../shared/catalog/buildings.ts'

/** Katalog pamięta, na czym się skończyło: kto stawia trzeci dom, nie szuka go od nowa */
const pamiec = reactive({grupa: 'dom' as BuildingGroup | 'sklad', polka: 'handel' as Shelf, id: ''})
</script>

<script setup lang="ts">
import {computed} from 'vue'
import {BUILDING_LIST, type BuildingType} from '../../../shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../../../shared/catalog/types.ts'
import {plotLimit} from '../../../shared/ziemia.ts'
import {lackOf} from '../../plany/budynki.ts'
import {act, ui, useTool} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import {brakiSlownie, daje, skad} from '../budynki.ts'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {ile, kwota, liczba} from '../slowa.ts'
import {uklad} from '../uklad.ts'

const GRUPY: readonly (readonly [BuildingGroup, string])[] = [
  ['dom', 'Domy'],
  ['wiezowiec', 'Wieżowce'],
  ['sklep', 'Sklepy'],
  ['uslugi', 'Usługi'],
  ['cud', 'Cuda'],
  ['kurort', 'Kurorty'],
  ['paliwo', 'Paliwo'],
  ['fabryka', 'Fabryki'],
  ['wydobycie', 'Złoża']
]
const POLKI: readonly (readonly [Shelf, string])[] = [
  ['handel', 'Handel'],
  ['urzedy', 'Urzędy'],
  ['rozrywka', 'Rozrywka'],
  ['technika', 'Technika']
]
const naSprzedaz = BUILDING_LIST.filter(b => b.price !== null).toSorted((a, b) => a.level - b.level || a.price! - b.price!)
const grupy = GRUPY.filter(([id]) => naSprzedaz.some(b => b.group === id))
/** Dotyk nie ma najechania, więc pierwsze stuknięcie pokazuje, a bierze dopiero bilet na dole */
const dotyk = matchMedia('(pointer: coarse)').matches

const lista = computed(() => naSprzedaz.filter(b => b.group === pamiec.grupa && (b.group !== 'uslugi' || b.shelf === pamiec.polka)))
const poziom = computed(() => ui.me?.level ?? 1)
const kasa = computed(() => ui.me?.money ?? 0)
const wybrany = computed((): BuildingType | undefined => {
  const jest = lista.value.find(b => b.id === pamiec.id)
  return jest ?? lista.value.findLast(b => b.level <= poziom.value && b.price! <= kasa.value) ?? lista.value[0]
})
const materialy = (b: BuildingType): {g: Goods; ma: number; trzeba: number}[] =>
  (Object.entries(b.materials ?? {}) as [Goods, number][]).map(([g, trzeba]) => ({g, trzeba, ma: Math.min(trzeba, ui.me?.depot[g] ?? 0)}))
const powod = (b: BuildingType): string | undefined => {
  const lack = lackOf(b)
  return lack.length ? brakiSlownie(lack) : undefined
}
const warunek = (b: BuildingType): string | null =>
  b.nearWater ? 'Tylko nad jeziorem albo morzem.' : b.deposit ? `Tylko na złożu: ${GOODS[b.deposit].name.toLowerCase()}.` : null

const wez = (b: BuildingType): void => useTool({kind: 'budynek', type: b.id})
function kliknij(b: BuildingType): void {
  pamiec.id = b.id
  if (!dotyk && b.level <= poziom.value && b.price! <= kasa.value && !lackOf(b).length) wez(b)
}

const zapasy = computed(() =>
  (Object.entries(ui.me?.depot ?? {}) as [Goods, number][]).filter(([, n]) => n >= 1).map(([g, n]) => ({g, n, ...GOODS[g]}))
)
const dzialki = computed(() => `Działki: ${ui.me?.plots ?? 0} z ${plotLimit(poziom.value)}`)
</script>

<template>
  <Arkusz tytul="Budynki" :podtytul="dzialki" szeroki>
    <template #gora>
      <nav class="zakladki" data-zakladki role="tablist" aria-label="Rodzaj budynku">
        <button
          v-for="[id, nazwa] in grupy"
          :key="id"
          type="button"
          role="tab"
          :aria-selected="pamiec.grupa === id"
          @click="pamiec.grupa = id"
        >
          {{ nazwa }}
        </button>
        <button type="button" role="tab" :aria-selected="pamiec.grupa === 'sklad'" @click="pamiec.grupa = 'sklad'">Skład</button>
      </nav>
    </template>

    <section v-if="pamiec.grupa === 'sklad'" class="sekcja sklad">
      <p>Na wielkie budowle trzeba zwieźć materiały. Leżą tutaj i można z nich budować wszędzie.</p>
      <ul v-if="zapasy.length" class="zapasy">
        <li v-for="z in zapasy" :key="z.g">
          <i :style="{background: z.color}" />
          <span>{{ z.name }} <small>{{ skad(z.g) }}</small></span>
          <b class="liczba">{{ liczba(z.n) }}</b>
        </li>
      </ul>
      <p v-else class="cicho">Na razie pusto. Nawet mysz się wyprowadziła.</p>
      <h3>Co robią twoje pociągi z towarem</h3>
      <div class="wybor" role="group" aria-label="Co robią twoje pociągi z towarem">
        <button type="button" :aria-pressed="!ui.me?.hoard" @click="act({t: 'sklad-z-kolei', on: false})">Sprzedają na stacji</button>
        <button type="button" :aria-pressed="ui.me?.hoard" @click="act({t: 'sklad-z-kolei', on: true})">Zwożą do składu</button>
      </div>
    </section>

    <section v-else class="sekcja">
      <div v-if="pamiec.grupa === 'uslugi'" class="wybor polki" role="group" aria-label="Rodzaj usług">
        <button v-for="[id, nazwa] in POLKI" :key="id" type="button" :aria-pressed="pamiec.polka === id" @click="pamiec.polka = id">
          {{ nazwa }}
        </button>
      </div>
      <ul class="katalog">
        <li v-for="b in lista" :key="b.id">
          <button
            type="button"
            class="kafel"
            :class="{zamkniety: b.level > poziom, w: b.id === wybrany?.id}"
            :aria-label="`${b.name}, ${kwota(b.price!)}${b.level > poziom ? `, od poziomu ${b.level}` : ''}`"
            :data-start="b.id === wybrany?.id || undefined"
            @pointerenter="dotyk || (pamiec.id = b.id)"
            @focus="dotyk || (pamiec.id = b.id)"
            @click="kliknij(b)"
          >
            <span class="okno niebo"><Model :budynek="b.id" :szer="uklad.ciasno ? 104 : 150" :wys="uklad.ciasno ? 84 : 118" /></span>
            <strong>{{ b.name }}</strong>
            <span v-if="b.level > poziom" class="poziom"><Ikona znak="klodka" /> poziom {{ b.level }}</span>
            <span v-else class="cena liczba" :class="{drogi: b.price! > kasa}">{{ kwota(b.price!) }}</span>
            <span v-if="b.materials" class="skrzynie">
              <i v-for="m in materialy(b)" :key="m.g" :class="{brak: m.ma < m.trzeba}" :style="{background: GOODS[m.g].color}" />
            </span>
          </button>
        </li>
      </ul>
    </section>

    <template v-if="pamiec.grupa !== 'sklad' && wybrany" #dol>
      <div class="opis">
        <div class="slowa">
          <h3>
            {{ wybrany.name }} <small v-if="wybrany.size > 1">{{ ile(wybrany.size, 'pole', 'pola', 'pól') }} na {{ wybrany.size }}</small>
          </h3>
          <p class="daje">
            <span v-for="d in daje(wybrany)" :key="d">{{ d }}</span>
          </p>
          <ul v-if="wybrany.materials" class="materialy">
            <li v-for="m in materialy(wybrany)" :key="m.g" :class="{brak: m.ma < m.trzeba}">
              <i :style="{background: GOODS[m.g].color}" /> {{ GOODS[m.g].name }}
              <b class="liczba">{{ liczba(m.ma) }}/{{ liczba(m.trzeba) }}</b>
              <small v-if="m.ma < m.trzeba">{{ skad(m.g) }}</small>
            </li>
          </ul>
          <p v-if="warunek(wybrany)" class="warunek">{{ warunek(wybrany) }}</p>
          <p v-else-if="!uklad.ciasno" class="zart">{{ wybrany.joke }}</p>
        </div>
        <Bilet
          class="bierz"
          opis="Wskaż miejsce"
          :cena="wybrany.price!"
          :poziom="wybrany.level"
          :powod="powod(wybrany)"
          @kup="wez(wybrany)"
        />
      </div>
    </template>
  </Arkusz>
</template>

<style scoped>
.zakladki {
  flex: none;
  padding: 0 8px;
}

.polki {
  margin-bottom: 14px;
}

.katalog {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 12px 10px;
}

.kafel {
  position: relative;
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: 5px;
  width: 100%;
  height: 100%;
  padding: 0 0 9px;
  border: 0;
  border-radius: 11px;
  corner-shape: bevel;
  background: #fff;
  color: var(--druk);
  box-shadow: 0 4px 0 var(--linia);
  text-align: left;
  transition:
    translate 0.3s var(--sprezyna),
    box-shadow 0.12s;
}

.kafel.w {
  box-shadow:
    0 0 0 3px var(--zolty),
    0 6px 0 var(--zolty-c);
}

.kafel:hover {
  translate: 0 -2px;
}

.kafel:active {
  translate: 0 3px;
  transition-duration: 0.05s;
}

.okno {
  display: grid;
  place-items: end center;
  overflow: hidden;
  padding: 8px 0 3px;
  border-radius: 11px 11px 0 0;
  corner-shape: bevel;
}

strong {
  padding: 2px 10px 0;
  font: 740 21px/0.98 var(--napis);
  text-wrap: balance;
}

.cena,
.poziom {
  --ikona: 14px;
  display: inline-flex;
  align-items: center;
  justify-self: start;
  gap: 6px;
  margin-left: 10px;
  padding: 5px 9px 3px;
  border-radius: 5px;
  corner-shape: bevel;
  background: var(--karton);
  box-shadow: 0 2px 0 var(--karton-c);
  font: 780 21px/1 var(--napis);
}

.cena.drogi {
  background: var(--papier-c);
  box-shadow: none;
  color: var(--czerwien-c);
}

.poziom {
  background: none;
  box-shadow: none;
  padding-left: 0;
  color: var(--szary);
  font-weight: 660;
}

.zamkniety strong {
  color: var(--szary);
}

.zamkniety .okno {
  filter: grayscale(0.75);
  opacity: 0.6;
}

.skrzynie {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  gap: 3px;
}

i {
  flex: none;
  width: 15px;
  height: 15px;
  border: 2px solid var(--druk);
}

.skrzynie .brak {
  border-color: var(--czerwien);
}

.opis {
  display: grid;
  grid-template-columns: 1fr minmax(250px, 300px);
  gap: 8px 18px;
  align-items: center;
}

.slowa {
  display: grid;
  gap: 5px;
}

h3 small {
  color: var(--szary);
  font: 600 18px/1 var(--napis);
}

.daje {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 16px;
  font: 680 20px/1.1 var(--napis);
}

.daje span:first-child {
  color: var(--zielen-c);
}

.zart {
  color: var(--szary);
  font-size: 15px;
  font-style: italic;
}

.warunek {
  color: var(--granat);
  font-weight: 600;
}

.materialy {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  font: 680 19px/1.1 var(--napis);
}

.materialy li {
  display: flex;
  align-items: center;
  gap: 6px;
}

.materialy .brak b,
.materialy small {
  color: var(--czerwien-c);
}

.materialy small {
  font: 600 17px/1 var(--napis);
}

.sklad {
  display: grid;
  gap: 14px;
}

.zapasy {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 8px;
}

.zapasy li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 13px;
  border-radius: 9px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  font: 720 21px/1 var(--napis);
}

.zapasy span {
  flex: 1;
}

.zapasy small {
  display: block;
  margin-top: 3px;
  color: var(--szary);
  font: 580 17px/1 var(--napis);
}

.zapasy i {
  width: 22px;
  height: 22px;
}

.ciasno .katalog {
  grid-template-columns: repeat(auto-fill, minmax(106px, 1fr));
  gap: 9px 8px;
}

.ciasno strong {
  font-size: 18px;
}

.ciasno .cena,
.ciasno .poziom {
  font-size: 18px;
}

.ciasno .opis {
  grid-template-columns: 1fr;
}
</style>
