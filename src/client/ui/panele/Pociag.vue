<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef, watch} from 'vue'
import {canUse, REFUND} from '../../../shared/balance.ts'
import type {Vehicle} from '../../../shared/catalog/types.ts'
import {UPGRADES, upgradePrice, type UpgradeType} from '../../../shared/catalog/upgrades.ts'
import {VEHICLE_LIST, vehicle} from '../../../shared/catalog/vehicles.ts'
import {cenaLawety, CUDZY_POJAZD, NIE_MA_POJAZDU} from '../../../shared/garaz.ts'
import {msg, tr} from '../../../shared/i18n/tlumacz.ts'
import type {Tryb} from '../../../shared/kursy.ts'
import {NAME_LIMIT} from '../../../shared/nazwy.ts'
import {cenaMaszynisty} from '../../../shared/przystanki.ts'
import type {Action, CarInfo, OwnTrain} from '../../../shared/protocol.ts'
import {ladunki} from '../../../shared/wagony.ts'
import {carFills} from '../../../shared/zapelnienie.ts'
import {stacjaPociagu} from '../../ahead.ts'
import {zamiastCeny} from '../../bilet.ts'
import {act, actions, openPanel, phone, tabor, toast, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'
import {edytorKursu, zrodloPojazdu} from '../kurs.ts'
import Model from '../Model.vue'
import NumerLinii from '../NumerLinii.vue'
import {peronyKursu} from '../perony.ts'
import {miejscePociagu, mojeMiejsce, nazwaCelu, przyPociagu, type ZnanaStacja, znaneStacje} from '../pamiec.ts'
import Pewne from '../Pewne.vue'
import PowodPostoju from '../Powod.vue'
import {kwota, stanPojazdu, STATUS} from '../slowa.ts'
import Stempel from '../Stempel.vue'
import StrzalkiWBok from '../StrzalkiWBok.vue'
import {grupaWagonu, grupyWagonow, MIESZANE, OSOBOWE, oWagonie} from '../wagony.ts'
import {przewijanyWBok} from '../wBok.ts'
import WGarazu from '../WGarazu.vue'
import WyborGrupy from '../WyborGrupy.vue'
import Zapelnienie from '../Zapelnienie.vue'
import ZBiletem from '../ZBiletem.vue'
import KopieKursu from './KopieKursu.vue'
import Kurs from './Kurs.vue'
import Ladunek from '../surowce/Ladunek.vue'
import Przegrody from '../surowce/Przegrody.vue'
import MapaKursu from './MapaKursu.vue'

const props = defineProps<{id: number; karta?: 'kurs'}>()

type Tab = 'sklad' | 'kurs' | 'warsztat' | 'lakier'
const tab = ref<Tab>(props.karta ?? 'sklad')
const TABS: readonly (readonly [Tab, string])[] = [
  ['sklad', tr('Skład', undefined, 'pociągu')],
  ['kurs', tr('Kurs')],
  ['warsztat', tr('Warsztat')],
  ['lakier', tr('Lakier')]
]

/** Własny pojazd spoza okolicy: serwer opisuje go na życzenie, a panel działa tak samo jak z bliska */
const zdalny = shallowRef<OwnTrain | null>(null)
const t = computed(() => world.trains.get(props.id) ?? zdalny.value?.info)
const tyk = ref(0)
let zegar = 0
async function odswiez(): Promise<void> {
  if (world.trains.has(props.id)) return void (zdalny.value = null)
  const wynik = await actions.act({t: 'pociag', train: props.id})
  if (zamkniety) return
  if (wynik.ok) zdalny.value = wynik.pociag ?? null
  // Sprzedany w drugiej karcie albo cudzy, który odjechał: pusty panel dalej trzymałby klawisze, a pełny kłamał
  else if (wynik.error === NIE_MA_POJAZDU || wynik.error === CUDZY_POJAZD) {
    if (mialem) toast(msg('{pociag}: tego pojazdu już nie masz.', {pociag: msg(mialem)}))
    openPanel(null)
  }
}
let zamkniety = false
/** Nazwa własnego pojazdu z chwili, gdy jeszcze był */
let mialem = ''
watch(t, v => v && (mialem = v.owner === ui.me?.id ? v.name : ''), {immediate: true})
onMounted(() => {
  void odswiez()
  zegar = window.setInterval(() => ++tyk.value % 2 === 0 && void odswiez(), 1000)
})
onBeforeUnmount(() => {
  zamkniety = true
  clearInterval(zegar)
})
watch(
  () => tabor.zmiana,
  () => tabor.id === props.id && void odswiez()
)
/** Zmiana ma być widoczna od razu, także w pojeździe, o którym serwer sam nie opowiada */
async function zrob(action: Action): Promise<boolean> {
  const wynik = await act(action)
  if (wynik) await odswiez()
  return wynik !== null
}

const moj = computed(() => t.value?.owner === ui.me?.id)
/** Do kogoś z telefonu można od razu napisać */
const znajomy = computed(() => phone.state?.friends.some(f => f.id === t.value?.owner) ?? false)
/** Kurs układa się od miejsca, w którym pojazd stoi, więc w garażu nie ma od czego zacząć */
const karty = computed(() => (t.value?.garaz ? TABS.filter(([k]) => k !== 'kurs') : TABS))
watch(karty, all => all.some(([k]) => k === tab.value) || (tab.value = 'sklad'))
const stacja = computed(() => {
  void tyk.value
  const s = t.value && world.trains.has(props.id) ? stacjaPociagu(t.value) : null
  return s?.id ?? zdalny.value?.station ?? null
})
/** Pojazdu spoza okolicy klient nie widzi, więc cenę podaje serwer */
const najem = computed(() => {
  void tyk.value
  return zdalny.value?.najem ?? cenaMaszynisty(t.value && stacjaPociagu(t.value))
})
const gdzie = computed(() => {
  void tyk.value
  return miejscePociagu(props.id) ?? zdalny.value
})
const status = computed(() => t.value?.status ?? 'postoj')
const opisStanu = computed(() => {
  const nastepna = t.value?.driver?.kind === 'maszynista' ? t.value.stops[t.value.next] : undefined
  if (status.value === 'jazda' && nastepna !== undefined) return tr('Jedzie do: {cel}', {cel: nazwaCelu(nastepna)})
  if (stacja.value !== null && STATUS[status.value].ton === 'stoi') return tr('Stoi: {stacja}', {stacja: nazwaCelu(stacja.value)})
  return stanPojazdu(status.value, t.value?.layer ?? 'rail')
})
const ludzie = computed(() => (t.value?.passengers ?? []).toSorted((a, b) => b[1] - a[1]))
const ludzi = computed(() => ludzie.value.reduce((s, p) => s + p[1], 0))
const zaplaca = computed(() => new Map(t.value?.due))

// --- Skład ---

const wybrany = ref(0)
/** Długi skład nie mieści się w panelu, więc przewija się jak przejeżdżający pociąg */
const szyny = ref<HTMLElement>()
const pasek = przewijanyWBok(szyny)
watch([wybrany, () => t.value?.cars.length], () => pasek.pokaz(szyny.value?.querySelector('[aria-pressed="true"]')), {flush: 'post'})
const wagony = computed(() => {
  const pelne = t.value ? carFills(t.value) : []
  return (t.value?.cars ?? []).map((c, i) => ({c, i, v: vehicle(c.type), ...pelne[i]!}))
})
const wagon = computed(() => wagony.value[Math.min(wybrany.value, wagony.value.length - 1)])
const uciag = computed(() => wagony.value[0]?.v.pull ?? 0)
const doczepione = computed(() => Math.max(0, wagony.value.length - 1))
const opisSkladu = computed(() => {
  const seats = t.value?.seats
  const siedza = seats
    ? tr('{n|Jedzie|Jadą|Jedzie} {n} {n|osoba|osoby|osób}, miejsc jest {z}.', {n: ludzi.value, z: seats})
    : tr('Bez miejsc dla ludzi.')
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

/** Kto prowadzi sam, musi stanąć; maszynista zatrzyma się na wagony i warsztat sam, na najbliższym przystanku */
const jade = computed(() => {
  void tyk.value
  return t.value?.driver?.kind === 'gracz' && (world.moving.get(props.id)?.motion.v ?? 0) > 0
})
/** Także z maszynistą: garaż bierze tylko pojazd, który stoi */
const jedzie = computed(() => {
  void tyk.value
  const m = world.moving.get(props.id)?.motion
  return m ? m.v > 0 : status.value === 'jazda'
})
const powrot = computed(() => cenaLawety(t.value?.cars ?? []))
const zamowienia = computed(() =>
  (t.value?.zamowienia ?? []).map((z, i) => {
    const wagon = z.wagon === undefined ? null : vehicle(z.wagon)
    return {i, wagon, nazwa: tr(wagon?.name ?? UPGRADES.find(u => u.id === z.ulepszenie)?.name ?? ''), cena: z.zaplacone}
  })
)
const wDrodze = computed(() => zamowienia.value.flatMap(z => z.wagon ?? []))
/** Co ten pojazd pociągnie: zespół i tramwaj drugi taki sam wóz, a lokomotywa każdy wagon */
const wagonyDoKupienia = computed(() => {
  const v = wagony.value[0]?.v
  if (!v?.pull) return []
  if (v.class !== 'lokomotywa') return [v]
  return VEHICLE_LIST.filter(w => (w.class === 'wagon' || w.class === 'towarowy') && w.price > 0).toSorted(
    (a, b) => a.level - b.level || a.price - b.price
  )
})
/** Wagonów jest ponad sto, więc pokazuje się jedna półka: najpierw ta, z której jest ostatni wagon składu */
const polki = computed(() =>
  grupyWagonow(
    wagonyDoKupienia.value,
    wagony.value.flatMap(w => w.v.wozi ?? [])
  )
)
const polka = ref<string | null>(null)
const otwarta = computed({
  get: () => polka.value ?? domyslna.value,
  set: id => (polka.value = id)
})
const domyslna = computed(() => {
  const ostatni = wagony.value.findLast(w => w.i && (w.v.class === 'wagon' || w.v.class === 'towarowy'))
  if (ostatni) return grupaWagonu(ostatni.v)
  return polki.value.some(g => g.id === OSOBOWE) ? OSOBOWE : MIESZANE
})
const naPolce = computed(() =>
  polki.value.length > 1 ? wagonyDoKupienia.value.filter(v => grupaWagonu(v) === otwarta.value) : wagonyDoKupienia.value
)
const wybiera = ref(false)
const wolne = computed(() => uciag.value - doczepione.value - wDrodze.value.length)
async function doczep(v: Vehicle): Promise<void> {
  if (await zrob({t: 'kup-wagon', train: props.id, vehicle: v.id})) wybiera.value = wolne.value > 0
}
async function odczep(): Promise<void> {
  const i = wagon.value?.i
  if (i && (await zrob({t: 'odczep-wagon', train: props.id, index: i}))) wybrany.value = i - 1
}
async function sprzedaj(): Promise<void> {
  zamkniety = true
  if (await act({t: 'sprzedaj-pociag', train: props.id})) openPanel(null)
  else zamkniety = false
}

// --- Kurs ---

const maszynista = computed(() => (t.value?.driver?.kind === 'maszynista' ? t.value.driver.name : null))
const mozeZatrudnic = computed(() => canUse('maszynista', ui.me?.level ?? 1))
const duza = ref(false)
const kurs = edytorKursu({
  ...zrodloPojazdu(props.id),
  kurs: () => t.value ?? {stops: [], next: 0},
  miejsce: () => gdzie.value,
  czynny: () => tab.value === 'kurs' && moj.value && mozeZatrudnic.value
})
/** Tory wybiera się w kursie, który już jest zapisany, tak samo jak towar */
const perony = peronyKursu(props.id, () => (tab.value === 'kurs' && moj.value && t.value?.stops.length ? t.value.stops.join() : null))
async function zatrudnij(stops: number[], tryb: Tryb, auto: boolean): Promise<void> {
  // Serwer nie zapisze kursu, za który trzeba zapłacić więcej, niż właśnie widać na ekranie
  const tory = (kurs.zasieg.value?.oplaty?.komu ?? []).map((o): [number, number] => [o.id, o.razy])
  if (await zrob({t: 'zatrudnij', train: props.id, stops, tryb, auto, tory, ...kurs.wzor()})) kurs.porzuc()
}

/** Skład z wagonami towarowymi ma przy przystankach kursu jeszcze jedno ustawienie; reszta go nie widzi */
const towarKursu = computed(() =>
  t.value && wagony.value.some(w => w.v.cargo)
    ? {
        postoje: t.value.postoje ?? {},
        stops: t.value.stops,
        wiezie: wagony.value.flatMap(w => [...ladunki(w.c).map(l => l.goods), ...(w.v.wozi ? [w.v.wozi] : [])])
      }
    : undefined
)

/** Przystanki, na które może zawieźć laweta: najpierw własne, potem najbliższe pojazdu */
const najblizsze = computed(() => {
  const tu = gdzie.value ?? mojeMiejsce()
  const daleko = (s: ZnanaStacja): number => Math.hypot(s.x - tu.x, s.y - tu.y) + (s.owner === ui.me?.id ? 0 : 1e6)
  return [...znaneStacje().values()]
    .filter(s => s.layer === t.value?.layer && s.id !== stacja.value)
    .sort((a, b) => daleko(a) - daleko(b))
    .slice(0, 4)
})
// --- Warsztat i lakier ---

const ma = (u: UpgradeType): boolean => wagony.value[0]?.c.upgrades?.includes(u.id) ?? false
const zamowione = (u: UpgradeType): boolean => t.value?.zamowienia?.some(z => z.ulepszenie === u.id) ?? false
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
  wagon.value && zrob({t: 'maluj', train: props.id, index: wagon.value.i, paint})

function pokaz(): void {
  if (gdzie.value) actions.lookAt(gdzie.value.x, gdzie.value.y)
}
const blisko = computed(() => {
  void tyk.value
  return !!t.value && przyPociagu(t.value)
})
const wSrodku = computed(() => ui.me?.riding === props.id)
</script>

<template>
  <Arkusz
    v-if="t"
    :tytul="tr(t.name)"
    :podtytul="opisStanu"
    :szeroki="tab === 'kurs' && duza"
    :zmiana="moj ? NAME_LIMIT.pociag : undefined"
    :nazywane="{co: {co: 'pociag'}, dzieje: {}}"
    @nazwij="(name, price, odmowa) => act({t: 'nazwij-pociag', train: id, name, price}, odmowa)"
  >
    <template #gora>
      <div v-if="tab !== 'kurs'" class="peron">
        <div
          ref="szyny"
          class="szyny niebo"
          :class="{ulica: t.layer === 'bus', dluga: pasek.jest.lewo || pasek.jest.prawo, trzyma: pasek.jest.trzyma}"
          role="group"
          :aria-label="tr('Skład', undefined, 'pociągu')"
        >
          <button
            v-for="w in wagony"
            :key="w.i"
            type="button"
            :aria-pressed="wagon?.i === w.i"
            :aria-label="`${w.i + 1}. ${tr(w.v.name)}`"
            @click="wybrany = w.i"
          >
            <Zapelnienie v-if="w.seats" :ile="w.people" :miejsc="w.seats" maly />
            <Przegrody v-else-if="w.v.przegrody" :wagon="w.c" />
            <Zapelnienie
              v-else-if="w.v.cargo"
              :ile="w.c.load?.amount ?? 0"
              :miejsc="w.v.cargo"
              :co="w.c.load?.goods ?? w.v.wozi"
              towar
              maly
            />
            <Model :pojazd="w.v" :malowanie="w.c.paint" :ludzie="w.seats ? w.people / w.seats : 0" widok="bok" :skala="72" :wys="74" />
          </button>
          <!-- Zamówione stoją już w składzie, tylko jeszcze bez kolorów -->
          <span v-for="(v, i) in wDrodze" :key="`z${i}`" class="wdrodze">
            <Model :pojazd="v" widok="bok" :skala="72" :wys="74" :opis="tr('{nazwa}: czeka na doczepienie', {nazwa: tr(v.name)})" />
          </span>
          <button
            v-if="moj && wolne > 0"
            type="button"
            class="nowy"
            :aria-pressed="wybiera"
            :aria-label="tr('Dodaj wagon')"
            @click="((tab = 'sklad'), (wybiera = !wybiera))"
          >
            <Ikona znak="plus" />
          </button>
        </div>
        <StrzalkiWBok :jest="pasek.jest" @dalej="pasek.dalej" />
      </div>
      <nav v-if="moj" class="zakladki" data-zakladki role="tablist" :aria-label="tr('Pociąg')">
        <button v-for="[k, nazwa] in karty" :key="k" type="button" role="tab" :data-karta="k" :aria-selected="tab === k" @click="tab = k">
          {{ nazwa }}
        </button>
      </nav>
      <MapaKursu v-if="moj && tab === 'kurs' && mozeZatrudnic" v-model:duza="duza" :k="kurs" />
    </template>

    <section v-if="moj && t.garaz" class="sekcja">
      <WGarazu :id="id" :garaz="t.garaz" :layer="t.layer" :stops="t.stops" start />
      <p class="cicho garaz">{{ tr('Kurs, maszynista, wagony i zamówienia czekają razem z nim, a po dowozie sam wraca do pracy.') }}</p>
    </section>
    <section v-else-if="moj && t.powod && (tab === 'sklad' || tab === 'kurs')" class="sekcja">
      <PowodPostoju :powod="t.powod" :layer="t.layer" />
    </section>

    <template v-if="tab === 'sklad' || !moj">
      <section class="sekcja">
        <h3>{{ wagon && tr(wagon.v.name) }} <span class="cicho">{{ wagon?.v.model && tr(wagon.v.model) }}</span></h3>
        <Zapelnienie v-if="t.seats" class="calosc" :ile="ludzi" :miejsc="t.seats" slowo />
        <template v-if="wagon && oWagonie(wagon.v)">
          <p class="stan"><b>{{ oWagonie(wagon.v)!.co }}.</b> {{ oWagonie(wagon.v)!.opis }}</p>
          <Przegrody v-if="wagon.v.przegrody" :wagon="wagon.c" duze />
        </template>
        <p class="stan">{{ opisSkladu }}</p>
        <ul v-if="ludzie.length" class="dokad">
          <li v-for="[cel, n] in ludzie.slice(0, 5)" :key="cel">
            {{ nazwaCelu(cel) }} <b class="liczba">{{ n }}</b>
            <small v-if="zaplaca.get(cel)" class="liczba">{{ tr('ok. {cena}', {cena: kwota(zaplaca.get(cel)!)}) }}</small>
          </li>
        </ul>
      </section>
      <Ladunek :t="t" :moj="moj" :stoi="stacja !== null && !jade" />
      <section v-if="!moj" class="sekcja">
        <h3>{{ tr('Właściciel: {kto}', {kto: t.ownerName}) }}</h3>
        <div class="rzad">
          <button v-if="znajomy" type="button" class="guzik" @click="openPanel({kind: 'telefon', with: t.owner})">
            <Ikona znak="telefon" /> {{ tr('Napisz do: {kto}', {kto: t.ownerName}) }}
          </button>
          <button type="button" class="guzik" @click="pokaz"><Ikona znak="oko" /> {{ tr('Pokaż') }}</button>
        </div>
      </section>
      <section v-if="!moj && t.gosc === ui.me?.id" class="sekcja">
        <h3>{{ tr('Stoi na twoim torze') }}</h3>
        <p class="odstep">{{ tr('Laweta zawiezie go na wolny przystanek właściciela albo do garażu i da znać.') }}</p>
        <button type="button" class="guzik pelny" data-start @click="act({t: 'odeslij', train: id})">
          <Ikona znak="laweta" /> {{ tr('Odeślij') }}
        </button>
      </section>
      <section v-if="moj && zamowienia.length" class="sekcja">
        <h3>{{ tr('Zapłacone, w drodze') }}</h3>
        <p class="cicho">
          {{
            t.garaz
              ? tr('Dołączy, gdy laweta dowiezie go na przystanek.')
              : tr('Dołączy na najbliższym przystanku, na którym skład się zmieści.')
          }}
        </p>
        <ul>
          <li v-for="z in zamowienia" :key="z.i" class="zamowione">
            <span class="rosnie">{{ z.nazwa }}</span>
            <button type="button" class="guzik" @click="zrob({t: 'odwolaj-zamowienie', train: id, index: z.i})">
              {{ tr('Odwołaj, wróci {cena}', {cena: kwota(z.cena)}) }}
            </button>
          </li>
        </ul>
      </section>
      <section v-if="moj && (uciag || wagon?.i)" class="sekcja">
        <p v-if="jade" class="uwaga odstep"><Ikona znak="hamulec" /> {{ tr('Zatrzymaj się, a przebudujesz skład.') }}</p>
        <div class="rzad">
          <button
            v-if="uciag"
            type="button"
            class="guzik"
            :class="{pelny: !wybiera}"
            :data-start="(!t.powod && !t.garaz) || undefined"
            :disabled="wolne < 1 || jade"
            :aria-expanded="wybiera"
            @click="wybiera = !wybiera"
          >
            <Ikona :znak="wybiera ? 'zamknij' : 'plus'" /> {{ wybiera ? tr('Zwiń wagony') : tr('Dodaj wagon') }}
          </button>
          <Pewne
            v-if="wagon?.i"
            :key="wagon.i"
            :opis="tr('Odczep ten wagon')"
            :pytanie="tr('Sprzedaj za {cena}', {cena: kwota(wartosc(wagon.c))})"
            ikona="minus"
            :disabled="jade"
            @tak="odczep"
          />
        </div>
        <template v-if="wybiera && wolne > 0">
          <p class="cicho polka">
            {{
              stacja === null
                ? tr('Kup teraz, a wagon dołączy sam na najbliższym przystanku.')
                : tr('Skład stoi przy przystanku, więc wagon dołączy od razu.')
            }}
          </p>
          <WyborGrupy v-if="polki.length > 1" v-model="otwarta" class="polki" :grupy="polki" :opis="tr('Na jaki towar')" />
          <div v-for="v in naPolce" :key="v.id" class="dowziecia">
            <ZBiletem v-if="zamiastCeny('pojazd', v.id)" :rzecz="`pojazd:${v.id}`" :cena="v.price" :poziom="v.level" />
            <Bilet
              v-else
              :opis="tr(v.name)"
              :cena="v.price"
              :poziom="v.level"
              :powod="jade ? tr('najpierw stań') : undefined"
              @kup="doczep(v)"
            >
              <Model :pojazd="v" :szer="118" :wys="52" przytnij />
            </Bilet>
            <p v-if="v.cargo" class="cicho pojemnosc">
              {{ tr('{n} {n|sztuka|sztuki|sztuk}', {n: v.cargo}) }}<template v-if="v.przegrody">, {{ oWagonie(v)!.co }}</template>
            </p>
          </div>
        </template>
      </section>
      <section v-if="moj && !t.garaz && (stacja === null || STATUS[status].ton === 'zle')" class="sekcja">
        <h3>{{ tr('Pojazd utknął?') }}</h3>
        <p v-if="najblizsze.length" class="cicho odstep">{{ tr('Laweta zawiezie go na przystanek. Pasażerowie wysiądą.') }}</p>
        <p v-else class="cicho">{{ tr('Laweta potrzebuje innego przystanku, a żadnego nie znasz.') }}</p>
        <div class="rzad">
          <button v-for="s in najblizsze" :key="s.id" type="button" class="guzik" @click="zrob({t: 'przywolaj', train: id, station: s.id})">
            <Ikona znak="laweta" /> {{ nazwaCelu(s.id) }}
          </button>
        </div>
      </section>
      <section v-if="moj" class="sekcja">
        <div class="rzad">
          <button v-if="!t.garaz" type="button" class="guzik" @click="pokaz"><Ikona znak="oko" /> {{ tr('Pokaż') }}</button>
          <button v-if="!wSrodku && !maszynista && blisko" type="button" class="guzik" @click="act({t: 'wsiadz', train: id})">
            <Ikona znak="wsiadz" /> {{ tr('Wsiądź', undefined, 'pociąg') }}
          </button>
          <button
            v-if="!t.garaz && !wSrodku"
            type="button"
            class="guzik"
            :disabled="jedzie || status === 'wykolejony'"
            :title="jedzie ? tr('Do garażu odstawisz go, gdy stanie') : undefined"
            @click="zrob({t: 'do-garazu', train: id})"
          >
            <Ikona znak="garaz" /> {{ tr('Schowaj do garażu') }}
          </button>
          <Pewne
            :opis="tr('Sprzedaj')"
            :pytanie="tr('Sprzedaj za {cena}', {cena: kwota(zaCalosc)})"
            ikona="sklep"
            :disabled="jade"
            @tak="sprzedaj"
          />
        </div>
        <p v-if="!t.garaz && !wSrodku" class="cicho garaz">
          {{
            powrot
              ? tr('Z garażu niczego nie blokuje i zachowuje kurs. Powrót lawetą kosztuje {cena}.', {cena: kwota(powrot)})
              : tr('Z garażu niczego nie blokuje i zachowuje kurs. Powrót lawetą jest za darmo.')
          }}
        </p>
      </section>
    </template>

    <template v-else-if="tab === 'kurs'">
      <Kurs
        :k="kurs"
        :layer="t.layer"
        :perony="t.layer === 'rail' ? perony : undefined"
        :maszynista="maszynista"
        :cena="najem"
        :powod="wSrodku ? tr('najpierw wysiądź') : undefined"
        :towar="towarKursu"
        @postoj="(station, postoj) => zrob({t: 'ustaw-postoj', train: id, station, postoj})"
        @zapisz="zatrudnij"
        @zwolnij="zrob({t: 'zwolnij', train: id})"
      />
      <NumerLinii v-if="t.linia || t.stops.length > 1" :t="t" @zmiana="odswiez" />
      <KopieKursu v-if="mozeZatrudnic" :id="id" :k="kurs" />
    </template>

    <section v-else-if="tab === 'warsztat'" class="sekcja">
      <p v-if="jade" class="uwaga odstep"><Ikona znak="hamulec" /> {{ tr('Zatrzymaj się, a mechanik wejdzie pod spód.') }}</p>
      <p v-else-if="stacja === null" class="cicho odstep">{{ tr('Mechanik czeka na najbliższym przystanku. Zapłacone zamontuje sam.') }}</p>
      <ul>
        <li v-for="u in UPGRADES" :key="u.id" class="ulepszenie">
          <Ikona :znak="u.id" />
          <div>
            <h4>{{ tr(u.name) }}</h4>
            <p>{{ tr(u.what) }}. <span class="cicho">{{ tr(u.joke) }}</span></p>
          </div>
          <Stempel v-if="ma(u)" :napis="tr('Jest')" maly />
          <Stempel v-else-if="zamowione(u)" :napis="tr('W drodze')" maly />
          <Bilet
            v-else
            class="maly"
            :opis="tr('Zamontuj')"
            :cena="cenaUlepszenia(u)"
            :powod="jade ? tr('najpierw stań') : undefined"
            @kup="zrob({t: 'ulepsz-pociag', train: id, upgrade: u.id})"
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
.peron {
  position: relative;
  flex: none;
}

/* Cały skład stoi na jednym torze i daje się przewinąć jak przejeżdżający pociąg */
.szyny {
  scroll-padding-inline: 56px;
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

.szyny.dluga {
  cursor: var(--mysz-chwyt);
}

.szyny.trzyma,
.szyny.trzyma button {
  cursor: var(--mysz-trzyma);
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

/* Autobus i ciężarówka stoją na asfalcie */
.szyny.ulica::before {
  background:
    repeating-linear-gradient(90deg, #f4f1e6 0 22px, transparent 22px 44px) 0 6px / 100% 2px no-repeat,
    linear-gradient(#5b616e 0 13px, #8fb552 13px 21px, #7a9c46 21px);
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

.wdrodze {
  display: grid;
  flex: none;
  align-self: flex-end;
  filter: grayscale(1) brightness(1.25);
  opacity: 0.6;
}

.polka {
  margin: 14px 0 16px;
}

.polki {
  margin: -6px -16px 16px;
}

.pojemnosc {
  margin: 7px 2px 0;
}

.dowziecia + .dowziecia {
  margin-top: 20px;
}

.zamowione {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
  font: 700 21px/1.05 var(--napis);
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

.garaz {
  margin-top: 10px;
}

.fabryka {
  margin: 16px 0 10px;
}
</style>
