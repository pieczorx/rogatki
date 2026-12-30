<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef} from 'vue'
import {REFUND} from '../../../shared/balance.ts'
import {STOPS, stopTypeOf, wartosc} from '../../../shared/catalog/przystanki.ts'
import {statekType} from '../../../shared/catalog/statki.ts'
import {poSzynach} from '../../../shared/rail.ts'
import {GOODS, type Goods} from '../../../shared/catalog/types.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {dodatki, porownaj, wymiary} from '../../../shared/cechy-przystanku.ts'
import {DX, DY} from '../../../shared/geo.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import {NAME_LIMIT} from '../../../shared/nazwy.ts'
import {postoje} from '../../../shared/przystanki.ts'
import {hash} from '../../../shared/random.ts'
import type {Rozeznanie} from '../../../shared/miasta.ts'
import {farFromHull} from '../../../shared/zegluga.ts'
import {type Przebudowa, przebudowa} from '../../plany/przystanek.ts'
import {statekShape} from '../../render/statki/index.ts'
import {advice, granica, verdict} from '../../rozeznanie.ts'
import {stacjaPociagu} from '../../ahead.ts'
import {act, actions, openPanel, rzut, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Cechy from '../Cechy.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import Obraz from '../Obraz.vue'
import Pewne from '../Pewne.vue'
import Scena from '../Scena.vue'
import {klasyNa, kupCo, naSprzedaz} from '../lada.ts'
import {dworzec, przystanek, skrzynia} from '../sceny.ts'
import {dokad, nazwaCelu} from '../pamiec.ts'
import {kat, kwota, liczba, stanPojazdu} from '../slowa.ts'
import Wjazd from '../Wjazd.vue'

const props = defineProps<{id: number}>()

/** Dokąd odjeżdża się z tej strony peronu */
const STRONY = [
  tr('Na północ'),
  tr('Na północny wschód'),
  tr('Na wschód'),
  tr('Na południowy wschód'),
  tr('Na południe'),
  tr('Na południowy zachód'),
  tr('Na zachód'),
  tr('Na północny zachód')
] as const

const s = computed(() => world.stations.get(props.id))
const moja = computed(() => s.value?.owner === ui.me?.id)
/** Znajomy mógł pozwolić ruszać swoje rzeczy: wtedy da się przebudować i zburzyć, ale nie nazwać */
const moge = computed(() => !!s.value && world.moge(s.value.owner))
const rodzaj = computed(() => (s.value ? stopTypeOf(s.value) : null))
/** Każda strona peronu ma własne miejsce */
const perony = computed(() => (s.value ? postoje(world, s.value) : []))
const miejsce = computed(() => (rodzaj.value?.room ?? 0) * perony.value.length)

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
/** Ludzie stoją po tej stronie, z której odjedzie ich pojazd. Przy jednym torze jest tylko jedna kolejka. */
const kolejki = computed(() => {
  const dwie = perony.value.length > 1
  const ile = wszystkie.value ? Infinity : dwie ? 4 : 6
  return perony.value.map(({strona, dokad: d}) => {
    const ludzie = dwie ? czekaja.value.filter(w => (s.value!.naprzeciw?.includes(w.id) ? 1 : 0) === strona) : czekaja.value
    return {
      strona,
      naglowek: dwie && d !== null ? {kat: kat(DX[d], DY[d]), tekst: STRONY[d]!} : null,
      ile: ludzie.reduce((sum, w) => sum + w.n, 0),
      ludzie: ludzie.slice(0, ile),
      wiecej: Math.max(0, ludzie.length - ile)
    }
  })
})

const towary = computed(() =>
  (Object.entries(s.value?.cargo ?? {}) as [Goods, number][]).filter(([, n]) => n >= 1).map(([g, n]) => ({g, n, ...GOODS[g]}))
)
const pociagi = computed(() => [...world.trains.values()].filter(t => stacjaPociagu(t)?.id === props.id))
/** Statki widać tylko z bliska, a panel przelicza je razem z rozeznaniem */
const statki = computed(() => {
  const st = s.value
  if (st?.layer !== 'woda' || tik.value < 0) return []
  return [...world.statki.values()].flatMap(b => {
    const type = statekType(b.info.type)
    return !b.info.hauled && Math.abs(b.v) < 0.1 && farFromHull(type, b, st.x + 0.5, st.y + 0.5) < 1.4 ? [b.info] : []
  })
})
const wozy = computed(() => Object.values(s.value?.wozy ?? {}).reduce((sum, n) => sum + n, 0))

const zwrot = computed(() => {
  return rodzaj.value ? wartosc(rodzaj.value) * REFUND : 0
})

async function zburz(): Promise<void> {
  if (await act({t: 'zburz-stacje', id: props.id})) openPanel(null)
}

/** Przelicza się razem z rozeznaniem, bo sąsiad mógł przez ten czas zburzyć to, co przeszkadzało */
const tik = ref(0)
const zmiany = computed((): Przebudowa[] => {
  const st = s.value
  if (!st || !moge.value || tik.value < 0) return []
  return stopTypeOf(st)
    .into.map(id => przebudowa(st, STOPS.get(id)!))
    .toSorted((a, b) => (a.kind.level ?? 1) - (b.kind.level ?? 1) || a.cena - b.cena)
})
const czeka = ref(false)
async function przebuduj(to: string): Promise<void> {
  if (czeka.value) return
  czeka.value = true
  if (await act({t: 'ulepsz-stacje', id: props.id, to})) rzut.value = null
  czeka.value = false
}
function pokaz(z: Przebudowa): void {
  rzut.value = z.rzut
  const at = z.klopot?.at ?? s.value!
  actions.lookAt(at.x, at.y)
}
onBeforeUnmount(() => (rzut.value = null))

/** Pierwszy pojazd daje serwer, więc przed połączeniem dwóch przystanków nikogo nie wysyłamy do kasy */
const czekaNaDrezyne = computed(() => moja.value && s.value?.layer === 'rail' && !ui.me?.stats.linia)

/** To samo zdanie, które było widać przed budową, i jedna rada */
const r = shallowRef<Rozeznanie>()
let zegar = 0
async function rozeznaj(): Promise<void> {
  const st = s.value
  if (!st) return
  const wynik = await actions.act({t: 'rozeznanie', layer: st.layer, x: st.x, y: st.y})
  tik.value++
  if (wynik.ok) r.value = wynik.rozeznanie
}
onMounted(() => {
  void rozeznaj()
  zegar = window.setInterval(() => void rozeznaj(), 8000)
})
onBeforeUnmount(() => clearInterval(zegar))
const wyrok = computed(() => (r.value && s.value ? verdict(r.value, s.value.x, s.value.y) : null))
const ogranicza = computed(() => (r.value ? granica(r.value, miejsce.value, razem.value) : null))
const rada = computed(() => (moja.value && r.value && s.value ? advice(r.value, s.value.x, s.value.y) : null))
</script>

<template>
  <Arkusz
    v-if="s && rodzaj"
    :tytul="s.name"
    :podtytul="tr(rodzaj!.name)"
    :zmiana="moja ? NAME_LIMIT.stacja : undefined"
    :nazywane="{co: {co: 'stacja', level: s.level, served: s.served ?? 0}, dzieje: s}"
    @nazwij="(name, price, odmowa) => act({t: 'nazwij-stacje', id, name, price}, odmowa)"
  >
    <template #gora>
      <Scena
        :klucz="`stacja:${rodzaj!.id}:${ziarno}:${s.name}:${naPeronie}`"
        :ksztalt="kadr => dworzec(rodzaj!, ziarno, s!.name, naPeronie, kadr)"
      >
        <p
          class="ilu szklo liczba"
          :title="tr('Czeka {n}, zmieści się {z}', {n: razem, z: miejsce})"
          :aria-label="tr('Czeka {n} z {z} miejsc', {n: razem, z: miejsce})"
        >
          <Ikona znak="ludzie" /> <b>{{ liczba(razem) }}</b>/{{ liczba(miejsce) }}
          <template v-if="rodzaj.auta"> <Ikona znak="auto" /> <b>{{ liczba(wozy) }}</b>/{{ liczba(rodzaj.auta) }} </template>
        </p>
      </Scena>
    </template>

    <section class="sekcja">
      <template v-for="k in kolejki" :key="k.strona">
        <h4 v-if="k.naglowek" class="strona">
          <Ikona znak="strzalka" :style="{rotate: `${k.naglowek.kat}deg`}" /> {{ k.naglowek.tekst }}
          <span class="liczba">{{ liczba(k.ile) }}/{{ liczba(rodzaj.room) }}</span>
        </h4>
        <ul v-if="k.ludzie.length">
          <li v-for="w in k.ludzie" :key="w.id">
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
        <p v-else-if="k.naglowek" class="cicho pusto">{{ tr('Nikt tu teraz nie czeka.') }}</p>
        <button v-if="k.wiecej" type="button" class="guzik wiecej" @click="wszystkie = true">
          {{ tr('Pokaż jeszcze {n}', {n: k.wiecej}) }}
        </button>
      </template>
      <button v-if="wszystkie" type="button" class="guzik wiecej" @click="wszystkie = false">{{ tr('Pokaż mniej') }}</button>
      <p v-if="wyrok" class="wyrok" :class="{uwaga: !wyrok.good}"><Ikona :znak="wyrok.good ? 'ludzie' : 'dom'" /> {{ wyrok.text }}</p>
      <p v-if="ogranicza" class="wyrok"><Ikona znak="osoba" /> {{ ogranicza }}</p>
      <p v-if="rada" class="rada"><Ikona znak="dalej" /> {{ rada }}</p>
    </section>

    <section class="sekcja">
      <h3>{{ s.layer === 'woda' ? tr('Co umie ta przystań') : tr('Co umie ten przystanek') }}</h3>
      <Cechy :cechy="wymiary(rodzaj)" />
      <ul v-if="dodatki(rodzaj).length" class="umie">
        <li v-for="c in dodatki(rodzaj)" :key="c.id"><Ikona :znak="c.ikona" /> {{ say(c.tekst) }}</li>
      </ul>
      <p class="zart">{{ tr(rodzaj.joke) }}</p>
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
        <span class="cicho">{{ t.owner === ui.me?.id ? stanPojazdu(t.status, t.layer) : t.ownerName }}</span>
        <Ikona znak="dalej" class="maly" />
      </button>
    </section>

    <section v-if="statki.length" class="sekcja">
      <h3>{{ tr('Przy pomoście') }}</h3>
      <button v-for="b in statki" :key="b.id" type="button" class="wiersz" @click="openPanel({kind: 'statek', id: b.id})">
        <Obraz :klucz="`statek|${b.type}|${b.color}`" :ksztalt="() => statekShape(b.type, b.color)" :szer="84" :wys="46" widok="skos" />
        <span class="dokad">{{ b.name }}</span>
        <span class="cicho">{{ b.owner === ui.me?.id ? (b.kurs?.driver ? tr('W kursie') : tr('Bez kapitana')) : b.ownerName }}</span>
        <Ikona znak="dalej" class="maly" />
      </button>
    </section>

    <section v-if="moge" class="sekcja">
      <h3>{{ tr('Przebudowa') }} <small>{{ tr('ludzie i kursy zostają') }}</small></h3>
      <div v-for="z in zmiany" :key="z.kind.id" class="zmiana" @pointerenter="rzut = z.rzut" @pointerleave="rzut = null">
        <Bilet
          :opis="tr(z.kind.name)"
          :cena="z.cena"
          :poziom="z.kind.level ?? 1"
          :powod="z.klopot?.powod"
          :czeka="czeka"
          @kup="przebuduj(z.kind.id)"
        >
          <Obraz
            :klucz="`przystanek ${z.kind.id} ${ziarno}`"
            :ksztalt="() => przystanek(z.kind, ziarno)"
            widok="skos"
            :szer="112"
            :wys="78"
          />
        </Bilet>
        <p class="po">{{ tr(z.kind.po) }}</p>
        <Cechy :cechy="porownaj(rodzaj, z.kind)" />
        <p v-if="z.ziemia" class="cicho">{{ tr('W cenie jest ziemia za {ile:zl}, bo zajmie więcej miejsca.', {ile: z.ziemia}) }}</p>
        <button v-if="z.klopot && (z.kind.level ?? 1) <= (ui.me?.level ?? 1)" type="button" class="guzik gdzie" @click="pokaz(z)">
          <Ikona znak="oko" /> {{ tr('Pokaż, co przeszkadza') }}
        </button>
      </div>
      <p v-if="!zmiany.length">{{ tr('Tego nie da się już na nic przebudować.') }}</p>
      <Wjazd v-if="moja && poSzynach(s.layer)" class="wjazd" />
      <Pewne
        class="zburz"
        :opis="s.layer === 'woda' ? tr('Zburz przystań') : tr('Zburz przystanek')"
        :pytanie="moja ? tr('Zburz, wróci {cena}', {cena: kwota(zwrot)}) : tr('Zburz, właściciel dostanie {cena}', {cena: kwota(zwrot)})"
        ikona="burz"
        @tak="zburz"
      />
    </section>

    <template #dol>
      <p v-if="czekaNaDrezyne" class="gratis">{{ tr('Połącz torem dwa przystanki, a pierwsza drezyna przyjedzie sama i za darmo.') }}</p>
      <button type="button" class="guzik sklep" :class="{pelny: !czekaNaDrezyne}" data-start @click="openPanel(naSprzedaz(s))">
        <Ikona znak="sklep" /> {{ s.layer === 'rail' && klasyNa(s).includes('zespol') ? tr('Kup pociąg albo wagony') : kupCo(klasyNa(s)) }}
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

.strona {
  --ikona: 18px;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 9px;
  color: var(--granat);
  font: 760 21px/1 var(--napis);
}

.strona .liczba {
  margin-left: auto;
  color: var(--szary);
}

ul + .strona,
.pusto + .strona {
  margin-top: 18px;
}

.umie {
  --ikona: 19px;
  display: grid;
  gap: 8px;
  margin-top: 12px;
  line-height: 1.3;
}

.umie li {
  display: flex;
  gap: 9px;
}

.umie .ikona {
  flex: none;
  color: var(--granat);
}

.zart {
  margin-top: 12px;
  color: var(--szary);
  font-style: italic;
}

h3 small {
  color: var(--szary);
  font: 620 18px/1.05 var(--napis);
}

.zmiana {
  display: grid;
  gap: 9px;
  margin-top: 16px;
}

.zmiana + .zmiana {
  margin-top: 30px;
}

.po {
  font-size: 15.5px;
  line-height: 1.3;
}

.gdzie {
  --ikona: 20px;
  justify-self: start;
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
