<script lang="ts">
import {reactive} from 'vue'
import type {BuildingGroup} from '../../../shared/catalog/buildings.ts'

/** Katalog pamięta, na czym się skończyło: kto stawia trzeci dom, nie szuka go od nowa */
const pamiec = reactive({grupa: 'dom' as BuildingGroup | 'morze' | 'sklad', polki: {} as Partial<Record<BuildingGroup, number>>, id: ''})
</script>

<script setup lang="ts">
import {computed, onMounted, ref, useTemplateRef, watch} from 'vue'
import {OD_BRZEGU} from '../../../shared/brzeg.ts'
import {BUILDING_LIST, type BuildingType} from '../../../shared/catalog/buildings.ts'
import {MORZE} from '../../../shared/catalog/budynki/morze.ts'
import {GOODS, type Goods} from '../../../shared/catalog/types.ts'
import {fullIncome} from '../../../shared/czynsz.ts'
import {msg, tr} from '../../../shared/i18n/tlumacz.ts'
import {plotLimit} from '../../../shared/ziemia.ts'
import {bezBiletu, zamiastCeny, zBiletem} from '../../bilet.ts'
import {firstHome} from '../../doCelu.ts'
import {NAUKA} from '../../samouczek.ts'
import {ui, useTool} from '../../state.ts'
import {brakiZ, mam, nowaWycena, wycenaTu} from '../../wyceny.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import {cenaBudynku, daje, POLKI, type Polka, skad, towarMalymi} from '../budynki.ts'
import CoDaje from '../CoDaje.vue'
import Dostawy from '../Dostawy.vue'
import Ikona from '../Ikona.vue'
import {liczMoje} from '../ileMam.ts'
import Mam from '../Mam.vue'
import Model from '../Model.vue'
import Plakietka from '../Plakietka.vue'
import Rzecz from '../Rzecz.vue'
import {kwota, liczba} from '../slowa.ts'
import {mojeTowary, nazwaTowaru, pokazSkad, pokazSurowce} from '../surowce.ts'
import {uklad} from '../uklad.ts'
import ZBiletem from '../ZBiletem.vue'
import Zloze from '../Zloze.vue'
import ZnakBiletu from '../ZnakBiletu.vue'

const props = defineProps<{grupa?: BuildingGroup | 'morze' | 'sklad' | undefined}>()
if (props.grupa) pamiec.grupa = props.grupa
liczMoje('budynki')

const GRUPY: readonly (readonly [BuildingGroup | 'morze', string])[] = [
  ['dom', tr('Domy')],
  ['wiezowiec', tr('Wieżowce')],
  ['sklep', tr('Sklepy')],
  ['uslugi', tr('Usługi')],
  ['cud', tr('Cuda')],
  ['kurort', tr('Kurorty')],
  ['paliwo', tr('Paliwo')],
  ['fabryka', tr('Fabryki')],
  ['wydobycie', tr('Złoża')],
  ['magazyn', tr('Magazyny')],
  ['morze', tr('Morze')]
]
const naSprzedaz = BUILDING_LIST.filter(b => b.price !== null).toSorted((a, b) => a.level - b.level || a.price! - b.price!)
/** Cały łańcuch od pola ropy po dystrybutor na falach leży razem, choć każde ogniwo jest też w swojej grupie */
const morskie = new Set(MORZE.map(b => b.id))
const wGrupie = (b: BuildingType, id: BuildingGroup | 'morze' | 'sklad'): boolean =>
  id === 'morze' ? morskie.has(b.id) : b.group === id || (id === 'magazyn' && !!b.magazyn)
const grupy = GRUPY.filter(([id]) => naSprzedaz.some(b => wGrupie(b, id)))
/** Dotyk nie ma najechania, więc pierwsze stuknięcie pokazuje, a bierze dopiero bilet na dole */
const dotyk = matchMedia('(pointer: coarse)').matches

