<script setup lang="ts">
import {computed, ref} from 'vue'
import {PAGE_IDS, PAGES, type PageId, pageStamps, STAMP_IDS, type StampId, stampOf} from '../../../shared/album.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {FISH_IDS, type FishId, fishOf} from '../../../shared/fish.ts'
import {msg, tr} from '../../../shared/i18n/tlumacz.ts'
import {SEKRET_IDS} from '../../../shared/sekrety/index.ts'
import {type TitleId, TITLE_IDS, titleOf} from '../../../shared/titles.ts'
import {bag, pictureOf} from '../../party.ts'
import {act, openPanel, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Bryla from '../Bryla.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {ileZIlu} from '../sekrety/dzialy.ts'
import Skarb from '../Skarb.vue'
import Stempel from '../Stempel.vue'
import Tor from '../Tor.vue'
import {STRONY, SYLWETKI} from './sylwetki.ts'

/** Album: zdjęcia wklejone na strony, a w pustych miejscach sylwetka i słowo, gdzie szukać */
type Zakladka = PageId | 'ryby' | 'tytuly'
const strona = ref<Zakladka>('pociagi')

const mam = computed(() => new Set<StampId>(bag().album))
const stemple = computed(() => (strona.value === 'ryby' || strona.value === 'tytuly' ? [] : pageStamps(strona.value)))
const ileNa = (p: PageId): number => pageStamps(p).filter(id => mam.value.has(id)).length
const nagroda = computed(() => (strona.value === 'ryby' || strona.value === 'tytuly' ? null : PAGES[strona.value]))
const pelna = computed(() => strona.value !== 'ryby' && strona.value !== 'tytuly' && bag().pages.includes(strona.value))

const WODY = {rzeka: tr('rzeka'), jezioro: tr('jezioro'), morze: tr('morze')}
const PORY = {wiosna: tr('wiosną'), lato: tr('latem'), jesien: tr('jesienią'), zima: tr('zimą')}
const okazy = computed(() => bag().fish)
const podpowiedz = (id: FishId): string => {
  const f = fishOf(id)
  if (f.junk) return tr('Samo się znajdzie')
  const pory = f.seasons ? f.seasons.map(s => PORY[s]).join(', ') : ''
  const kiedy = f.day ? (f.day.includes('dzien') ? '' : f.day.includes('zmierzch') ? tr('o zmierzchu') : tr('nocą')) : ''
  return [f.water.length > 2 ? tr('wszędzie') : f.water.map(w => WODY[w]).join(', '), pory, kiedy].filter(Boolean).join(', ')
}

const tytuly = computed(() =>
  TITLE_IDS.map(id => ({id, ...titleOf(id), jest: Math.floor(ui.me?.stats?.[titleOf(id).stat] ?? 0), mam: bag().titles.includes(id)})).sort(
    (a, b) => Number(b.mam) - Number(a.mam) || b.jest / b.count - a.jest / a.count
  )
)
const noszony = computed(() => ui.me?.title ?? null)
const zaloz = (id: TitleId): void => void act({t: 'tytul', title: noszony.value === id ? null : id})
</script>

<template>
  <Arkusz :tytul="tr('Album')" :podtytul="tr('{n} z {z} zdjęć', {n: mam.size, z: STAMP_IDS.length})" szeroki>
    <template #gora>
      <div class="zakladki" role="tablist" data-zakladki>
        <button
          v-for="p in PAGE_IDS"
          :key="p"
          type="button"
          role="tab"
          :data-karta="p"
          :aria-selected="strona === p"
          :data-start="strona === p || undefined"
          @click="strona = p"
        >
          <Ikona :znak="STRONY[p]" /> <span>{{ tr(PAGES[p].name) }}</span> <small class="liczba"
            >{{ ileNa(p) }}/{{ pageStamps(p).length }}</small
          >
        </button>
        <button type="button" role="tab" data-karta="ryby" :aria-selected="strona === 'ryby'" @click="strona = 'ryby'">
          <Ikona znak="ryba" /> <span>{{ tr('Ryby') }}</span> <small class="liczba"
            >{{ Object.keys(okazy).length }}/{{ FISH_IDS.length }}</small
          >
        </button>
        <button type="button" role="tab" data-karta="tytuly" :aria-selected="strona === 'tytuly'" @click="strona = 'tytuly'">
          <Ikona znak="ranking" /> <span>{{ tr('Tytuły') }}</span> <small class="liczba"
            >{{ bag().titles.length }}/{{ TITLE_IDS.length }}</small
          >
        </button>
      </div>
    </template>

    <section v-if="nagroda" class="sekcja">
      <ul class="siatka">
        <li
          v-for="(id, i) in stemple"
          :key="id"
          class="fotka"
          :class="[`p${i % 4}`, {puste: !mam.has(id)}]"
          :tabindex="mam.has(id) ? undefined : 0"
        >
          <span class="kadr">
            <img v-if="mam.has(id) && pictureOf(id)" :src="pictureOf(id)" :alt="tr(stampOf(id).name)" />
            <template v-else>
              <Model
                v-if="SYLWETKI[id]?.pojazd"
                :pojazd="vehicle(SYLWETKI[id]!.pojazd!)"
                :szer="112"
                :wys="58"
                przytnij
                :class="{cien: !mam.has(id)}"
              />
              <Model
                v-else-if="SYLWETKI[id]?.budynek"
                :budynek="SYLWETKI[id]!.budynek"
                :szer="100"
                :wys="76"
                :class="{cien: !mam.has(id)}"
              />
              <Ikona v-else :znak="SYLWETKI[id]?.znak ?? 'aparat'" :class="{cien: !mam.has(id)}" />
            </template>
          </span>
          <strong>{{ tr(stampOf(id).name) }}</strong>
          <span v-if="!mam.has(id)" class="gdzie">{{ tr(stampOf(id).hint) }}</span>
        </li>
      </ul>
      <div class="za-strone">
        <Tor :ile="ileNa(strona as PageId)" :z="stemple.length" :opis="tr(nagroda.name)" />
        <Stempel v-if="pelna" :napis="tr('Komplet')" maly />
        <b v-else class="liczba">{{ tr('{ile:zl} za komplet', {ile: nagroda.reward}) }}</b>
      </div>
    </section>

    <section v-else-if="strona === 'ryby'" class="sekcja">
      <ul class="siatka ryby">
        <li v-for="id in FISH_IDS" :key="id" class="ryba" :class="{puste: !okazy[id]}">
          <Skarb :ryba="id" :szer="132" :wys="70" :cien="!okazy[id]" />
          <strong>{{ okazy[id] ? tr(fishOf(id).name) : '?' }}</strong>
          <span v-if="okazy[id]" class="liczba okaz">{{ okazy[id] }} cm</span>
          <span v-else class="gdzie">{{ podpowiedz(id) }}</span>
        </li>
      </ul>
    </section>

    <section v-else class="sekcja">
      <ul class="tytuly">
        <li v-for="t in tytuly" :key="t.id" class="wiersz" :class="{puste: !t.mam}">
          <div class="kto">
            <strong>{{ tr(t.name) }}</strong>
            <Tor v-if="!t.mam" :ile="t.jest" :z="t.count" :opis="tr(t.what)" />
            <span class="cicho liczba">{{ t.mam ? tr(t.what) : tr('{co}: {n} z {z}', {co: msg(t.what), n: t.jest, z: t.count}) }}</span>
          </div>
          <button v-if="t.mam" type="button" class="guzik" :class="{pelny: noszony !== t.id}" @click="zaloz(t.id)">
            {{ noszony === t.id ? tr('Zdejmij') : tr('Noś') }}
          </button>
        </li>
      </ul>
    </section>
    <template #dol>
      <button type="button" class="do-sekretow" @click="openPanel({kind: 'sekrety'})">
        <Bryla znak="sekrety" :wys="34" />
        <strong>{{ tr('Dziennik sekretów') }}</strong>
        <span class="liczba">{{ ileZIlu(ui.me?.sekrety.length ?? 0, SEKRET_IDS.length) }}</span>
        <Ikona znak="dalej" />
      </button>
    </template>
  </Arkusz>
</template>

<style scoped>
.zakladki {
  --ikona: 19px;
  flex: none;
  padding: 0 12px;
}

.zakladki button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

small {
  font: 640 15px/1 var(--napis);
  opacity: 0.8;
}

/* Licznik tylko na otwartej stronie, bo inaczej osiem zakładek nie mieści się w rzędzie */
[aria-selected='false'] small {
  display: none;
}

.siatka {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(142px, 1fr));
  gap: 18px 16px;
  padding: 6px 2px 8px;
}

