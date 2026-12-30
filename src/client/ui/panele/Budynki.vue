<script lang="ts">
import {reactive} from 'vue'
import type {BuildingGroup} from '../../../shared/catalog/buildings.ts'

/** Katalog pamięta, na czym się skończyło: kto stawia trzeci dom, nie szuka go od nowa */
const pamiec = reactive({grupa: 'dom' as BuildingGroup | 'sklad', polki: {} as Partial<Record<BuildingGroup, number>>, id: ''})
</script>

<script setup lang="ts">
import {computed, onMounted, useTemplateRef, watch} from 'vue'
import {BUILDING_LIST, type BuildingType} from '../../../shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../../../shared/catalog/types.ts'
import {msg, say, tr} from '../../../shared/i18n/tlumacz.ts'
import {effectText} from '../../../shared/skutki-budynkow.ts'
import {plotLimit} from '../../../shared/ziemia.ts'
import {lackOf} from '../../plany/budynki.ts'
import {ui, useTool} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import {daje, POLKI, type Polka, skad, towarMalymi} from '../budynki.ts'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import Rzecz from '../Rzecz.vue'
import {kwota, liczba} from '../slowa.ts'
import {mojeTowary, nazwaTowaru, pokazSurowce} from '../surowce.ts'
import {uklad} from '../uklad.ts'
import Zloze from '../Zloze.vue'

const props = defineProps<{grupa?: BuildingGroup | 'sklad' | undefined}>()
if (props.grupa) pamiec.grupa = props.grupa

const GRUPY: readonly (readonly [BuildingGroup, string])[] = [
  ['dom', tr('Domy')],
  ['wiezowiec', tr('Wieżowce')],
  ['sklep', tr('Sklepy')],
  ['uslugi', tr('Usługi')],
  ['cud', tr('Cuda')],
  ['kurort', tr('Kurorty')],
  ['paliwo', tr('Paliwo')],
  ['fabryka', tr('Fabryki')],
  ['wydobycie', tr('Złoża')],
  ['magazyn', tr('Magazyny')]
]
const naSprzedaz = BUILDING_LIST.filter(b => b.price !== null).toSorted((a, b) => a.level - b.level || a.price! - b.price!)
const grupy = GRUPY.filter(([id]) => naSprzedaz.some(b => b.group === id))
/** Dotyk nie ma najechania, więc pierwsze stuknięcie pokazuje, a bierze dopiero bilet na dole */
const dotyk = matchMedia('(pointer: coarse)').matches

const poziom = computed(() => ui.me?.level ?? 1)
const kasa = computed(() => ui.me?.money ?? 0)
const wolno = (b: BuildingType): boolean => b.level <= poziom.value && b.price! <= kasa.value
/** Pierwszy budynek to chata z zadania. Potem to, co da się postawić od ręki, a na końcu to, na co trzeba zwieźć materiały. */
const najlepszy = (z: readonly BuildingType[]): BuildingType | undefined =>
  (ui.me?.stats.budynki ? undefined : z.find(b => b.id === 'papowka')) ??
  z.findLast(b => wolno(b) && !lackOf(b).length) ??
  z.findLast(wolno) ??
  z[0]

const grupa = computed(() => naSprzedaz.filter(b => b.group === pamiec.grupa || (pamiec.grupa === 'magazyn' && b.magazyn)))
const polki = computed((): readonly Polka[] => (pamiec.grupa === 'sklad' ? [] : (POLKI[pamiec.grupa] ?? [])))
/** Bez wyboru otwiera się półka z najlepszym budynkiem, na jaki już stać */
const polka = computed(() => {
  const b = najlepszy(grupa.value)
  return pamiec.polki[pamiec.grupa as BuildingGroup] ?? Math.max(0, b ? polki.value.findIndex(p => p.ma(b)) : 0)
})
const lista = computed(() => (polki.value.length ? grupa.value.filter(polki.value[polka.value]!.ma) : grupa.value))
const wybrany = computed(() => lista.value.find(b => b.id === pamiec.id) ?? najlepszy(lista.value))

const katalog = useTemplateRef<HTMLElement>('katalog')
const pasek = useTemplateRef<HTMLElement>('pasek')
const rzad = useTemplateRef<HTMLElement>('rzad')
/** Najlepsze leży daleko od góry, a zakładka daleko z boku, więc katalog sam się do nich przewija */
function pokaz(): void {
  katalog.value?.querySelector('.kafel.w')?.scrollIntoView({block: 'center'})
  for (const el of [pasek.value, rzad.value])
    el?.querySelector('[aria-selected="true"], [aria-pressed="true"]')?.scrollIntoView({block: 'nearest', inline: 'center'})
}
onMounted(pokaz)
watch([() => pamiec.grupa, polka], pokaz, {flush: 'post'})