const poziom = computed(() => ui.me?.level ?? 1)
const kasa = computed(() => ui.me?.money ?? 0)
const materialy = (b: BuildingType): {g: Goods; ma: number; trzeba: number}[] =>
  (Object.entries(b.materials ?? {}) as [Goods, number][]).map(([g, trzeba]) => ({g, trzeba, ma: Math.min(trzeba, mam(g))}))
/** Bilet, poziom, pieniądze i materiały: bez kompletu budynek tylko się ogląda */
const wolno = (b: BuildingType): boolean =>
  !bezBiletu('budynek', b.id) && b.level <= poziom.value && cenaBudynku(b) <= kasa.value && !brakiZ(b.materials).length
/** Podczas nauki dom, o którym mówi karta z celem, a potem najlepsze, co da się postawić od razu */
const najlepszy = (z: readonly BuildingType[]): BuildingType | undefined =>
  ((ui.me?.goal ?? 0) <= NAUKA ? z.find(b => b.id === firstHome().id) : undefined) ?? z.findLast(wolno) ?? z[0]

const zGrupy = computed(() => naSprzedaz.filter(b => wGrupie(b, pamiec.grupa)))
const polki = computed((): readonly Polka[] => (pamiec.grupa === 'sklad' || pamiec.grupa === 'morze' ? [] : (POLKI[pamiec.grupa] ?? [])))
/** Bez wyboru otwiera się półka z najlepszym budynkiem, jaki da się już postawić */
const polka = computed(() => {
  const b = najlepszy(zGrupy.value)
  return pamiec.polki[pamiec.grupa as BuildingGroup] ?? Math.max(0, b ? polki.value.findIndex(p => p.ma(b)) : 0)
})
const lista = computed(() => (polki.value.length ? zGrupy.value.filter(polki.value[polka.value]!.ma) : zGrupy.value))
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

/** Czego brakuje na wybrany budynek; powód stoi na bilecie, a co i skąd obok, w `Dostawy` */
const brakuje = computed(() => (wybrany.value ? brakiZ(wybrany.value.materials).length > 0 : false))
/** Ile materiałów już leży w składzie i magazynach, w procentach */
const zwiezione = (b: BuildingType): number => {
  const m = materialy(b)
  return Math.floor((100 * m.reduce((sum, x) => sum + x.ma, 0)) / m.reduce((sum, x) => sum + x.trzeba, 0))
}
/** Miejsca jeszcze nie wybrano, więc dostawa liczy się do tego, w którym się stoi */
const dostawa = computed(() => {
  void nowaWycena.value
  return wybrany.value?.materials ? wycenaTu(wybrany.value, Math.floor(ui.me?.x ?? 0), Math.floor(ui.me?.y ?? 0)) : null
})
/** Pierwsza z liczb to zarobek tylko wtedy, gdy budynek w ogóle zarabia */
const zarobek = computed(() => (wybrany.value && fullIncome(wybrany.value) ? daje(wybrany.value)[0] : null))
const warunek = (b: BuildingType): string | null =>
  b.naMorzu
    ? (b.deposit
        ? tr('Tylko na polu ropy, na pełnym morzu.')
        : tr('Na pełnym morzu, co najmniej {n} {n|pole|pola|pól} od brzegu.', {n: OD_BRZEGU})) +
      (b.pirs ? ` ${tr('Pirs dla statków jest w cenie.')}` : '')
    : b.onWater
      ? tr('Na wodzie, od brzegu.')
      : b.nearWater
        ? b.river
          ? tr('Tylko nad wodą.')
          : tr('Tylko nad jeziorem albo morzem.')
        : b.deposit
          ? tr('Tylko na złożu: {co}.', {co: towarMalymi(b.deposit)})
          : null