.fotka {
  display: grid;
  align-content: start;
  gap: 5px;
  align-self: start;
  padding: 7px 7px 10px;
  background: #fff;
  box-shadow: 0 6px 12px -5px rgb(27 35 56 / 0.45);
  text-align: center;
  rotate: -1.1deg;
}

.p1 {
  rotate: 0.9deg;
}

.p2 {
  rotate: -0.4deg;
}

.p3 {
  rotate: 1.4deg;
}

.kadr {
  --ikona: 56px;
  display: grid;
  place-items: center;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: linear-gradient(#bfe4f2, #e2f0dc 62%, #b9cf86 0);
}

.kadr img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.fotka.puste {
  background: transparent;
  box-shadow: inset 0 0 0 2px var(--linia);
  rotate: none;
}

.puste .kadr {
  background: var(--papier-c);
}

.cien {
  opacity: 0.24;
  filter: brightness(0);
}

.fotka strong,
.ryba strong {
  font: 730 20px/1 var(--napis);
}

.puste strong {
  color: var(--szary);
}

.gdzie {
  color: var(--szary);
  font-size: 14px;
  line-height: 1.2;
}

.za-strone {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 14px;
}

.za-strone .tor {
  flex: 1;
}

.za-strone b {
  font: 760 22px/1 var(--napis);
}

.ryby {
  gap: 10px;
}

.ryba {
  --faza: 10px;
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 3px;
  padding: 8px 8px 10px;
  border-radius: var(--faza);
  corner-shape: bevel;
  background: #dff0f6;
  text-align: center;
}

.ryba.puste {
  background: var(--papier-c);
}

.okaz {
  font: 780 22px/1 var(--napis);
}

.tytuly .wiersz {
  min-height: 62px;
}

.kto {
  display: grid;
  flex: 1;
  gap: 4px;
  min-width: 0;
}

.kto strong {
  font: 750 23px/1 var(--napis);
}

.do-sekretow {
  --ikona: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 44px;
  margin: -6px 0;
  padding: 0 4px;
  border: 0;
  background: none;
  color: var(--druk);
  text-align: left;
}

.do-sekretow strong {
  flex: 1;
  font: 750 22px/1 var(--napis);
}

.do-sekretow .liczba {
  color: var(--szary);
  font: 720 20px/1 var(--napis);
}

.ciasno .siatka {
  grid-template-columns: repeat(auto-fill, minmax(118px, 1fr));
  gap: 14px 10px;
}
</style>
