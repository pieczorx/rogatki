<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef} from 'vue'
import {MAX_STATION_LEVEL, REFUND, stationCost, stationRoom} from '../../../shared/balance.ts'
import {GOODS, type Goods} from '../../../shared/catalog/types.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {NAME_LIMIT} from '../../../shared/nazwy.ts'
import {hash} from '../../../shared/random.ts'
import {Shape} from '../../render/kit.ts'
import {stationShape} from '../../render/models/index.ts'
import type {Rozeznanie} from '../../../shared/miasta.ts'
import {advice, verdict} from '../../rozeznanie.ts'
import {act, actions, openPanel, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import Obraz from '../Obraz.vue'
import Pewne from '../Pewne.vue'
import Scena from '../Scena.vue'
import {dworzec, skrzynia} from '../sceny.ts'
import {dokad, nazwaCelu, stacjaPociagu} from '../pamiec.ts'
import {kat, kwota, liczba, STATUS} from '../slowa.ts'
import Wjazd from '../Wjazd.vue'

const props = defineProps<{id: number}>()

const s = computed(() => world.stations.get(props.id))
const moja = computed(() => s.value?.owner === ui.me?.id)
const miejsce = computed(() => stationRoom(s.value?.level ?? 1))

/** Kto czeka i dokąd chce: najpierw najwięksi, bo o nich się zarabia */
const czekaja = computed(() => {
  const st = s.value
  if (!st) return []
  return st.waiting
    .map(([id, n]) => {
      const t = dokad(id)
      return {
        id,
        n,
        t,
        nazwa: nazwaCelu(id),
        kat: t ? kat(t.x - st.x, t.y - st.y) : 0,
        daleko: t ? Math.round(Math.hypot(t.x - st.x, t.y - st.y)) : 0
      }
    })
    .filter(w => w.n > 0)
    .sort((a, b) => b.n - a.n)
})
const razem = computed(() => czekaja.value.reduce((sum, w) => sum + w.n, 0))
/** Na obrazku stoi tylu, ilu się zmieści. Co parę osób, bo każdy nowy pasażer to nowe zdjęcie. */
const naPeronie = computed(() => (razem.value < 6 ? razem.value : Math.min(26, Math.round(razem.value / 5) * 5)))
/** Ten sam wariant budynku, który stoi w świecie */
const ziarno = computed(() => hash(s.value?.x ?? 0, s.value?.y ?? 0, 3))
const wszystkie = ref(false)
const widoczne = computed(() => (wszystkie.value ? czekaja.value : czekaja.value.slice(0, 6)))

const towary = computed(() =>
  (Object.entries(s.value?.cargo ?? {}) as [Goods, number][]).filter(([, n]) => n >= 1).map(([g, n]) => ({g, n, ...GOODS[g]}))
)
const pociagi = computed(() => [...world.trains.values()].filter(t => stacjaPociagu(t)?.id === props.id))

const zwrot = computed(() => {
  let worth = 0
  for (let l = 1; l <= (s.value?.level ?? 0); l++) worth += stationCost(l)
  return worth * REFUND
})

async function zburz(): Promise<void> {
  if (await act({t: 'zburz-stacje', id: props.id})) openPanel(null)
}

/** Pierwszy pojazd daje serwer, więc przed połączeniem dwóch przystanków nikogo nie wysyłamy do kasy */
const czekaNaDrezyne = computed(() => moja.value && s.value?.layer === 'rail' && !ui.me?.stats.linia)

/** To samo zdanie, które było widać przed budową, i jedna rada */
const r = shallowRef<Rozeznanie>()
let zegar = 0
async function rozeznaj(): Promise<void> {
  const st = s.value
  if (!st) return
  const wynik = await actions.act({t: 'rozeznanie', layer: st.layer, x: st.x, y: st.y})
  if (wynik.ok) r.value = wynik.rozeznanie
}
onMounted(() => {
  void rozeznaj()
  zegar = window.setInterval(() => void rozeznaj(), 8000)
})
onBeforeUnmount(() => clearInterval(zegar))
const wyrok = computed(() => (r.value && s.value ? verdict(r.value, s.value.x, s.value.y) : null))
const rada = computed(() => (moja.value && r.value && s.value ? advice(r.value, s.value.x, s.value.y) : null))
</script>

<template>
  <Arkusz
    v-if="s"
    :tytul="s.name"
    :podtytul="
      s.layer === 'tram'
        ? tr('Przystanek tramwajowy poziomu {n}', {n: s.level})
        : s.level < MAX_STATION_LEVEL
          ? tr('Przystanek poziomu {n}', {n: s.level})
          : tr('Dworzec')
    "
    :zmiana="moja ? NAME_LIMIT.stacja : undefined"
    :nazywane="{co: {co: 'stacja', level: s.level, served: s.served ?? 0}, dzieje: s}"
    @nazwij="(name, price, odmowa) => act({t: 'nazwij-stacje', id, name, price}, odmowa)"
  >
    <template #gora>
      <Scena
        :klucz="`stacja:${s.layer}${s.level}:${ziarno}:${s.name}:${naPeronie}`"
        :ksztalt="kadr => dworzec(s!.level, s!.layer, ziarno, s!.name, naPeronie, kadr)"
      >
        <p
          class="ilu szklo liczba"
          :title="tr('Czeka {n}, zmieści się {z}', {n: razem, z: miejsce})"
          :aria-label="tr('Czeka {n} z {z} miejsc', {n: razem, z: miejsce})"
        >
          <Ikona znak="ludzie" /> <b>{{ liczba(razem) }}</b>/{{ liczba(miejsce) }}
        </p>
      </Scena>
    </template>

    <section class="sekcja">
      <ul v-if="czekaja.length">
        <li v-for="w in widoczne" :key="w.id">
          <button
            type="button"
            class="drogowskaz"
            :disabled="!w.t"
            :title="w.id < 0 ? tr('Turyści do: {nazwa}', {nazwa: w.nazwa}) : tr('Pokaż {nazwa}', {nazwa: w.nazwa})"
            :style="{'--czesc': w.n / czekaja[0]!.n}"
            @click="w.t && actions.lookAt(w.t.x, w.t.y)"
          >
            <Ikona znak="strzalka" :style="{rotate: `${w.kat}deg`}" />
            <span class="dokad">{{ w.nazwa }}</span>
            <b class="liczba">{{ liczba(w.n) }}</b>
            <Ikona :znak="w.id < 0 ? 'aparat' : 'osoba'" class="maly" />
          </button>
        </li>
      </ul>
      <p v-if="wyrok" class="wyrok" :class="{uwaga: !wyrok.good}"><Ikona :znak="wyrok.good ? 'ludzie' : 'dom'" /> {{ wyrok.text }}</p>
      <p v-if="rada" class="rada"><Ikona znak="dalej" /> {{ rada }}</p>
      <button v-if="czekaja.length > 6" type="button" class="guzik wiecej" @click="wszystkie = !wszystkie">
        {{ wszystkie ? tr('Pokaż mniej') : tr('Pokaż jeszcze {n}', {n: czekaja.length - 6}) }}
      </button>
    </section>

    <section v-if="towary.length" class="sekcja">
      <h3>{{ tr('Na rampie') }}</h3>
      <ul class="towary">
        <li v-for="t in towary" :key="t.g">
          <Obraz :klucz="`towar:${t.color}`" :ksztalt="() => skrzynia(t.color)" :szer="38" :wys="36" /> {{ tr(t.name) }}
          <b class="liczba">{{ liczba(t.n) }}</b>
        </li>
      </ul>
    </section>

    <section v-if="pociagi.length" class="sekcja">
      <h3>{{ tr('Przy peronie') }}</h3>
      <button v-for="t in pociagi" :key="t.id" type="button" class="wiersz" @click="openPanel({kind: 'pociag', id: t.id})">
        <Model :pojazd="vehicle(t.cars[0]!.type)" :malowanie="t.cars[0]!.paint" :szer="84" :wys="38" przytnij />
        <span class="dokad">{{ tr(t.name) }}</span>
        <span class="cicho">{{ t.owner === ui.me?.id ? tr(STATUS[t.status].tekst) : t.ownerName }}</span>
        <Ikona znak="dalej" class="maly" />
      </button>
    </section>

    <section v-if="moja" class="sekcja">
      <h3>{{ tr('Rozbudowa') }}</h3>
      <template v-if="s.level < MAX_STATION_LEVEL">
        <Bilet
          class="wyzej"
          :opis="tr('Poziom {n}', {n: s.level + 1})"
          :cena="stationCost(s.level + 1)"
          @kup="act({t: 'ulepsz-stacje', id})"
        >
          <Obraz
            :klucz="`dworzec:${s.layer}${s.level + 1}:${ziarno}`"
            :ksztalt="() => new Shape().add(stationShape(s!.level + 1, s!.layer, ziarno), 0, 0, 0, Math.PI)"
            widok="skos"
            :szer="112"
            :wys="78"
          />
        </Bilet>
        <p class="cicho">
          {{ tr('Zmieści {n} {n|osobę|osoby|osób}, a pociąg może stanąć dalej od peronu.', {n: stationRoom(s.level + 1)}) }}
        </p>
      </template>
      <p v-else>{{ tr('Większego dworca w tym świecie nie ma.') }}</p>
      <Wjazd class="wjazd" />
      <Pewne
        class="zburz"
        :opis="tr('Zburz przystanek')"
        :pytanie="tr('Zburz, wróci {cena}', {cena: kwota(zwrot)})"
        ikona="burz"
        @tak="zburz"
      />
    </section>

    <template #dol>
      <p v-if="czekaNaDrezyne" class="gratis">{{ tr('Połącz torem dwa przystanki, a pierwsza drezyna przyjedzie sama i za darmo.') }}</p>
      <button
        type="button"
        class="guzik sklep"
        :class="{pelny: !czekaNaDrezyne}"
        data-start
        @click="openPanel({kind: 'sklep', station: id})"
      >
        <Ikona znak="sklep" /> {{ s.layer === 'tram' ? tr('Kup tramwaj') : tr('Kup pociąg albo wagony') }}
      </button>
    </template>
  </Arkusz>
</template>

<style scoped>
.wyrok,
.rada {
  --ikona: 19px;
  display: flex;
  gap: 9px;
  margin-top: 12px;
  line-height: 1.3;
}

.wyrok .ikona,
.rada .ikona {
  flex: none;
  margin-top: 1px;
}

.rada {
  color: var(--zielen-c);
  font-weight: 620;
}

.wyrok:first-child {
  margin-top: 0;
}

.ilu {
  --faza: 10px;
  --ikona: 20px;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 14px 5px 11px;
  font: 660 21px/1 var(--napis);
}

.ilu .ikona {
  margin-right: 3px;
}

.ilu b {
  font-size: 30px;
  font-weight: 830;
}

/* Kierunkowskaz z ostrzem po prawej. Wypełnienie mówi, dokąd chce najwięcej osób. */
.drogowskaz {
  --ikona: 19px;
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 50px;
  padding: 6px 28px 6px 13px;
  border: 0;
  border-radius: 8px 25px 25px 8px;
  corner-shape: bevel;
  background: linear-gradient(90deg, #cfdcf0 calc(var(--czesc) * 100%), #fff 0);
  box-shadow: 0 4px 0 #b3bfd4;
  color: var(--granat);
  font: 760 24px/1 var(--napis);
  text-align: left;
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.12s;
}

li + li > .drogowskaz {
  margin-top: 9px;
}

.drogowskaz:hover:not(:disabled) {
  translate: 5px 0;
}

.drogowskaz:active:not(:disabled) {
  translate: 5px 3px;
  box-shadow: 0 1px 0 #b3bfd4;
}

.dokad {
  flex: 1;
  min-width: 0;
}

.drogowskaz b {
  font-size: 28px;
  font-weight: 830;
}

.maly {
  --ikona: 14px;
  margin-left: -6px;
}

.wiersz {
  --ikona: 20px;
  font: 720 22px/1 var(--napis);
}

.wiersz .cicho {
  font: 640 18px/1 var(--napis);
}

.wiersz .maly {
  margin: 0;
}

.wiersz > .ikona {
  color: var(--granat);
}

.wiecej {
  margin-top: 12px;
}

.towary {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 20px;
  font: 700 21px/1 var(--napis);
}

.towary li {
  display: flex;
  align-items: center;
  gap: 7px;
}

.towary b {
  font-size: 26px;
}

.wyzej {
  margin-top: 16px;
}

.cicho {
  margin-top: 10px;
}

.wjazd {
  margin-top: 18px;
}

.zburz {
  margin-top: 12px;
}

.sklep {
  --ikona: 24px;
  width: 100%;
  min-height: 56px;
  font-size: 25px;
}

.gratis {
  margin-bottom: 10px;
  font-weight: 550;
}
</style>