const materialy = (b: BuildingType): {g: Goods; ma: number; trzeba: number}[] =>
  (Object.entries(b.materials ?? {}) as [Goods, number][]).map(([g, trzeba]) => ({g, trzeba, ma: Math.min(trzeba, ui.me?.depot[g] ?? 0)}))
/** Ile materiałów już leży w składzie, w procentach */
const zwiezione = (b: BuildingType): number => {
  const m = materialy(b)
  return Math.floor((100 * m.reduce((sum, x) => sum + x.ma, 0)) / m.reduce((sum, x) => sum + x.trzeba, 0))
}
const powod = (b: BuildingType): string | undefined => {
  const [brak] = lackOf(b)
  if (!brak) return undefined
  // Na telefonie lista materiałów jest bez adresów, więc bilet mówi, po co jechać najpierw
  return uklad.ciasno ? `${tr(GOODS[brak.goods].name)}: ${skad(brak.goods, true)}` : tr('najpierw zwieź materiały')
}
const warunek = (b: BuildingType): string | null =>
  b.onWater
    ? tr('Na wodzie, od brzegu.')
    : b.nearWater
      ? b.river
        ? tr('Tylko nad wodą.')
        : tr('Tylko nad jeziorem albo morzem.')
      : b.deposit
        ? tr('Tylko na złożu: {co}.', {co: towarMalymi(b.deposit)})
        : null

const wez = (b: BuildingType): void => useTool({kind: 'budynek', type: b.id})
function kliknij(b: BuildingType): void {
  pamiec.id = b.id
  if (!dotyk && wolno(b) && !lackOf(b).length) wez(b)
}

const zapasy = computed(mojeTowary)

const dzialki = computed(() => tr('Działki: {n} z {z}', {n: ui.me?.plots ?? 0, z: plotLimit(poziom.value)}))
const etykieta = (b: BuildingType): string => {
  const co = {nazwa: msg(b.name), cena: kwota(b.price!)}
  return b.level > poziom.value ? tr('{nazwa}, {cena}, od poziomu {n}', {...co, n: b.level}) : tr('{nazwa}, {cena}', co)
}
</script>

