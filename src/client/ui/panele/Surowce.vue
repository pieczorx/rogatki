<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch} from 'vue'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../../../shared/catalog/types.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import {pochodzenie} from '../../../shared/pochodzenie.ts'
import {PODRECZNY, type StanMagazynu} from '../../../shared/surowce.ts'
import {PROMIEN_TRAGARZA} from '../../../shared/transport.ts'
import {actions, openPanel, serverNow, ui, useTool} from '../../state.ts'
import {polaczenia} from '../../transport.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {mojePociagi, nazwaCelu} from '../pamiec.ts'
import Rzecz from '../Rzecz.vue'
import Skad from '../Skad.vue'
import {liczba} from '../slowa.ts'
import Dostawa from '../surowce/Dostawa.vue'
import KlopotZakladu from '../surowce/KlopotZakladu.vue'
import Miarka from '../surowce/Miarka.vue'
import Przepis from '../surowce/Przepis.vue'
import StanTowarow from '../surowce/StanTowarow.vue'
import Zamow from '../surowce/Zamow.vue'
import {
  doMnie,
  gdzieStoi,
  type Karta,
  mojeTowary,
  naszych,
  nazwaTowaru,
  pozycje,
  sledzSurowce,
  surowce,
  TOWARY,
  widok,
  zamawia
} from '../surowce.ts'

/** Co mam, gdzie to leży i co zrobić dalej: magazyny, zakłady i dostawy w drodze */
sledzSurowce()

const magazyny = computed(() => (surowce.value?.magazyny ?? []).toSorted((a, b) => doMnie(a) - doMnie(b)))
/** Najpierw to, co stoi: po to się tu zagląda */
const zaklady = computed(() =>
  (surowce.value?.zaklady ?? []).toSorted((a, b) => Number(!!b.klopot) - Number(!!a.klopot) || doMnie(a) - doMnie(b))
)
const dostawy = computed(() => (surowce.value?.dostawy ?? []).toSorted((a, b) => a.przyjazd - b.przyjazd))
const stoi = computed(() => zaklady.value.filter(z => z.klopot).length)

const KARTY = computed((): readonly {id: Karta; nazwa: string; ile: number; zle?: boolean}[] => [
  {id: 'magazyny', nazwa: tr('Magazyny'), ile: 0},
  {id: 'zaklady', nazwa: tr('Zakłady'), ile: stoi.value, zle: true},
  {id: 'dostawy', nazwa: tr('W drodze'), ile: dostawy.value.length},
  {id: 'skad', nazwa: tr('Skąd to jest'), ile: 0}
])

// --- Skąd to jest ---

const ROWNO: readonly (readonly [string, readonly Goods[]])[] = [
  [tr('Ze złóż'), TOWARY.filter(g => pochodzenie(g).zloze)],
  [tr('Z zakładów'), TOWARY.filter(g => pochodzenie(g).potrzeba.length || (pochodzenie(g).budynek && !pochodzenie(g).zloze))],
  [tr('Z dalekich krain'), TOWARY.filter(g => pochodzenie(g).kraina)]
]
const metryczka = useTemplateRef<HTMLElement>('metryczka')
/** Kafel leży nieraz dwa ekrany niżej, więc karta sama do siebie przewija */
function obejrzyj(g: Goods): void {
  widok.skad = g
  void nextTick(() => metryczka.value?.scrollIntoView({block: 'start', behavior: 'smooth'}))
}

const teraz = ref(serverNow())
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (teraz.value = serverNow()), 1000)))
onBeforeUnmount(() => {
  clearInterval(zegar)
  widok.zamow = null
})

// --- Wszystko razem ---

