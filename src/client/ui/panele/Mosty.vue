<script setup lang="ts">
import {computed, onMounted, ref, shallowRef} from 'vue'
import {BRIDGE_LIST, type BridgeType, bridgeCost, type Carry, reaches, WIDEST} from '../../../shared/catalog/mosty.ts'
import {cenaWiaduktu, WIADUKT_LIST, type WiaduktType} from '../../../shared/catalog/wiadukty.ts'
import {type Msg, say, tr} from '../../../shared/i18n/tlumacz.ts'
import {bezBiletu, oBilecieZ, zBiletem} from '../../bilet.ts'
import {przymierz} from '../../plany/wiadukt.ts'
import {bridgePicture} from '../../render/models/mosty/index.ts'
import {wiaduktModel} from '../../render/models/wiadukty.ts'
import type {StatekInfo} from '../../../shared/protocol.ts'
import {act, type BuildTool, type Nad, type Span, ui, useTool} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import Obraz from '../Obraz.vue'
import PrzeswitMostu from '../PrzeswitMostu.vue'
import {kwota} from '../slowa.ts'
import ZnakBiletu from '../ZnakBiletu.vue'

const props = defineProps<{
  karta?: Carry | 'wiadukt'
  /** Rzeka, na której utknęła trasa */
  span?: Span
  /** Przeszkoda, nad którą ma stanąć wiadukt */
  nad?: Nad
  who?: Carry
  back?: BuildTool
}>()

const KTO: readonly {id: Carry; ikona: string; nazwa: string}[] = [
  {id: 'pieszo', ikona: 'osoba', nazwa: tr('Pieszo')},
  {id: 'auto', ikona: 'auto', nazwa: tr('Auto', undefined, 'most')},
  {id: 'pociag', ikona: 'pociag', nazwa: tr('Pociąg', undefined, 'most')}
]
/** Dłuższy most na obrazku byłby cienką kreską */
const NA_OBRAZKU = 18

/** Statki gracza z całego świata: most ma ich nie zagrodzić */
const flota = shallowRef<readonly StatekInfo[]>([])
onMounted(async () => {
  if (ui.me?.stats.statki) flota.value = (await act({t: 'statki'}))?.statki?.filter(s => s.sunk === undefined) ?? []
})

const kto = ref<Carry | 'wiadukt' | null>(props.karta ?? props.who ?? null)
const poziom = computed(() => ui.me?.level ?? 1)
const kasa = computed(() => ui.me?.money ?? 0)
const siega = (b: BridgeType): boolean => !props.span || reaches(b, props.span.n)
const dlugosc = (b: BridgeType): number => Math.min(b.max, Math.max(b.min, props.span?.n ?? 3))
const cena = (b: BridgeType): number => bridgeCost(b, dlugosc(b))
const obraz = (b: BridgeType): number => Math.min(dlugosc(b), NA_OBRAZKU)
/** Miejsce na pasku zasięgu, w procentach. Pierwiastek, bo między jednym a trzema polami różnica jest większa niż między 30 a 32. */
const naPasku = (n: number): number => (Math.sqrt(n) / Math.sqrt(WIDEST)) * 100

const lista = computed(() =>
  BRIDGE_LIST.filter(b => siega(b) && (kto.value === null || (kto.value !== 'wiadukt' && b.carries.includes(kto.value)))).toSorted(
    (a, b) => a.level - b.level || cena(a) - cena(b)
  )
)
const ktory = (b: BridgeType): string => {
  const nazwy = KTO.filter(k => b.carries.includes(k.id)).map(k => k.nazwa.toLowerCase())
  return nazwy.length ? tr('Utrzyma: {kto}', {kto: nazwy.join(', ')}) : tr('Nie utrzyma nikogo')
}