<template>
  <Arkusz :tytul="tr('Budynki')" :podtytul="dzialki" szeroki>
    <template #gora>
      <nav ref="pasek" class="zakladki" data-zakladki role="tablist" :aria-label="tr('Rodzaj budynku')">
        <button
          v-for="[id, nazwa] in grupy"
          :key="id"
          type="button"
          role="tab"
          :data-karta="id"
          :aria-selected="pamiec.grupa === id"
          @click="pamiec.grupa = id"
        >
          {{ nazwa }}
        </button>
        <button type="button" role="tab" data-karta="sklad" :aria-selected="pamiec.grupa === 'sklad'" @click="pamiec.grupa = 'sklad'">
          {{ tr('Skład') }}
        </button>
      </nav>
      <div v-if="polki.length" ref="rzad" class="wybor polki" role="group" :aria-label="tr('Półka')">
        <button
          v-for="(p, i) in polki"
          :key="p.nazwa"
          type="button"
          :aria-pressed="polka === i"
          @click="pamiec.polki[pamiec.grupa as BuildingGroup] = i"
        >
          {{ p.nazwa }}
        </button>
      </div>
    </template>

    <section v-if="pamiec.grupa === 'sklad'" class="sekcja sklad">
      <p>{{ tr('Z tego budujesz wszędzie. Materiały przyjadą ciężarówką z najbliższego magazynu.') }}</p>
      <ul v-if="zapasy.length" class="zapasy">
        <li v-for="z in zapasy" :key="z.g">
          <Rzecz :towar="z.g" :wys="34" />
          <span>{{ nazwaTowaru(z.g) }} <small>{{ skad(z.g) }}</small></span>
          <b class="liczba">{{ liczba(z.n) }}</b>
        </li>
      </ul>
      <p v-else class="cicho">{{ tr('Na razie pusto. Nawet mysz się wyprowadziła.') }}</p>
      <div class="rzad">
        <button type="button" class="guzik pelny" data-start @click="pokazSurowce('magazyny')">
          <Ikona znak="towary" /> {{ tr('Gdzie to leży') }}
        </button>
        <button type="button" class="guzik" @click="pamiec.grupa = 'magazyn'"><Ikona znak="dom" /> {{ tr('Postaw magazyn') }}</button>
      </div>
    </section>

    <section v-else class="sekcja">
      <ul ref="katalog" class="katalog">
        <li v-for="b in lista" :key="b.id">
          <button
            type="button"
            class="kafel"
            :class="{zamkniety: b.level > poziom, w: b.id === wybrany?.id}"
            :aria-label="etykieta(b)"
            :data-start="b.id === wybrany?.id || undefined"
            @pointerenter="dotyk || (pamiec.id = b.id)"
            @focus="dotyk || (pamiec.id = b.id)"
            @click="kliknij(b)"
          >
            <span class="okno niebo"><Model :budynek="b.id" :szer="uklad.ciasno ? 104 : 150" :wys="uklad.ciasno ? 84 : 118" /></span>
            <strong>{{ tr(b.name) }}</strong>
            <span
              v-if="materialy(b).some(m => m.ma > 0)"
              class="skrzynie"
              :aria-label="tr('Materiały zwiezione w {n}%', {n: zwiezione(b)})"
            >
              <template v-for="m in materialy(b)" :key="m.g">
                <Rzecz :towar="m.g" :wys="26" />
                <i :style="{'--jest': m.ma / m.trzeba, '--kolor': GOODS[m.g].color}" />
              </template>
            </span>
            <span v-if="b.level > poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poziom {n}', {n: b.level}) }}</span>
            <span v-else class="cena liczba" :class="{drogi: b.price! > kasa}">{{ kwota(b.price!) }}</span>
          </button>
        </li>
      </ul>
    </section>

    <template v-if="pamiec.grupa !== 'sklad' && wybrany" #dol>
      <div class="opis">
        <div class="slowa">
          <h3 v-if="!uklad.ciasno">
            {{ tr(wybrany.name) }}
            <small v-if="wybrany.size > 1">{{ tr('{n} {n|pole|pola|pól} na {n}', {n: wybrany.size}) }}</small>
          </h3>
          <p class="daje">
            <span v-if="uklad.ciasno && wybrany.size > 1" class="bok">{{ wybrany.size }}×{{ wybrany.size }}</span>
            <span v-for="d in daje(wybrany)" :key="d">{{ d }}</span>
          </p>
          <ul v-if="wybrany.magazyn?.towary && !uklad.lezy" class="bierze" :aria-label="tr('Co przyjmuje')">
            <li v-for="g in wybrany.magazyn.towary" :key="g" :title="nazwaTowaru(g)"><Rzecz :towar="g" :wys="30" :opis="nazwaTowaru(g)" /></li>
          </ul>
          <ul v-if="wybrany.materials" class="materialy">
            <li v-for="m in materialy(wybrany)" :key="m.g" :class="{brak: m.ma < m.trzeba}">
              <i :style="{background: GOODS[m.g].color}" /> {{ tr(GOODS[m.g].name) }}
              <b class="liczba">{{ liczba(m.ma) }}/{{ liczba(m.trzeba) }}</b>
              <small v-if="m.ma < m.trzeba && !uklad.ciasno">{{ skad(m.g) }}</small>
            </li>
          </ul>
          <template v-if="warunek(wybrany)">
            <p class="warunek">{{ warunek(wybrany) }}</p>
            <Zloze v-if="wybrany.deposit" :co="wybrany.deposit" />
          </template>
          <p v-else-if="wybrany.effect" class="skutek">{{ say(effectText(wybrany.effect)) }}</p>
          <p v-else-if="!uklad.ciasno" class="zart">{{ tr(wybrany.joke) }} {{ wybrany.real && tr(wybrany.real) }}</p>
        </div>
        <Bilet
          class="bierz"
          :opis="uklad.ciasno ? tr(wybrany.name) : tr('Wskaż miejsce')"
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
  flex: none;
  flex-wrap: wrap;
  margin: 10px 16px 4px;
}

.polki button {
  flex: 1 0 auto;
  white-space: nowrap;
}

.katalog {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 12px 10px;
}

.kafel {
  position: relative;
  display: grid;
  grid-template-rows: auto 1fr;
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

/* Każda skrzynia napełnia się tym, co już leży w składzie */
.skrzynie {
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 0 10px;
}

.skrzynie i {
  flex: 1;
  height: 11px;
  border: 2px solid var(--druk);
  background: linear-gradient(90deg, var(--kolor) calc(var(--jest) * 100%), var(--linia) 0);
}

.materialy i {
  flex: none;
  width: 15px;
  height: 15px;
  border: 2px solid var(--druk);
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

.daje span:not(.bok):first-child,
.bok + span {
  color: var(--zielen-c);
}

.zart {
  color: var(--szary);
  font-size: 15px;
  font-style: italic;
}

.warunek,
.skutek {
  color: var(--granat);
  font-weight: 600;
}

.bierze {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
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

.ciasno .polki {
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
  margin: 0;
  padding: 0 8px 4px;
  border-radius: 0;
}

.ciasno .polki button {
  font-size: 19px;
}

.ciasno .opis {
  grid-template-columns: 1fr;
}

.ciasno .daje {
  gap: 2px 11px;
  font-size: 18px;
}

.ciasno .materialy {
  display: grid;
  grid-template-columns: 1fr 1fr;
  font-size: 18px;
}

/* W poziomie każdy wiersz pod spodem zabiera kaflom miejsce, więc przy materiałach zostają same materiały */
.lezy .daje:has(+ .materialy) {
  display: none;
}

.lezy .materialy {
  display: flex;
  gap: 3px 10px;
  font-size: 17px;
}

.lezy .bierz {
  min-height: 48px;
}
</style>