const razem = computed(mojeTowary)
const wybrany = ref<Goods | null>(null)
/** Gdzie leży wybrany towar i kto go potrzebuje */
const lezy = computed(() => {
  const g = wybrany.value
  if (!g) return []
  const podreczny = Math.floor(ui.me?.depot[g] ?? 0)
  return [
    ...(podreczny ? [{id: 0, nazwa: tr('Skład podręczny'), n: podreczny, m: null as StanMagazynu | null}] : []),
    ...magazyny.value.filter(m => naszych(m, g) >= 1).map(m => ({id: m.id, nazwa: tr(buildingType(m.type).name), n: naszych(m, g), m}))
  ]
})
const potrzebuje = computed(() => {
  const g = wybrany.value
  return g ? zaklady.value.filter(z => buildingType(z.type).needs?.includes(g)) : []
})

const podreczny = computed(() => pozycje(ui.me?.depot ?? {}).sort((a, b) => b.n - a.n))

// --- Zamawianie ---

const cel = computed(() => (widok.zamow ? magazyny.value.find(m => m.id === widok.zamow!.do) : undefined))
watch(cel, m => m && (widok.karta = 'magazyny'))

// --- Od czego zacząć ---

const pociagi = ref(0)
onMounted(async () => {
  for (const t of (await mojePociagi()) ?? []) if (t.cargo?.room) pociagi.value++
})
const mojeRampy = computed(() =>
  [...world.stations.values()].filter(
    s =>
      s.owner === ui.me?.id &&
      (s.layer === 'rail' || s.layer === 'woda') &&
      zaklady.value.some(z => Math.hypot(z.x - s.x, z.y - s.y) <= PROMIEN_TRAGARZA + buildingType(z.type).size)
  )
)
/** Z zakładu ktoś już wynosi towar. Dalekiego stąd nie widać, więc wierzymy mu, dopóki się nie skarży. */
const podlaczony = computed(() =>
  zaklady.value.some(z => (world.buildings.has(z.id) ? polaczenia(z.id).do.size > 0 : z.klopot?.rodzaj !== 'bez-przystanku'))
)
function doZakladu(): void {
  const z = zaklady.value[0]
  if (z) openPanel({kind: 'budynek', id: z.id})
}
const KROKI = computed(() => {
  const kroki = [
    {
      co: tr('Postaw kopalnię na złożu'),
      jest: zaklady.value.length > 0,
      ikona: 'zloze',
      run: () => openPanel({kind: 'budynki', grupa: 'wydobycie'})
    },
    {
      co: tr('Postaw przystanek do {n} pól od niej', {n: PROMIEN_TRAGARZA}),
      jest: mojeRampy.value.length > 0 || zaklady.value.some(z => z.klopot?.rodzaj !== 'bez-przystanku'),
      ikona: 'stacja',
      run: () => useTool({kind: 'stacja', layer: 'rail'})
    },
    {co: tr('W panelu kopalni naciśnij „Podłącz, co trzeba”'), jest: podlaczony.value, ikona: 'tragarz', run: doZakladu},
    {co: tr('Kup lokomotywę i wagony towarowe'), jest: pociagi.value > 0, ikona: 'pociag', run: () => kupPociag()},
    {
      co: tr('Postaw magazyn przy drugim przystanku'),
      jest: magazyny.value.length > 0,
      ikona: 'towary',
      run: () => openPanel({kind: 'budynki', grupa: 'magazyn'})
    }
  ]
  return kroki.map((k, i) => ({...k, teraz: !k.jest && kroki.slice(0, i).every(p => p.jest)}))
})
function kupPociag(): void {
  const s = mojeRampy.value[0] ?? [...world.stations.values()].find(one => one.owner === ui.me?.id && one.layer === 'rail')
  if (s) openPanel({kind: 'sklep', station: s.id})
  else openPanel({kind: 'pociagi'})
}
const zaczyna = computed(() => surowce.value !== null && !magazyny.value.length)

const pokaz = (p: {x: number; y: number}): void => actions.lookAt(p.x + 0.5, p.y + 0.5)
const wagon = vehicle('towarowy-es')
</script>