interface Wiersz {
  w: WiaduktType
  n: number
  cena: number
  /** Dlaczego nie stanie akurat tutaj */
  nie: Msg | null
}
/** Bez wybranego miejsca liczy się najkrótszy, a z miejscem ten, który sięgnie na drugą stronę przeszkody */
const wiadukty = computed((): Wiersz[] =>
  WIADUKT_LIST.map(w => {
    const n = 2 * w.rampa + 1
    if (!props.nad || w.level > poziom.value) return {w, n, cena: cenaWiaduktu(w, n), nie: null}
    const p = przymierz(w, props.nad)
    return {w, n: p.w.n, cena: cenaWiaduktu(w, p.w.n), nie: p.error}
  })
)
const obrazWiaduktu = (w: WiaduktType): number => 2 * w.rampa + Math.min(w.max, 4)
</script>

<template>
  <Arkusz
    :tytul="tr('Mosty i wiadukty')"
    :podtytul="
      kto === 'wiadukt'
        ? tr('Najpierw wiadukt, a potem po nim tor, droga albo chodnik')
        : span
          ? tr('Woda na {n} {n|pole|pola|pól}: te sięgną', {n: span.n})
          : tr('Wybierz, a potem wskaż wodę')
    "
  >
    <template #gora>
      <nav class="zakladki" data-zakladki role="tablist" :aria-label="tr('Kto ma przejechać')">
        <button type="button" role="tab" :aria-selected="kto === null" @click="kto = null">{{ tr('Wszystkie') }}</button>
        <button
          v-for="k in KTO"
          :key="k.id"
          type="button"
          role="tab"
          class="sama"
          :data-karta="k.id"
          :aria-selected="kto === k.id"
          :aria-label="k.nazwa"
          :title="k.nazwa"
          @click="kto = k.id"
        >
          <Ikona :znak="k.ikona" />
        </button>
        <button type="button" role="tab" data-karta="wiadukt" :aria-selected="kto === 'wiadukt'" @click="kto = 'wiadukt'">
          <Ikona znak="wiadukt" /> {{ tr('Wiadukty') }}
        </button>
      </nav>
    </template>
    <section v-if="kto === 'wiadukt'" class="sekcja">
      <ul>
        <li v-for="{w, n, cena: ile, nie} in wiadukty" :key="w.id">
          <button
            type="button"
            class="wiersz"
            :class="{zamkniety: w.level > poziom}"
            :disabled="w.level > poziom || (nad !== undefined && ile > kasa)"
            data-start
            @click="useTool({kind: 'wiadukt', type: w.id, nad, back})"
          >
            <Obraz :klucz="`wiadukt ${w.id}`" :ksztalt="() => wiaduktModel(w.id, obrazWiaduktu(w), [])" :szer="396" :wys="110" />
            <span class="opis">
              <strong>{{ tr(w.name) }}</strong>
              <span class="dane">
                <span class="kto" role="img" :aria-label="tr('Utrzyma: {kto}', {kto: tr('każdego')})">
                  <Ikona v-for="k in KTO" :key="k.id" :znak="k.ikona" />
                </span>
                <span class="zasieg">
                  <span class="liczba">{{ tr('przęsło do {n} {n|pola|pól|pól}, rampy po {r}', {n: w.max, r: w.rampa}) }}</span>
                </span>
              </span>
            </span>
            <span v-if="w.level > poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poz. {n}', {n: w.level}) }}</span>
            <span v-else class="cena liczba" :class="{drogi: nad && ile > kasa}">
              {{ nad ? kwota(ile) : tr('od {cena}', {cena: kwota(ile)}) }}
              <small v-if="nad && ile > kasa" class="brak">{{ tr('brakuje {n}', {n: Math.round(ile - kasa)}) }}</small>
              <small v-else-if="nad">{{ tr('{n} {n|pole|pola|pól}', {n}) }}</small>
            </span>
            <em v-if="nie" class="brak">{{ tr('Tutaj się nie zmieści.') }} {{ say(nie) }}</em>
            <em v-else>{{ tr(w.joke) }}</em>
          </button>
        </li>
      </ul>
    </section>
    <section v-else class="sekcja">
      <p v-if="!lista.length" class="uwaga"><Ikona znak="woda" /> {{ tr('Nic nie sięgnie. Gdzieś jest węziej.') }}</p>
      <ul>
        <li v-for="b in lista" :key="b.id">
          <button
            type="button"
            class="wiersz"
            :class="{zamkniety: b.level > poziom || bezBiletu('most', b.id)}"
            :disabled="b.level > poziom || (span !== undefined && cena(b) > kasa)"
            data-start
            @click="bezBiletu('most', b.id) ? oBilecieZ(`most:${b.id}`) : useTool({kind: 'most', type: b.id, span, back})"
          >
            <ZnakBiletu v-if="zBiletem('most', b.id)" polka="most" :id="b.id" />
            <Obraz :klucz="`most ${b.id} ${obraz(b)}`" :ksztalt="() => bridgePicture(b.id, obraz(b))" :szer="396" :wys="150" />
            <span class="opis">
              <strong>{{ tr(b.name) }}</strong>
              <span class="dane">
                <span class="kto" role="img" :aria-label="ktory(b)">
                  <Ikona v-for="k in KTO" :key="k.id" :znak="k.ikona" :class="{nie: !b.carries.includes(k.id)}" />
                </span>
                <span class="zasieg" role="img" :aria-label="tr('Sięga od {min} do {max} pól', {min: b.min, max: b.max})">
                  <span class="pasek">
                    <i :style="{left: `${naPasku(b.min - 1)}%`, right: `${100 - naPasku(b.max)}%`}" />
                    <b v-if="span" :style="{left: `${naPasku(span.n - 0.5)}%`}" />
                  </span>
                  <span class="liczba">{{ tr('{a}–{b} {b|pole|pola|pól}', {a: b.min, b: b.max}) }}</span>
                </span>
              </span>
            </span>
            <span v-if="b.level > poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poz. {n}', {n: b.level}) }}</span>
            <span v-else class="cena liczba" :class="{drogi: span && cena(b) > kasa}">
              {{ span ? kwota(cena(b)) : tr('od {cena}', {cena: kwota(bridgeCost(b, b.min))}) }}
              <small v-if="span && cena(b) > kasa" class="brak">{{ tr('brakuje {n}', {n: Math.round(cena(b) - kasa)}) }}</small>
            </span>
            <PrzeswitMostu class="podspodem" :most="b" :n="dlugosc(b)" :statki="flota" />
            <em>{{ tr(b.joke) }}</em>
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

