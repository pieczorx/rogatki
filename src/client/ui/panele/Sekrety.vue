<script setup lang="ts">
import {computed, nextTick, onMounted, ref, useTemplateRef, watch} from 'vue'
import {DZIALY_SEKRETOW, type DzialSekretow, isSekret, SEKRET_IDS, type SekretId, sekretOf} from '../../../shared/sekrety/index.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import {DZIALY, ileZIlu, odkryteW} from '../sekrety/dzialy.ts'
import Obrazek from '../sekrety/Obrazek.vue'
import {ZNAKI_DZIALOW} from '../sekrety/obrazki.ts'
import Stempel from '../Stempel.vue'
import Tor from '../Tor.vue'

/** Dziennik sekretów: odkryte mają obrazek i opis, reszta tylko trop. Niczego więcej o niej stąd się nie wyczyta. */
const props = defineProps<{
  /** Ten sekret właśnie odkryto, więc dziennik otwiera się na jego stronie */
  id?: string | undefined
}>()

/** Karta otwarta sprzed aktualizacji może nie znać najnowszych sekretów, więc ich nie pokazuje */
const lista = computed(() => (ui.me?.sekrety ?? []).filter(isSekret))
const mam = computed(() => new Set<SekretId>(lista.value))
const ostatni = computed(() => SEKRET_IDS.find(s => s === props.id) ?? lista.value.at(-1))
const strona = ref<DzialSekretow>((ostatni.value && sekretOf(ostatni.value).dzial) ?? DZIALY[0]!.id)
const dzial = computed(() => DZIALY.find(d => d.id === strona.value) ?? DZIALY[0]!)
const tutaj = computed(() => odkryteW(dzial.value.sekrety, mam.value))
/** Odkryte na początku, od najnowszego; tropy zostają w swojej kolejności */
const kartki = computed(() => [
  ...lista.value.toReversed().filter(id => dzial.value.sekrety.includes(id)),
  ...dzial.value.sekrety.filter(id => !mam.value.has(id))
])

/** Na telefonie działy nie mieszczą się obok siebie, więc otwarty przesuwa się na środek */
const pasek = useTemplateRef('pasek')
const pokazDzial = (): void => pasek.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({block: 'nearest', inline: 'center'})
onMounted(pokazDzial)
watch(strona, async () => {
  await nextTick()
  pokazDzial()
})
</script>

<template>
  <Arkusz :tytul="tr('Dziennik sekretów')" :podtytul="tr('Odkryte: {ile}', {ile: ileZIlu(mam.size, SEKRET_IDS.length)})" szeroki>
    <template #gora>
      <div ref="pasek" class="zakladki" role="tablist" data-zakladki>
        <button
          v-for="d in DZIALY"
          :key="d.id"
          type="button"
          role="tab"
          :data-karta="d.id"
          :aria-selected="strona === d.id"
          :aria-label="`${tr(d.nazwa)}, ${ileZIlu(odkryteW(d.sekrety, mam), d.sekrety.length)}`"
          :title="tr(d.nazwa)"
          :data-start="strona === d.id || undefined"
          @click="strona = d.id"
        >
          <Ikona :znak="ZNAKI_DZIALOW[d.id]" />
          <span v-if="strona === d.id">{{ tr(d.nazwa) }}</span>
          <i class="ile" :style="{'--ile': odkryteW(d.sekrety, mam) / d.sekrety.length}" />
        </button>
      </div>
    </template>

    <section :key="strona" class="sekcja">
      <div class="naglowek">
        <Tor :ile="tutaj" :z="dzial.sekrety.length" :opis="tr(DZIALY_SEKRETOW[strona])" />
        <Stempel v-if="tutaj === dzial.sekrety.length" :napis="tr('Komplet')" maly />
        <b v-else class="liczba">{{ ileZIlu(tutaj, dzial.sekrety.length) }}</b>
      </div>
      <ul class="siatka">
        <li v-for="id in kartki" :key="id" class="kartka sciete" :class="{puste: !mam.has(id), nowa: id === props.id}">
          <template v-if="mam.has(id)">
            <span class="kadr"><Obrazek :id="id" :szer="176" :wys="112" /></span>
            <strong>{{ tr(sekretOf(id).nazwa) }}</strong>
            <p>{{ tr(sekretOf(id).opis) }}</p>
          </template>
          <template v-else>
            <span class="pytajnik" aria-hidden="true">?</span>
            <p :aria-label="tr('Nieodkryte. Trop: {trop}', {trop: tr(sekretOf(id).trop)})">{{ tr(sekretOf(id).trop) }}</p>
          </template>
        </li>
      </ul>
    </section>
  </Arkusz>
</template>

<style scoped>
.zakladki {
  --ikona: 22px;
  flex: none;
  padding: 0 12px;
}

.zakladki button {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-width: 46px;
  padding-inline: 10px;
}

/* Kreska pod znakiem mówi, ile z działu już jest, zanim się go otworzy */
.ile {
  position: absolute;
  right: 11px;
  bottom: 4px;
  left: 11px;
  height: 3px;
  background: linear-gradient(90deg, var(--zielen) calc(var(--ile) * 100%), rgb(27 35 56 / 0.16) 0);
}

[aria-selected='true'] .ile {
  background: linear-gradient(90deg, var(--zolty) calc(var(--ile) * 100%), rgb(255 255 255 / 0.25) 0);
}

.naglowek {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 34px;
  margin-bottom: 14px;
}

.naglowek .tor {
  flex: 1;
}

.naglowek b {
  font: 760 24px/1 var(--napis);
}

.siatka {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(178px, 1fr));
  gap: 12px;
  padding-bottom: 12px;
}

.kartka {
  --faza: 12px;
  display: grid;
  align-content: start;
  justify-items: center;
  gap: 5px;
  padding: 0 12px 13px;
  background: #fff;
  box-shadow: inset 0 -4px 0 var(--linia);
  text-align: center;
}

.kadr {
  display: grid;
  place-items: center;
  width: calc(100% + 24px);
  height: 124px;
  margin: 0 -12px 5px;
  overflow: hidden;
  background: linear-gradient(#bfe4f2, #e6f1de 78%);
}

.kartka strong {
  font: 750 22px/1 var(--napis);
}

.kartka p {
  color: var(--szary);
  font-size: 14.5px;
  line-height: 1.28;
  text-wrap: pretty;
}

.puste {
  align-content: center;
  min-height: 132px;
  padding-top: 12px;
  background: var(--papier-c);
  box-shadow: none;
}

.pytajnik {
  color: #b9ad92;
  font: 860 62px/0.86 var(--napis);
}

.nowa {
  animation: blysk 1.5s 0.35s ease-out backwards;
}

@keyframes blysk {
  0% {
    scale: 1.07;
    box-shadow:
      inset 0 -4px 0 var(--zolty-c),
      inset 0 0 0 5px var(--zolty);
  }
}

.ciasno .siatka {
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 10px;
}
</style>