<template>
  <Arkusz :tytul="tr('Surowce')" :podtytul="tr('Towar noszą tragarze albo wozi taśma.')">
    <template #gora>
      <nav class="zakladki" data-zakladki role="tablist" :aria-label="tr('Surowce')">
        <button
          v-for="k in KARTY"
          :key="k.id"
          type="button"
          role="tab"
          :data-karta="k.id"
          :aria-selected="widok.karta === k.id"
          @click="((widok.karta = k.id), (widok.zamow = null))"
        >
          {{ k.nazwa }} <span v-if="k.ile" class="ile liczba" :class="{zle: k.zle}">{{ k.ile }}</span>
        </button>
      </nav>
    </template>

    <section v-if="widok.zamow && cel" class="sekcja">
      <h3>{{ tr('Zamów towar') }}</h3>
      <p class="odstep">{{ tr('Dokąd: {co}, {gdzie}', {co: tr(buildingType(cel.type).name), gdzie: cel.nazwa}) }}</p>
      <Zamow :m="cel" :goods="widok.zamow.goods" @koniec="((widok.zamow = null), (widok.karta = 'dostawy'))" />
      <button type="button" class="guzik wroc" @click="widok.zamow = null"><Ikona znak="wstecz" /> {{ tr('Wróć') }}</button>
    </section>

    <template v-else-if="widok.karta === 'magazyny'">
      <section v-if="razem.length" class="sekcja">
        <h3>{{ tr('Masz razem') }} <small v-if="!magazyny.length">{{ tr('w składzie podręcznym') }}</small></h3>
        <ul class="razem">
          <li v-for="t in razem" :key="t.g">
            <button type="button" :aria-pressed="wybrany === t.g" @click="wybrany = wybrany === t.g ? null : t.g">
              <Rzecz :towar="t.g" :wys="40" />
              <span>{{ nazwaTowaru(t.g) }} <b class="liczba">{{ liczba(t.n) }}</b></span>
            </button>
          </li>
        </ul>
        <div v-if="wybrany" class="gdzie">
          <h4>{{ tr(GOODS[wybrany].name) }}</h4>
          <ul>
            <li v-for="l in lezy" :key="l.id">
              <span>{{ l.nazwa }}</span> <b class="liczba">{{ liczba(l.n) }}</b>
              <button v-if="l.m" type="button" class="oko" :aria-label="tr('Pokaż: {co}', {co: l.nazwa})" @click="pokaz(l.m)">
                <Ikona znak="oko" />
              </button>
            </li>
          </ul>
          <p v-if="potrzebuje.length" class="cicho">
            {{ tr('Potrzebuje tego: {kto}.', {kto: potrzebuje.map(z => tr(buildingType(z.type).name)).join(', ')}) }}
          </p>
          <Skad :towar="wybrany" class="metryka" />
        </div>
      </section>

      <section v-if="zaczyna" class="sekcja">
        <h3>{{ tr('Własne surowce w pięciu krokach') }}</h3>
        <ol class="kroki">
          <li v-for="(k, i) in KROKI" :key="k.co" :class="{jest: k.jest, teraz: k.teraz}">
            <button type="button" :disabled="k.jest" :data-start="k.teraz || undefined" @click="k.run">
              <span class="nr liczba"><Ikona v-if="k.jest" znak="gotowe" /><template v-else>{{ i + 1 }}</template></span>
              <span class="co">{{ k.co }}</span>
              <Model v-if="k.ikona === 'pociag'" :pojazd="wagon" :szer="76" :wys="40" przytnij />
              <Ikona v-else :znak="k.ikona" class="znak" />
            </button>
          </li>
        </ol>
      </section>

      <section v-if="podreczny.length && magazyny.length" class="sekcja">
        <h3>{{ tr('Skład podręczny') }} <small>{{ tr('zawsze pod ręką') }}</small></h3>
        <ul class="podreczny">
          <li v-for="t in podreczny" :key="t.g">
            <Rzecz :towar="t.g" :wys="30" />
            <span class="nazwa">{{ nazwaTowaru(t.g) }}</span>
            <Miarka :ile="t.n" :miejsce="Math.max(PODRECZNY, t.n)" />
            <b class="liczba">{{ liczba(t.n) }}</b>
          </li>
        </ul>
      </section>

      <section v-for="m in magazyny" :key="m.id" class="sekcja magazyn">
        <button type="button" class="glowka" :title="tr('Pokaż budynek')" @click="openPanel({kind: 'budynek', id: m.id})">
          <span class="okno niebo"><Model :budynek="m.type" :szer="78" :wys="62" /></span>
          <span class="co">
            <strong>{{ tr(buildingType(m.type).name) }}</strong>
            <small>{{ gdzieStoi(m) }}</small>
          </span>
          <Ikona znak="dalej" />
        </button>
        <StanTowarow :m="m" moj />
        <p v-if="m.przystanki.length" class="cicho laczy">
          {{ tr('Podłączone przystanki: {kto}.', {kto: m.przystanki.map(nazwaCelu).join(', ')}) }}
        </p>
        <p v-if="m.klopot" class="uwaga laczy"><Ikona znak="krzyk" /> {{ say(m.klopot.powod) }}</p>
        <div class="rzad">
          <button v-if="zamawia(m)" type="button" class="guzik pelny" @click="widok.zamow = {do: m.id, goods: null}">
            <Ikona znak="towary" /> {{ tr('Zamów towar') }}
          </button>
          <button type="button" class="guzik" @click="pokaz(m)"><Ikona znak="oko" /> {{ tr('Pokaż') }}</button>
        </div>
      </section>
    </template>

    <template v-else-if="widok.karta === 'zaklady'">
      <section v-for="z in zaklady" :key="z.id" class="sekcja zaklad">
        <button type="button" class="glowka" :title="tr('Pokaż budynek')" @click="openPanel({kind: 'budynek', id: z.id})">
          <span class="okno niebo"><Model :budynek="z.type" :szer="78" :wys="62" /></span>
          <span class="co">
            <strong>{{ tr(buildingType(z.type).name) }}</strong>
            <small>{{ gdzieStoi(z) }}</small>
          </span>
          <Ikona znak="dalej" />
        </button>
        <Przepis :z="z" />
        <KlopotZakladu :z="z" class="powod" />
      </section>
      <section v-if="!zaklady.length" class="sekcja">
        <p class="odstep">{{ tr('Kopalnia sypie towar na plac, a huta i tartak robią z niego droższy.') }}</p>
        <button type="button" class="guzik pelny" data-start @click="openPanel({kind: 'budynki', grupa: 'wydobycie'})">
          <Ikona znak="zloze" /> {{ tr('Zobacz kopalnie') }}
        </button>
      </section>
    </template>

    <template v-else-if="widok.karta === 'skad'">
      <section ref="metryczka" class="sekcja">
        <Skad :towar="widok.skad ?? 'drewno'" />
      </section>
      <section v-for="[nazwa, towary] in ROWNO" :key="nazwa" class="sekcja">
        <h3>{{ nazwa }}</h3>
        <ul class="razem">
          <li v-for="g in towary" :key="g">
            <button type="button" :aria-pressed="(widok.skad ?? 'drewno') === g" @click="obejrzyj(g)">
              <Rzecz :towar="g" :wys="40" /> <span>{{ nazwaTowaru(g) }}</span>
            </button>
          </li>
        </ul>
      </section>
    </template>

    <template v-else>
      <section v-if="dostawy.length" class="sekcja">
        <ul>
          <Dostawa v-for="d in dostawy" :key="d.id" :d="d" :teraz="teraz" />
        </ul>
      </section>
      <section v-else class="sekcja">
        <p class="odstep">{{ tr('Nic teraz nie jedzie. Zamówiony towar ciężarówka przywozi prosto do magazynu.') }}</p>
        <button
          v-if="magazyny.some(zamawia)"
          type="button"
          class="guzik pelny"
          data-start
          @click="((widok.karta = 'magazyny'), (widok.zamow = {do: magazyny.find(zamawia)!.id, goods: null}))"
        >
          <Ikona znak="towary" /> {{ tr('Zamów towar') }}
        </button>
        <button v-else type="button" class="guzik pelny" data-start @click="openPanel({kind: 'budynki', grupa: 'magazyn'})">
          <Ikona znak="towary" /> {{ tr('Postaw magazyn') }}
        </button>
      </section>
    </template>
  </Arkusz>