/* Z podpisami przy każdej ikonie wiadukty uciekałyby za brzeg panelu */
.zakladki .sama {
  --ikona: 26px;
  flex: 0 1 62px;
}

/* Most jest długi i niski, więc obrazek idzie na całą szerokość */
.wiersz {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 4px 12px;
  margin: 0 -8px;
  width: calc(100% + 16px);
  padding: 6px 8px 14px;
}

li:last-child .wiersz {
  border: 0;
}

.obraz {
  grid-column: 1 / -1;
  justify-self: center;
  height: auto !important;
}

.opis {
  display: grid;
  gap: 7px;
  min-width: 0;
}

strong {
  font: 760 25px/0.95 var(--napis);
}

.dane {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 16px;
}

.kto {
  --ikona: 24px;
  display: flex;
  gap: 7px;
  color: var(--granat);
}

.kto .nie {
  color: var(--linia);
}

.zasieg {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--szary);
  font: 650 17px/1 var(--napis);
}

.pasek {
  position: relative;
  width: 96px;
  height: 12px;
  border-radius: 3px;
  background: var(--papier-c);
  box-shadow: inset 0 0 0 1.5px var(--linia);
}

.pasek i {
  position: absolute;
  top: 0;
  bottom: 0;
  border-radius: 3px;
  background: #4fa9c4;
}

.pasek b {
  position: absolute;
  top: -4px;
  bottom: -4px;
  width: 4px;
  margin-left: -2px;
  border-radius: 2px;
  background: var(--zolty-c);
  box-shadow: 0 0 0 1.5px var(--papier);
}

.podspodem {
  grid-column: 1 / -1;
  margin: 3px 0;
}

em {
  grid-column: 1 / -1;
  color: var(--szary);
  font: 450 15px/1.25 var(--tekst);
}

.cena {
  display: grid;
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
  font: 600 16px/1 var(--napis);
}

.cena .brak,
em.brak {
  color: var(--czerwien-c);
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

.zamkniety .obraz {
  opacity: 0.45;
  filter: grayscale(0.7);
}
</style>
