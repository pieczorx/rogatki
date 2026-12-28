<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {canUse, HIRE_COST, REFUND, TOOL_LEVEL} from '../../../shared/balance.ts'
import {UPGRADES, upgradePrice, type UpgradeType} from '../../../shared/catalog/upgrades.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import {NAME_LIMIT} from '../../../shared/nazwy.ts'
import type {CarInfo, Reach, ReachStop, TrainSummary} from '../../../shared/protocol.ts'
import {carFills} from '../../../shared/zapelnienie.ts'
import {act, actions, openPanel, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {dokad, miejscePociagu, mojeMiejsce, mojePociagi, nazwaCelu, przyPociagu, stacjaPociagu, znaneStacje} from '../pamiec.ts'
import Pewne from '../Pewne.vue'
import {sklepik} from '../sklepik.ts'
import {kwota, STATUS} from '../slowa.ts'
import Stempel from '../Stempel.vue'
import Zapelnienie from '../Zapelnienie.vue'
import MapaKursu from './MapaKursu.vue'

const props = defineProps<{id: number}>()

type Tab = 'sklad' | 'kurs' | 'warsztat' | 'lakier'
const tab = ref<Tab>('sklad')
const TABS: readonly (readonly [Tab, string])[] = [
  ['sklad', tr('Skład', undefined, 'pociągu')],
  ['kurs', tr('Kurs')],
  ['warsztat', tr('Warsztat')],
  ['lakier', tr('Lakier')]
]

const t = computed(() => world.trains.get(props.id))
/** Pociąg z daleka znamy tylko z listy: bez składu, za to z położeniem i zarobkiem */
const spis = ref<TrainSummary>()
const tyk = ref(0)
let zegar = 0
async function odswiez(): Promise<void> {
  spis.value = (await mojePociagi())?.find(s => s.id === props.id) ?? spis.value
}
onMounted(() => {
  void odswiez()
  zegar = window.setInterval(() => ++tyk.value % 5 === 0 && void odswiez(), 1000)
})
onBeforeUnmount(() => {
  clearInterval(zegar)
  clearTimeout(pisanie)
})

const moj = computed(() => (t.value ? t.value.owner === ui.me?.id : !!spis.value))
const stacja = computed(() => {
  void tyk.value
  return t.value ? stacjaPociagu(t.value) : null
})
const status = computed(() => t.value?.status ?? spis.value?.status ?? 'postoj')
const opisStanu = computed(() => {
  const s = STATUS[status.value]
  const nastepna = t.value?.driver?.kind === 'maszynista' ? t.value.stops[t.value.next] : undefined
  const cel = nastepna === undefined ? undefined : nazwaCelu(-nastepna)
  if (status.value === 'jazda' && cel) return tr('Jedzie do: {cel}', {cel})
  if (stacja.value && s.ton === 'stoi') return tr('Stoi: {stacja}', {stacja: stacja.value.name})
  return tr(s.tekst)
})
const ludzie = computed(() => (t.value?.passengers ?? []).toSorted((a, b) => b[1] - a[1]))
const ludzi = computed(() => ludzie.value.reduce((s, p) => s + p[1], 0))
const zaplaca = computed(() => new Map(t.value?.due))

// --- Skład ---

const wybrany = ref(0)
const wagony = computed(() => {
  const pelne = t.value ? carFills(t.value) : []
  return (t.value?.cars ?? []).map((c, i) => ({c, i, v: vehicle(c.type), ...pelne[i]!}))
})
const wagon = computed(() => wagony.value[Math.min(wybrany.value, wagony.value.length - 1)])
const uciag = computed(() => wagony.value[0]?.v.pull ?? 0)
const doczepione = computed(() => Math.max(0, wagony.value.length - 1))
const opisSkladu = computed(() => {
  const seats = t.value?.seats
  const siedza = seats ? tr('Jedzie {n} {n|osoba|osoby|osób}, miejsc jest {z}.', {n: ludzi.value, z: seats}) : tr('Bez miejsc dla ludzi.')
  if (!uciag.value) return siedza
  return `${siedza} ${tr('Doczepione {n} z {z} {z|wagonu|wagonów|wagonów}.', {n: doczepione.value, z: uciag.value})}`
})

const wartosc = (c: CarInfo): number => {
  const cena = vehicle(c.type).price
  return (
    (cena +
      (c.upgrades ?? []).reduce(
        (s, u) =>
          s +
          upgradePrice(
            UPGRADES.find(x => x.id === u)!,
            cena
          ),
        0
      )) *
    REFUND
  )
}
const zaCalosc = computed(() => wagony.value.reduce((s, w) => s + wartosc(w.c), 0))

function poWagon(): void {
  if (!stacja.value) return
  sklepik.pociag = props.id
  openPanel({kind: 'sklep', station: stacja.value.id})
}
async function odczep(): Promise<void> {
  const i = wagon.value?.i
  if (i && (await act({t: 'odczep-wagon', train: props.id, index: i}))) wybrany.value = i - 1
}
async function sprzedaj(): Promise<void> {
  if (await act({t: 'sprzedaj-pociag', train: props.id})) openPanel(null)
}

// --- Kurs ---

const maszynista = computed(() => (t.value?.driver?.kind === 'maszynista' ? t.value.driver.name : null))
const przystanki = ref<number[] | null>(null)
const kurs = computed(() => przystanki.value ?? t.value?.stops ?? [])
const dostepne = computed(() => {
  const warstwa = t.value?.layer ?? spis.value?.layer
  const tu = mojeMiejsce()
  return [...znaneStacje().values()]
    .filter(s => s.layer === warstwa)
    .map(s => ({...s, d: Math.hypot(s.x - tu.x, s.y - tu.y)}))
    .sort((a, b) => a.d - b.d)
})
/** Dokąd naprawdę da się dojechać i wrócić; liczy to serwer tym samym kodem, którym szuka drogi maszynista */
const zasieg = ref<Reach | null>(null)
let pytanie = 0
async function zbadaj(): Promise<void> {
  if (tab.value !== 'kurs' || !moj.value || !t.value) return
  const nr = ++pytanie
  // Cicho, bo to odświeżanie w tle: odmowę zobaczy się przy zatrudnianiu
  const wynik = await zapytaj('')
  if (nr === pytanie && wynik) zasieg.value = wynik
}
/** Długi kurs serwer sprawdza na raty, żeby nie zatrzymać gry innym, więc pyta się go do skutku */
async function zapytaj(name: string): Promise<Reach | null> {
  const stops = [...kurs.value]
  for (let raz = 0; raz < 30; raz++) {
    const wynik = await actions.act({t: 'zasieg', train: props.id, stops, ...(name && {name})})
    if (!wynik.ok || !wynik.reach) return null
    if (!wynik.reach.pending) return wynik.reach
    await new Promise(dalej => setTimeout(dalej, 60))
    if (stops.join() !== kurs.value.join()) return null
  }
  return null
}
watch([tab, () => kurs.value.join()], () => void zbadaj())

const szukane = ref('')
const znalezione = ref<ReachStop[] | null>(null)
let pisanie = 0
watch(szukane, napis => {
  clearTimeout(pisanie)
  if (!napis.trim()) {
    znalezione.value = null
    return
  }
  // Dopiero gdy palce na chwilę staną, bo każde pytanie to szukanie drogi
  pisanie = window.setTimeout(async () => {
    const wynik = await zapytaj(napis)
    if (napis === szukane.value) znalezione.value = wynik?.stops ?? []
  }, 300)
})
watch(tyk, n => n % 6 === 0 && void zbadaj())
const naMapie = computed(() =>
  kurs.value.flatMap(id => {
    const s = dokad(-id)
    return s ? [{id, name: s.name, x: s.x, y: s.y}] : []
  })
)
const gdziePociag = computed(() => {
  void tyk.value
  return miejscePociagu(props.id)
})
const nazwaStacji = (id: number): string => nazwaCelu(-id)
function dodaj(id: number): void {
  if (kurs.value.at(-1) !== id && kurs.value.length < 12) przystanki.value = [...kurs.value, id]
  szukane.value = ''
}
const usun = (i: number): number[] => (przystanki.value = kurs.value.filter((_, k) => k !== i))
const zmieniony = computed(() => przystanki.value !== null && przystanki.value.join() !== (t.value?.stops ?? []).join())
async function zatrudnij(): Promise<void> {
  if (await act({t: 'zatrudnij', train: props.id, stops: [...kurs.value]})) przystanki.value = null
}
const mozeZatrudnic = computed(() => canUse('maszynista', ui.me?.level ?? 1))

const najblizsze = computed(() => dostepne.value.filter(s => s.id !== stacja.value?.id).slice(0, 4))

// --- Warsztat i lakier ---

const ma = (u: UpgradeType): boolean => wagony.value[0]?.c.upgrades?.includes(u.id) ?? false
const cenaUlepszenia = (u: UpgradeType): number => {
  const caly = u.id === 'fotele' || u.id === 'klima'
  return upgradePrice(
    u,
    wagony.value.reduce((s, w, i) => (i === 0 || caly ? s + w.v.price : s), 0)
  )
}

const KOLORY: readonly (readonly [string, string])[] = [
  ['#f3f1ec', tr('kość słoniowa')],
  ['#c9ccce', tr('szary')],
  ['#1d1d20', tr('czarny')],
  ['#c8202d', tr('czerwony')],
  ['#f08019', tr('pomarańczowy')],
  ['#f6c915', tr('żółty')],
  ['#2e8b3d', tr('zielony')],
  ['#3c6b3f', tr('oliwkowy')],
  ['#1c5fa8', tr('niebieski')],
  ['#14284b', tr('granatowy')],
  ['#7a3b6b', tr('śliwkowy')],
  ['#f0a9a0', tr('łososiowy')]
]
const barwy = computed(() => {
  const w = wagon.value
  return w ? (w.c.paint ?? {body: w.v.look.colors.body, accent: w.v.look.colors.accent}) : {body: '', accent: ''}
})
const maluj = (paint: {body: string; accent: string} | null): unknown =>
  wagon.value && act({t: 'maluj', train: props.id, index: wagon.value.i, paint})

function pokaz(): void {
  const at = miejscePociagu(props.id) ?? spis.value
  if (at) actions.lookAt(at.x, at.y)
}
const blisko = computed(() => {
  void tyk.value
  return !!t.value && przyPociagu(t.value)
})
const wSrodku = computed(() => ui.me?.riding === props.id)
</script>

<template>
  <Arkusz
    v-if="t || spis"
    :tytul="tr(t?.name ?? spis!.name)"
    :podtytul="opisStanu"
    :zmiana="moj ? NAME_LIMIT.pociag : undefined"
    :nazywane="{co: {co: 'pociag'}, dzieje: {}}"
    @nazwij="(name, price, odmowa) => act({t: 'nazwij-pociag', train: id, name, price}, odmowa)"
  >
    <template v-if="t" #gora>
      <div class="szyny niebo" role="group" :aria-label="tr('Skład pociągu')">
        <button
          v-for="w in wagony"
          :key="w.i"
          type="button"
          :aria-pressed="wagon?.i === w.i"
          :aria-label="`${w.i + 1}. ${tr(w.v.name)}`"
          @click="wybrany = w.i"
        >
          <Zapelnienie v-if="w.seats" :ile="w.people" :miejsc="w.seats" maly />
          <Zapelnienie v-else-if="w.v.cargo" :ile="w.c.load?.amount ?? 0" :miejsc="w.v.cargo" towar maly />
          <Model :pojazd="w.v" :malowanie="w.c.paint" :ludzie="w.seats ? w.people / w.seats : 0" widok="bok" :skala="72" :wys="74" />
        </button>
        <button
          v-if="moj && doczepione < uciag"
          type="button"
          class="nowy"
          :disabled="!stacja"
          :aria-label="tr('Dodaj wagon')"
          @click="poWagon"
        >
          <Ikona znak="plus" />
        </button>
      </div>
      <nav v-if="moj" class="zakladki" data-zakladki role="tablist" :aria-label="tr('Pociąg')">
        <button v-for="[k, nazwa] in TABS" :key="k" type="button" role="tab" :aria-selected="tab === k" @click="tab = k">
          {{ nazwa }}
        </button>
      </nav>
    </template>

    <!-- Obcy albo daleki pociąg: tylko to, co wiadomo -->
    <section v-if="!t" class="sekcja">
      <p>{{ tr('Jest za daleko, żeby zajrzeć do środka. Zarobił {cena}.', {cena: kwota(spis!.earned)}) }}</p>
      <div class="rzad">
        <button type="button" class="guzik" data-start @click="pokaz"><Ikona znak="oko" /> {{ tr('Pokaż, gdzie jest') }}</button>
      </div>
    </section>

    <template v-else-if="tab === 'sklad' || !moj">
      <section class="sekcja">
        <h3>{{ wagon && tr(wagon.v.name) }} <span class="cicho">{{ wagon?.v.model && tr(wagon.v.model) }}</span></h3>
        <Zapelnienie v-if="t.seats" class="calosc" :ile="ludzi" :miejsc="t.seats" slowo />
        <p class="stan">{{ opisSkladu }}</p>
        <ul v-if="ludzie.length" class="dokad">
          <li v-for="[miasto, n] in ludzie.slice(0, 5)" :key="miasto">
            {{ nazwaCelu(miasto) }} <b class="liczba">{{ n }}</b>
            <small v-if="zaplaca.get(miasto)" class="liczba">{{ tr('ok. {cena}', {cena: kwota(zaplaca.get(miasto)!)}) }}</small>
          </li>
        </ul>
      </section>
      <section v-if="moj && (uciag || wagon?.i || !stacja)" class="sekcja">
        <p v-if="!stacja" class="uwaga odstep">
          <Ikona znak="stacja" /> {{ tr('Wagony i warsztat działają tylko na stacji, na postoju.') }}
        </p>
        <div class="rzad">
          <button v-if="uciag" type="button" class="guzik pelny" data-start :disabled="!stacja || doczepione >= uciag" @click="poWagon">
            <Ikona znak="plus" /> {{ tr('Dodaj wagon') }}
          </button>
          <Pewne
            v-if="wagon?.i"
            :key="wagon.i"
            :opis="tr('Odczep ten wagon')"
            :pytanie="tr('Sprzedaj za {cena}', {cena: kwota(wartosc(wagon.c))})"
            ikona="minus"
            :disabled="!stacja"
            @tak="odczep"
          />
        </div>
      </section>
      <section v-if="moj && (!stacja || STATUS[status].ton === 'zle')" class="sekcja">
        <h3>{{ tr('Pociąg utknął?') }}</h3>
        <p v-if="najblizsze.length" class="cicho odstep">{{ tr('Laweta zawiezie go na stację. Pasażerowie wysiądą.') }}</p>
        <p v-else class="cicho">{{ tr('Laweta potrzebuje innej stacji, a żadnej nie znasz.') }}</p>
        <div class="rzad">
          <button v-for="s in najblizsze" :key="s.id" type="button" class="guzik" @click="act({t: 'przywolaj', train: id, station: s.id})">
            <Ikona znak="laweta" /> {{ nazwaStacji(s.id) }}
          </button>
        </div>
      </section>
      <section v-if="moj" class="sekcja">
        <div class="rzad">
          <button type="button" class="guzik" @click="pokaz"><Ikona znak="oko" /> {{ tr('Pokaż') }}</button>
          <button v-if="!wSrodku && !maszynista" type="button" class="guzik" :disabled="!blisko" @click="act({t: 'wsiadz', train: id})">
            <Ikona znak="wsiadz" /> {{ blisko ? tr('Wsiądź', undefined, 'pociąg') : tr('Podejdź, żeby wsiąść') }}
          </button>
          <Pewne
            :opis="tr('Sprzedaj')"
            :pytanie="tr('Sprzedaj za {cena}', {cena: kwota(zaCalosc)})"
            ikona="sklep"
            :disabled="!stacja"
            @tak="sprzedaj"
          />
        </div>
      </section>
    </template>

    <template v-else-if="tab === 'kurs'">
      <section class="sekcja">
        <h3>{{ maszynista ? tr('Prowadzi {kto}', {kto: maszynista}) : tr('Kto ma prowadzić?') }}</h3>
        <ol v-if="kurs.length" class="linia">
          <li v-for="(s, i) in kurs" :key="`${i}-${s}`" :class="{teraz: !przystanki && i === t.next}">
            <span>{{ nazwaStacji(s) }}</span>
            <button type="button" :aria-label="tr('Usuń przystanek {nazwa}', {nazwa: nazwaStacji(s)})" @click="usun(i)">
              <Ikona znak="zamknij" />
            </button>
          </li>
        </ol>
        <p v-else>{{ tr('Wskaż po kolei stacje, a maszynista będzie jeździł między nimi w kółko.') }}</p>
        <Bilet
          v-if="!maszynista"
          class="bilet"
          :opis="tr('Zatrudnij')"
          :cena="HIRE_COST"
          :poziom="TOOL_LEVEL.maszynista"
          :powod="kurs.length < 2 ? tr('wybierz jeszcze {n}', {n: 2 - kurs.length}) : wSrodku ? tr('najpierw wysiądź') : undefined"
          @kup="zatrudnij"
        />
        <div v-else class="rzad bilet">
          <button v-if="zmieniony" type="button" class="guzik pelny" :disabled="kurs.length < 2" @click="zatrudnij">
            <Ikona znak="gotowe" /> {{ tr('Zapisz kurs') }}
          </button>
          <button v-if="zmieniony" type="button" class="guzik" @click="przystanki = null">{{ tr('Cofnij zmiany') }}</button>
          <Pewne
            v-else
            :opis="tr('Zwolnij', undefined, 'maszynistę')"
            :pytanie="tr('Zwolnij: {kto}', {kto: maszynista})"
            ikona="wysiadz"
            @tak="act({t: 'zwolnij', train: id})"
          />
        </div>
      </section>
      <section v-if="mozeZatrudnic" class="sekcja">
        <h3>{{ tr('Dokąd dojedzie') }}</h3>
        <p v-if="!zasieg" class="cicho">{{ tr('Sprawdzamy tory…') }}</p>
        <template v-else>
          <div v-if="zasieg.why" class="odstep">
            <p class="uwaga"><Ikona znak="narzedzia" /> {{ say(zasieg.why.text) }}</p>
            <button type="button" class="guzik miejsce" @click="actions.lookAt(zasieg.why.x + 0.5, zasieg.why.y + 0.5)">
              <Ikona znak="oko" /> {{ tr('Pokaż to miejsce') }}
            </button>
          </div>
          <MapaKursu :stacje="zasieg.stops" :kurs="naMapie" :pociag="gdziePociag" :urwane="zasieg.why" @wybierz="dodaj" />
          <template v-if="zasieg.more || szukane">
            <p class="cicho">{{ tr('Lista pokazuje tylko najbliższe stacje. Dalszą wpisz z nazwy.') }}</p>
            <input
              v-model="szukane"
              class="pole odstep"
              maxlength="40"
              :placeholder="tr('Nazwa stacji')"
              :aria-label="tr('Nazwa stacji')"
              autocomplete="off"
              enterkeyhint="search"
              @keydown.stop
              @keydown.esc="szukane = ''"
            />
            <p v-if="znalezione && !znalezione.length" class="uwaga">{{ tr('Do stacji o takiej nazwie stąd nie dojedzie') }}</p>
          </template>
          <button
            v-for="s in znalezione ?? zasieg.stops"
            :key="s.id"
            type="button"
            class="wiersz"
            :disabled="kurs.at(-1) === s.id || kurs.length >= 12"
            @click="dodaj(s.id)"
          >
            <Ikona znak="plus" />
            <span class="rosnie">
              {{ s.name }}
              <small>
                <template v-if="s.owner !== ui.me?.id">{{ s.ownerName }} · </template>
                {{ tr('czeka {n}', {n: s.waiting}) }}
                <template v-if="s.pay"> · {{ tr('komplet da ok. {cena}', {cena: kwota(s.pay)}) }}</template>
              </small>
            </span>
            <span class="cicho liczba">{{ tr('{n} {n|pole|pola|pól}', {n: Math.round(s.far)}) }}</span>
          </button>
        </template>
      </section>
    </template>

    <section v-else-if="tab === 'warsztat'" class="sekcja">
      <p v-if="!stacja" class="uwaga odstep"><Ikona znak="stacja" /> {{ tr('Warsztat działa tylko na stacji, na postoju.') }}</p>
      <ul>
        <li v-for="u in UPGRADES" :key="u.id" class="ulepszenie">
          <Ikona :znak="u.id" />
          <div>
            <h4>{{ tr(u.name) }}</h4>
            <p>{{ tr(u.what) }}. <span class="cicho">{{ tr(u.joke) }}</span></p>
          </div>
          <Stempel v-if="ma(u)" :napis="tr('Jest')" maly />
          <Bilet
            v-else
            class="maly"
            :opis="tr('Zamontuj')"
            :cena="cenaUlepszenia(u)"
            :powod="stacja ? undefined : tr('nie na stacji')"
            @kup="act({t: 'ulepsz-pociag', train: id, upgrade: u.id})"
          />
        </li>
      </ul>
    </section>

    <section v-else class="sekcja">
      <h3>{{ wagon && tr(wagon.v.name) }} <span class="cicho">{{ tr('za darmo') }}</span></h3>
      <template v-for="czesc in ['body', 'accent'] as const" :key="czesc">
        <p class="ktory">{{ czesc === 'body' ? tr('Pudło') : tr('Pas') }}</p>
        <div class="kolory" role="group" :aria-label="czesc === 'body' ? tr('Kolor pudła') : tr('Kolor pasa')">
          <button
            v-for="[k, nazwa] in KOLORY"
            :key="k"
            type="button"
            :style="{background: k}"
            :aria-label="nazwa"
            :title="nazwa"
            :aria-pressed="barwy[czesc].toLowerCase() === k"
            @click="maluj({...barwy, [czesc]: k})"
          />
        </div>
      </template>
      <div class="rzad fabryka">
        <button type="button" class="guzik" :disabled="!wagon?.c.paint" @click="maluj(null)">{{ tr('Wróć do fabrycznego') }}</button>
      </div>
      <p v-if="wagony.length > 1" class="cicho">{{ tr('Stuknij wagon u góry, żeby malować właśnie jego.') }}</p>
    </section>
  </Arkusz>
</template>

<style scoped>
/* Cały skład stoi na jednym torze i daje się przewinąć jak przejeżdżający pociąg */
.szyny {
  position: relative;
  display: flex;
  flex: none;
  align-items: flex-end;
  gap: 1px;
  overflow-x: auto;
  min-height: 154px;
  padding: 24px 16px 21px;
  scrollbar-width: none;
}

/* Tor przykleja się do okna, a pociąg przewija się nad nim */
.szyny::before {
  position: sticky;
  z-index: 0;
  left: -16px;
  flex: none;
  align-self: flex-end;
  width: 440px;
  height: 25px;
  margin: 0 -424px -21px -16px;
  background:
    linear-gradient(#cfd6e0, #cfd6e0) 0 2px / 100% 4px no-repeat,
    repeating-linear-gradient(90deg, #7c5838 0 13px, transparent 13px 26px) 0 6px / 100% 6px no-repeat,
    linear-gradient(#b7ab9b 0 13px, #8fb552 13px 21px, #7a9c46 21px);
  content: '';
}

.szyny button {
  position: relative;
  display: grid;
  flex: none;
  justify-items: center;
  min-width: 44px;
  padding: 6px 0 0;
  border: 0;
  background: none;
}

.szyny button {
  transition: translate 0.4s var(--sprezyna);
}

.szyny [aria-pressed='true'] {
  translate: 0 -2px;
}

.szyny button:first-child {
  margin-left: auto;
}

.szyny button:last-child {
  margin-right: auto;
}

.szyny [aria-pressed='true']::before {
  position: absolute;
  top: -13px;
  left: 50%;
  width: 20px;
  height: 15px;
  background: var(--czerwien);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
  content: '';
  translate: -50%;
}

/* Pędolino jest szersze od panelu, a licznik ma być widać bez przewijania */
.szyny .zapelnienie {
  position: sticky;
  right: 16px;
  left: 16px;
}

.szyny :deep(.model) {
  max-width: none;
}

.nowy {
  --ikona: 20px;
  display: grid;
  place-items: center;
  width: 64px;
  height: 50px;
  margin: 0 0 7px 6px;
  padding: 0 !important;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.72) !important;
  color: var(--granat);
}

.nowy:disabled {
  opacity: 0.45;
}

.zakladki {
  flex: none;
  padding: 0 8px;
}

h3 {
  flex-wrap: wrap;
}

.stan {
  margin-bottom: 4px;
}

.dokad {
  --ikona: 13px;
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 8px;
  font: 700 20px/1.2 var(--napis);
}

.dokad small {
  color: #46618f;
  font-size: 0.85em;
}

.calosc {
  margin: 2px 0 8px;
}

.miejsce {
  margin-top: 8px;
}

.wiersz small {
  display: block;
  margin-top: 4px;
  color: var(--szary);
  font: 600 17px/1.05 var(--napis);
}

.dokad li {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 5px 18px 4px 11px;
  border-radius: 6px 16px 16px 6px;
  corner-shape: bevel;
  background: #cfdcf0;
  color: var(--granat);
}

.odstep {
  margin-bottom: 10px;
}

.guzik {
  --ikona: 20px;
}

/* Kurs jak schemat linii: kreska i przystanki */
.linia {
  margin: 4px 0 12px;
}

.linia li {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 46px;
  padding-left: 32px;
  font: 700 23px/1 var(--napis);
}

.linia li::before {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 9px;
  width: 6px;
  background: var(--czerwien);
  content: '';
}

.linia li:first-child::before {
  top: 50%;
}

.linia li:last-child::before {
  bottom: 50%;
}

.linia li::after {
  position: absolute;
  top: 50%;
  left: 2px;
  width: 20px;
  height: 20px;
  border: 4px solid var(--czerwien);
  border-radius: 7px;
  corner-shape: bevel;
  background: #fff;
  content: '';
  translate: 0 -50%;
}

.linia li.teraz::after {
  background: var(--zolty);
  border-color: var(--druk);
}

.linia button {
  --ikona: 14px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  background: none;
  color: var(--szary);
}

.linia button:hover {
  color: var(--czerwien-c);
}

.bilet {
  margin-top: 10px;
}

.wiersz {
  --ikona: 16px;
  min-height: 48px;
  font: 680 21px/1 var(--napis);
}

.wiersz:disabled {
  color: var(--szary);
}

.rosnie {
  flex: 1;
}

.ulepszenie {
  --ikona: 32px;
  display: grid;
  grid-template-columns: 32px 1fr auto;
  align-items: center;
  gap: 8px 14px;
  padding: 12px 14px 15px;
  border-radius: 11px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
}

.ulepszenie + .ulepszenie {
  margin-top: 11px;
}

.ulepszenie > .ikona {
  color: var(--granat);
}

.ulepszenie p {
  font-size: 15px;
  line-height: 1.3;
}

h4 {
  margin: 0;
  font: 730 22px/1.05 var(--napis);
}

.maly {
  grid-column: 2 / -1;
}

.ktory {
  margin: 8px 0 6px;
  font: 700 20px/1 var(--napis);
}

.kolory {
  display: grid;
  grid-template-columns: repeat(auto-fill, 46px);
  gap: 8px;
}

.kolory button {
  width: 46px;
  height: 46px;
  border: 0;
  border-radius: 13px;
  corner-shape: bevel;
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.4),
    inset 0 -5px 0 rgb(0 0 0 / 0.22),
    0 0 0 1.5px rgb(29 53 96 / 0.3);
  transition: scale 0.35s var(--sprezyna);
}

.kolory button:hover {
  scale: 1.1;
}

.kolory [aria-pressed='true'] {
  outline: 4px solid var(--druk);
  outline-offset: 2px;
}

.fabryka {
  margin: 16px 0 10px;
}
</style>