</template>

<style scoped>
.zakladki {
  flex: none;
  padding: 0 8px;
}

.zakladki .ile {
  display: inline-grid;
  place-items: center;
  min-width: 22px;
  margin: -3px 0 -3px 3px;
  padding: 3px 6px 2px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--granat-j);
  color: #fff;
  font: 780 17px/1 var(--napis);
}

.zakladki .ile.zle {
  background: var(--czerwien-c);
}

.odstep {
  margin-bottom: 12px;
}

.wroc {
  margin-top: 16px;
}

.guzik {
  --ikona: 20px;
}

h3 small {
  color: var(--szary);
  font: 620 18px/1 var(--napis);
}

.razem {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
  gap: 7px;
}

.razem button {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 5px;
  min-height: 48px;
  padding: 5px 12px 4px 7px;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  font: 660 17px/1 var(--napis);
  text-align: left;
}

.razem b {
  display: block;
  margin-top: 2px;
  font-size: 22px;
  font-weight: 820;
}

.razem [aria-pressed='true'] {
  background: var(--granat);
  box-shadow: 0 3px 0 var(--granat-c);
  color: #fff;
}

.gdzie {
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: 11px;
  corner-shape: bevel;
  background: var(--papier-c);
}

.metryka {
  margin-top: 8px;
}