const wez = (b: BuildingType): void => useTool({kind: 'budynek', type: b.id})
/** Do przycisku biletu mysz idzie przez inne kafle, więc kliknięta rzecz na bilet zostaje wybrana do następnego kliknięcia */
const przypiety = ref(false)
watch([() => pamiec.grupa, polka], () => (przypiety.value = false))
const najedz = (b: BuildingType): void => void (dotyk || przypiety.value || (pamiec.id = b.id))
function kliknij(b: BuildingType): void {
  pamiec.id = b.id
  przypiety.value = bezBiletu('budynek', b.id)
  if (!dotyk && wolno(b)) wez(b)
}
/** Wybrany jest na bilet, a biletu nie ma */
const naBilet = computed(() => !!wybrany.value && bezBiletu('budynek', wybrany.value.id))

const zapasy = computed(mojeTowary)
const dzialki = computed(() => tr('Działki: {n} z {z}', {n: ui.me?.plots ?? 0, z: plotLimit(poziom.value)}))
const etykieta = (b: BuildingType): string => {
  const co = {nazwa: msg(b.name), cena: kwota(cenaBudynku(b))}
  if (bezBiletu('budynek', b.id)) return tr('{nazwa}, {cena}, z biletem miesięcznym od poziomu {n}', {...co, n: b.level})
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
          :data-polka="i"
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
          <button type="button" :title="tr('Skąd to jest')" @click="pokazSkad(z.g)">
            <Rzecz :towar="z.g" :wys="34" />
            <span>{{ nazwaTowaru(z.g) }} <small>{{ skad(z.g) }}</small></span>
            <b class="liczba">{{ liczba(z.n) }}</b>
          </button>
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
            :class="{zamkniety: b.level > poziom, 'na-bilet': bezBiletu('budynek', b.id), w: b.id === wybrany?.id}"
            :aria-label="etykieta(b)"
            :data-start="b.id === wybrany?.id || undefined"
            :data-dom="b.id"
            @pointerenter="najedz(b)"
            @focus="najedz(b)"
            @click="kliknij(b)"
          >
            <span class="okno niebo"><Model :budynek="b.id" :szer="uklad.ciasno ? 104 : 150" :wys="uklad.ciasno ? 84 : 118" /></span>
            <ZnakBiletu v-if="zBiletem('budynek', b.id)" polka="budynek" :id="b.id" />
            <strong>{{ tr(b.name) }}</strong>
            <span v-if="b.materials" class="skrzynie" :aria-label="tr('Materiały zwiezione w {n}%', {n: zwiezione(b)})">
              <span v-for="m in materialy(b)" :key="m.g" :class="{brak: m.ma < m.trzeba}">
                <Rzecz :towar="m.g" :wys="26" />
                <i :style="{'--jest': m.ma / m.trzeba, '--kolor': GOODS[m.g].color}" />
              </span>
            </span>
            <span v-if="b.level > poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poziom {n}', {n: b.level}) }}</span>
            <span v-else class="cena liczba" :class="{drogi: cenaBudynku(b) > kasa}">{{ kwota(cenaBudynku(b)) }}</span>
          </button>
          <Mam co="budynki" :type="b.id" />
        </li>
      </ul>
    </section>

    <template v-if="pamiec.grupa !== 'sklad' && wybrany" #dol>
      <div class="opis" :class="{'z-modelem': naBilet}">
        <span v-if="naBilet" class="okaz niebo">
          <Model :budynek="wybrany.id" :szer="uklad.ciasno ? 96 : 150" :wys="uklad.ciasno ? 76 : 120" :opis="tr(wybrany.name)" />
        </span>
        <div class="slowa">
          <h3 v-if="!uklad.ciasno || naBilet">
            {{ tr(wybrany.name) }}
            <small v-if="wybrany.size > 1">{{ tr('{n} {n|pole|pola|pól} na {n}', {n: wybrany.size}) }}</small>
          </h3>
          <p class="daje">
            <Plakietka :typ="wybrany.id" />
            <span v-if="uklad.ciasno && !naBilet && wybrany.size > 1" class="bok">{{ wybrany.size }}×{{ wybrany.size }}</span>
            <span v-for="d in daje(wybrany)" :key="d" :class="{zysk: d === zarobek}">{{ d }}</span>
          </p>
          <ul v-if="wybrany.magazyn?.towary" class="bierze" :aria-label="tr('Co przyjmuje')">
            <li v-for="g in wybrany.magazyn.towary" :key="g" :title="nazwaTowaru(g)">
              <Rzecz :towar="g" :wys="uklad.lezy ? 24 : 30" :opis="nazwaTowaru(g)" />
            </li>
          </ul>
          <Dostawy v-if="dostawa && !naBilet" class="materialy" :wycena="dostawa.w" :liczy="!dostawa.pewna" :zdaniem="uklad.ciasno" />
          <template v-if="warunek(wybrany)">
            <p class="warunek">{{ warunek(wybrany) }}</p>
            <Zloze v-if="wybrany.deposit" :co="wybrany.deposit" />
          </template>
          <CoDaje v-if="!uklad.lezy || !wybrany.materials" :typ="wybrany.id" krotko />
          <p v-if="!uklad.ciasno && !wybrany.materials" class="zart">{{ tr(wybrany.joke) }} {{ wybrany.real && tr(wybrany.real) }}</p>
        </div>
        <ZBiletem
          v-if="zamiastCeny('budynek', wybrany.id)"
          class="bierz"
          :rzecz="wybrany.id"
          :cena="wybrany.price!"
          :poziom="wybrany.level"
        />
        <Bilet
          v-else
          class="bierz"
          data-krok="bierz-dom"
          :opis="uklad.ciasno ? tr(wybrany.name) : tr('Wskaż miejsce')"
          :cena="cenaBudynku(wybrany) + (dostawa?.w?.koszt ?? 0)"
          :poziom="wybrany.level"
          :powod="brakuje ? tr('brakuje materiałów') : undefined"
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

.katalog li {
  position: relative;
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

:is(.zamkniety, .na-bilet) strong {
  color: var(--szary);
}

:is(.zamkniety, .na-bilet:not(.w)) .okno {
  filter: grayscale(0.75);
  opacity: 0.6;
}

/* Każda skrzynia napełnia się tym, co już leży w składzie, a niepełna ma czerwone deski */
.skrzynie {
  display: flex;
  gap: 5px;
  padding: 0 10px;
}

.skrzynie > span {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 3px;
}

.skrzynie i {
  flex: 1;
  height: 11px;
  border: 2px solid var(--druk);
  background: linear-gradient(90deg, var(--kolor) calc(var(--jest) * 100%), var(--linia) 0);
}

.skrzynie .brak i {
  border-color: var(--czerwien-c);
}

/* Na telefonie obok obrazka zostawała z paska sama ramka, więc leży pod nim */
.ciasno .skrzynie > span {
  flex: 0 0 26px;
  flex-direction: column;
}

.ciasno .skrzynie i {
  flex: none;
  width: 100%;
  height: 8px;
}

.opis {
  display: grid;
  grid-template-columns: 1fr minmax(250px, 300px);
  gap: 8px 18px;
  align-items: center;
}

/* Rzecz na bilet ogląda się w pełnych kolorach, choć na półce jest szara */
.z-modelem {
  grid-template-columns: auto 1fr 360px;
}

.okaz {
  display: grid;
  place-items: end center;
  padding: 6px 4px 3px;
  border-radius: 11px;
  corner-shape: bevel;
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

.daje .zysk {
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

.bierze {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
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

.zapasy button {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 10px;
  padding: 9px 13px;
  border: 0;
  color: inherit;
  text-align: left;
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

.ciasno .z-modelem {
  grid-template-columns: auto 1fr;
}

.ciasno .z-modelem .bierz {
  grid-column: 1 / -1;
}

.ciasno .daje {
  gap: 2px 11px;
  font-size: 18px;
}

/* W poziomie każdy wiersz pod spodem zabiera kaflom miejsce, więc przy materiałach zostają same materiały */
.lezy .daje:has(+ .materialy) {
  display: none;
}

.lezy .bierz {
  min-height: 48px;
}
</style>