.gdzie li {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  font: 700 20px/1 var(--napis);
}

.gdzie li span {
  flex: 1;
}

.gdzie b {
  font-size: 23px;
}

h4 {
  margin: 0 0 2px;
  font: 760 22px/1 var(--napis);
}

.oko {
  --ikona: 21px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  background: none;
  color: var(--granat);
}

.podreczny li {
  display: grid;
  grid-template-columns: 30px minmax(80px, 1fr) 1.3fr 54px;
  align-items: center;
  gap: 10px;
  min-height: 38px;
  font: 700 20px/1 var(--napis);
}

.podreczny b {
  font-size: 22px;
  text-align: right;
}

.glowka {
  --ikona: 16px;
  display: flex;
  align-items: center;
  gap: 13px;
  width: 100%;
  margin-bottom: 6px;
  padding: 0;
  border: 0;
  background: none;
  text-align: left;
}

.glowka .ikona {
  color: var(--szary);
}

.okno {
  display: grid;
  flex: none;
  place-items: end center;
  overflow: hidden;
  width: 84px;
  height: 66px;
  border-radius: 10px;
  corner-shape: bevel;
}

.co {
  flex: 1;
  min-width: 0;
}

.glowka strong {
  display: block;
  font: 760 25px/1 var(--napis);
}

.glowka small {
  display: block;
  margin-top: 4px;
  color: var(--szary);
  font: 620 18px/1.05 var(--napis);
}

.laczy {
  margin: 6px 0 12px;
}

.powod {
  margin-top: 10px;
}

.kroki li + li {
  margin-top: 9px;
}

.kroki button {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 58px;
  padding: 7px 14px 7px 10px;
  border: 0;
  border-radius: 11px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  color: var(--druk);
  font: 720 22px/1.05 var(--napis);
  text-align: left;
}

/* Żółte jest tylko to, co zrobić teraz */
.kroki .teraz button {
  background: var(--zolty);
  box-shadow: 0 4px 0 var(--zolty-c);
}

.kroki .jest button {
  background: transparent;
  box-shadow: none;
  color: var(--szary);
}

.nr {
  --ikona: 18px;
  display: grid;
  flex: none;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  corner-shape: bevel;
  background: var(--granat);
  color: #fff;
  font: 820 22px/1 var(--napis);
}

.jest .nr {
  background: var(--zielen-c);
}

.znak {
  --ikona: 28px;
}
</style>
