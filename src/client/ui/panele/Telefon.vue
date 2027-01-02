<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch} from 'vue'
import {type ItemType, ITEMS} from '../../../shared/catalog/rzeczy.ts'
import {courierMs, deliveryFee, SMS_LENGTH} from '../../../shared/handel.ts'
import {distance} from '../../../shared/geo.ts'
import {locale, msg, say, tr} from '../../../shared/i18n/tlumacz.ts'
import type {Delivery, Friend, ShopDetails, Sms} from '../../../shared/protocol.ts'
import {refreshPhone, talk, trescSms} from '../../cechy/telefon.ts'
import {nawigujDo} from '../../podroz.ts'
import {act, actions, openPanel, phone, serverNow, toast, ui} from '../../state.ts'
import {world} from '../../world.ts'
import {celuj, maKompas} from '../../trop.ts'
import Bilet from '../Bilet.vue'
import Bryla from '../Bryla.vue'
import type {NazwaBryly} from '../bryly.ts'
import Flaga from '../Flaga.vue'
import Ikona from '../Ikona.vue'
import Najblizszy from '../Najblizszy.vue'
import NowosciTu from '../NowosciTu.vue'
import {dzialyZ, wDziale, WSZYSTKO} from '../moda.ts'
import Pewne from '../Pewne.vue'
import Przelacznik from '../Przelacznik.vue'
import Rzecz from '../Rzecz.vue'
import Tekst from '../Tekst.vue'
import {godzina, kwota, stad} from '../slowa.ts'
import Dymek from '../telefon/Dymek.vue'
import Paczka from '../telefon/Paczka.vue'
import Twarz from '../Twarz.vue'
import Zdanie from '../Zdanie.ts'
import Znaczek from '../Znaczek.vue'
import {kolorZnajomego} from '../znajomi.ts'

/** Telefon w kieszeni: znajomi, rozmowy, zakupy z dostawą i paczki. Bez telefonu da się tylko przyjąć czyjś numer. */
const props = defineProps<{with?: number}>()

type Ekran = 'pulpit' | 'rozmowy' | 'rozmowa' | 'znajomi' | 'sklepy' | 'sklep' | 'paczki'
const ekran = ref<Ekran>(props.with === undefined ? 'pulpit' : 'rozmowa')
const NAZWY: Record<Ekran, string> = {
  pulpit: '',
  rozmowy: tr('Wiadomości'),
  rozmowa: '',
  znajomi: tr('Znajomi'),
  sklepy: tr('Zakupy'),
  sklep: '',
  paczki: tr('Paczki')
}
const WSTECZ: Record<Ekran, Ekran> = {
  pulpit: 'pulpit',
  rozmowy: 'pulpit',
  rozmowa: 'rozmowy',
  znajomi: 'pulpit',
  sklepy: 'pulpit',
  sklep: 'sklepy',
  paczki: 'pulpit'
}

const stan = computed(() => phone.state)
const mam = computed(() => ui.me?.phone ?? false)
const teraz = ref(serverNow())
const zegar = window.setInterval(() => (teraz.value = serverNow()), 1000)
onMounted(() => void refreshPhone())

const znajomi = computed(() =>
  (stan.value?.friends ?? []).toSorted((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name))
)
const swieze = (id: number): number => stan.value?.sms.filter(s => s.with === id && s.fresh).length ?? 0
const noweSms = computed(() => stan.value?.sms.filter(s => s.fresh).length ?? 0)

const aplikacje = computed((): {id: Ekran | 'mapa' | 'taxi' | 'plecak'; nazwa: string; znak: NazwaBryly; tlo: string; ile: number}[] => [
  {id: 'rozmowy', nazwa: tr('Wiadomości'), znak: 'czat', tlo: '#45a772', ile: noweSms.value},
  {id: 'znajomi', nazwa: tr('Znajomi'), znak: 'ludzie', tlo: '#ef8a3a', ile: stan.value?.asks.length ?? 0},
  {id: 'sklepy', nazwa: tr('Zakupy'), znak: 'sklep', tlo: '#e2543c', ile: 0},
  {
    id: 'paczki',
    nazwa: tr('Paczki'),
    znak: 'prezent',
    tlo: '#c9843a',
    ile: stan.value?.deliveries.filter(d => d.state === 'czeka').length ?? 0
  },
  {id: 'mapa', nazwa: tr('Mapa'), znak: 'mapa', tlo: '#3f9fc7', ile: 0},
  {id: 'taxi', nazwa: tr('Taxi', undefined, 'aplikacja w telefonie'), znak: 'taksowka', tlo: '#3a3f4d', ile: 0},
  {id: 'plecak', nazwa: tr('Plecak'), znak: 'plecak', tlo: '#8c6bb8', ile: 0}
])
function otworz(id: Ekran | 'mapa' | 'taxi' | 'plecak'): void {
  if (id === 'mapa' || id === 'taxi' || id === 'plecak') openPanel({kind: id})
  else ekran.value = id
}

// --- Rozmowy ---

const rozmowca = ref<number | null>(props.with ?? null)
const osoba = computed(() => stan.value?.friends.find(f => f.id === rozmowca.value) ?? null)
const rozmowcaZBiletem = computed(() => ekran.value === 'rozmowa' && osoba.value?.bilet)
const dymki = computed(() => stan.value?.sms.filter(s => s.with === rozmowca.value) ?? [])
const ostatnia = (id: number): Sms | undefined => stan.value?.sms.findLast(s => s.with === id)
const rozmowy = computed(() => znajomi.value.toSorted((a, b) => (ostatnia(b.id)?.at ?? 0) - (ostatnia(a.id)?.at ?? 0)))
const lista = ref<HTMLElement>()
const pole = ref<HTMLInputElement>()
const tekst = ref('')
const opcje = ref(false)
/** Otwarta szuflada z tym, co da się wysłać oprócz słów */
const paczuje = ref(false)

function pisz(id: number): void {
  rozmowca.value = id
  ekran.value = 'rozmowa'
}

watch(
  [ekran, rozmowca],
  async ([co, kto]) => {
    talk.with = co === 'rozmowa' ? kto : null
    opcje.value = paczuje.value = false
    if (talk.with === null) return
    if (swieze(talk.with)) void refreshPhone(talk.with)
    await naDol()
    // Na telefonie klawiatura zasłoniłaby pół rozmowy, zanim ktokolwiek chce coś napisać
    if (!matchMedia('(pointer: coarse)').matches) pole.value?.focus()
  },
  {immediate: true}
)
watch([() => dymki.value.length, paczuje], naDol)
onBeforeUnmount(() => {
  talk.with = null
  clearInterval(zegar)
})

async function naDol(): Promise<void> {
  await nextTick()
  if (lista.value) lista.value.scrollTop = lista.value.scrollHeight
}

async function wyslij(): Promise<void> {
  const t = tekst.value.trim()
  const komu = rozmowca.value
  if (!t || komu === null) return
  tekst.value = ''
  if (await act({t: 'sms', to: komu, text: t})) stan.value?.sms.push({with: komu, mine: true, text: t, at: serverNow()})
  else tekst.value = t
}

const kiedy = (at: number): string => {
  const d = new Date(at)
  const dzis = new Date().toDateString() === d.toDateString()
  return dzis
    ? d.toLocaleTimeString(locale(), {hour: '2-digit', minute: '2-digit'})
    : d.toLocaleDateString(locale(), {day: 'numeric', month: 'short'})
}

function gdzie(z: Friend): void {
  if (z.at) openPanel({kind: 'mapa', x: z.at.x, y: z.at.y, nazwa: z.name, znajomy: z.id})
}
function patrz(id: number): void {
  openPanel(null)
  actions.patrzNa(id)
}
async function naKompas(id: number): Promise<void> {
  await celuj(id)
  openPanel(null)
}
const usun = async (id: number, blokada = false): Promise<void> => {
  if (await act(blokada ? {t: 'zablokuj', player: id, on: true} : {t: 'usun-znajomego', player: id})) ekran.value = 'znajomi'
}

/** Kto u kogo może budować, w trzech słowach pod imieniem */
const razem = (z: Friend): string =>
  z.moze && z.pozwala ? tr('budujecie razem') : z.moze ? tr('może budować u ciebie') : z.pozwala ? tr('pozwala ci budować u siebie') : ''

// --- Zakupy z dostawą ---

const sklep = shallowRef<ShopDetails | null>(null)
const wybrana = ref<string | null>(null)
const dom = ref<number | null>(null)
const dzial = ref(WSZYSTKO)
const towar = computed(() =>
  (sklep.value?.items ?? []).flatMap(({id, price}): ItemType[] => {
    const i = ITEMS.get(id)
    const juz = !i?.once && ((ui.me?.items[id] ?? 0) > 0 || ui.me?.wardrobe.includes(id) || ui.me?.gears?.includes(id.slice(5) as never))
    return i && !juz ? [{...i, price}] : []
  })
)
/** Ciucholand ma prawie dwieście rzeczy, więc półki dzielą się tak samo jak w butiku, a najtańsze stoją z przodu */
const dzialy = computed(() => dzialyZ(towar.value.map(i => i.id)))
const polka = computed(() => {
  const jest = dzialy.value.length > 2 ? towar.value.filter(i => wDziale(i.id, dzial.value)) : towar.value
  return dzialy.value.length > 1 ? jest.toSorted((a, b) => a.price - b.price) : jest
})
const rzecz = computed(() => towar.value.find(i => i.id === wybrana.value) ?? null)
const adres = computed(() => stan.value?.homes.find(h => h.id === dom.value) ?? stan.value?.homes[0] ?? null)
const kurs = computed(() => {
  const s = stan.value?.shops.find(x => x.id === sklep.value?.id)
  if (!s || !adres.value) return null
  const {x, y} = adres.value
  return {cena: deliveryFee(distance(s.x, s.y, x, y)), ms: courierMs(s, adres.value, world.biome(x, y), serverNow())}
})

async function wejdz(id: number): Promise<void> {
  const wynik = await act({t: 'sklep', id})
  if (!wynik?.shop) return
  sklep.value = wynik.shop
  wybrana.value = null
  dzial.value = WSZYSTKO
  ekran.value = 'sklep'
}
async function zamow(): Promise<void> {
  if (!sklep.value || !rzecz.value || !adres.value) return
  if (!(await act({t: 'zamow', shop: sklep.value.id, item: rzecz.value.id, count: 1, to: adres.value.id}))) return
  toast(tr('Zamówione, kurier już szuka kluczyków'), 'dobrze')
  wybrana.value = null
  ekran.value = 'paczki'
}

const czas = (ms: number): string => {
  const s = Math.max(0, Math.round(ms / 1000))
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60 ? `${s % 60} s` : ''}`.trim()
}
const ETAPY = ['pakowanie', 'w-drodze', 'czeka'] as const
const OPIS: Record<Delivery['state'], string> = {
  pakowanie: tr('Pakuje się'),
  'w-drodze': tr('W drodze', undefined, 'paczka'),
  czeka: tr('Czeka pod drzwiami')
}

const paczka = (d: Delivery): string => {
  const nazwa = ITEMS.get(d.item)?.name ?? ''
  return d.count > 1 ? tr('{nazwa}, {n} szt.', {nazwa: msg(nazwa), n: d.count}) : tr(nazwa)
}

const tytul = computed(() => {
  if (ekran.value === 'rozmowa') return osoba.value?.name ?? tr('Rozmowa')
  if (ekran.value === 'sklep') return say(stan.value?.shops.find(s => s.id === sklep.value?.id)?.name ?? 'Sklep')
  return NAZWY[ekran.value]
})
</script>

<template>
  <section class="telefon" role="dialog" :aria-label="tr('Telefon')" data-nawigacja>
    <div class="szyba">
      <header class="pasek" :class="{jasny: ekran === 'pulpit'}">
        <b class="liczba">{{ godzina(ui.hour) }}</b>
        <i class="oczko" />
        <span class="zasieg" aria-hidden="true"><i /><i /><i /><i /></span>
        <span class="bateria" aria-hidden="true"><i /></span>
      </header>

      <!-- Bez telefonu -->
      <div v-if="!mam" class="ekran bez przewijane">
        <Rzecz id="telefon" :wys="150" />
        <h2>{{ tr('Tu będzie twój telefon') }}</h2>
        <p>
          {{ tr('Znajomi, wiadomości i zakupy z dostawą. Leży w sklepie z elektroniką, {cena:zl}.', {cena: ITEMS.get('telefon')!.price}) }}
        </p>
        <Najblizszy class="gdzie" co="telefon" :tytul="tr('Najbliżej mają go tutaj')" />
        <NowosciTu :miejsca="['panel:telefon']" luzem class="nowosc" />
        <template v-if="stan?.asks.length">
          <h3>{{ tr('Ktoś zostawia numer') }}</h3>
          <ul>
            <li v-for="z in stan.asks" :key="z.id" class="osoba">
              <Twarz :look="z.look" :kolor="kolorZnajomego(z.id)" />
              <strong><Flaga :kraj="z.country" /> {{ z.name }}<Znaczek :bilet="z.bilet" /></strong>
              <button type="button" class="guzik" @click="act({t: 'przyjmij', player: z.id, ok: true})">{{ tr('Zapisz') }}</button>
            </li>
          </ul>
          <p class="cicho">{{ tr('Numer zapisuje się, gdy stoicie obok siebie.') }}</p>
        </template>
      </div>

      <!-- Pulpit -->
      <div v-else-if="ekran === 'pulpit'" class="ekran pulpit niebo">
        <p class="duzy-zegar liczba">{{ godzina(ui.hour) }}</p>
        <NowosciTu :miejsca="['panel:telefon']" luzem class="nowosc" />
        <button v-if="noweSms" type="button" class="powiadomienie" @click="pisz(stan!.sms.findLast(s => s.fresh)!.with)">
          <Ikona znak="czat" />
          <span
            ><b
              ><Flaga :kraj="stan!.friends.find(f => f.id === stan!.sms.findLast(s => s.fresh)!.with)?.country" />
              {{ stan!.friends.find(f => f.id === stan!.sms.findLast(s => s.fresh)!.with)?.name }}</b
            >
            {{ trescSms(stan!.sms.findLast(s => s.fresh)!) }}</span
          >
        </button>
        <ul class="aplikacje">
          <li v-for="(a, i) in aplikacje" :key="a.id">
            <button type="button" :data-start="i === 0 || undefined" @click="otworz(a.id)">
              <span class="kafel" :style="{'--tlo': a.tlo}"
                ><Bryla :znak="a.znak" :wys="62" /><b v-if="a.ile" class="licznik liczba">{{ a.ile }}</b></span
              >
              {{ a.nazwa }}
            </button>
          </li>
        </ul>
      </div>

      <template v-else>
        <div class="naglowek">
          <button type="button" :aria-label="tr('Wstecz')" @click="ekran = WSTECZ[ekran]"><Ikona znak="wstecz" /></button>
          <Twarz v-if="ekran === 'rozmowa' && osoba" :look="osoba.look" :kolor="kolorZnajomego(osoba.id)" :wys="42" />
          <div>
            <h2>{{ tytul }} <Flaga v-if="ekran === 'rozmowa'" :kraj="osoba?.country" za /><Znaczek :bilet="rozmowcaZBiletem" /></h2>
            <small v-if="ekran === 'rozmowa' && osoba" :class="{jest: osoba.online}">{{
              osoba.online ? tr('w grze') : tr('poza grą')
            }}</small>
          </div>
          <button
            v-if="ekran === 'rozmowa' && osoba"
            type="button"
            :aria-label="tr('Opcje')"
            :aria-expanded="opcje"
            @click="opcje = !opcje"
          >
            <Ikona znak="menu" />
          </button>
        </div>

        <!-- Lista rozmów -->
        <ul v-if="ekran === 'rozmowy'" class="ekran przewijane">
          <li v-for="(z, i) in rozmowy" :key="z.id">
            <button type="button" class="osoba" :data-start="i === 0 || undefined" @click="pisz(z.id)">
              <Twarz :look="z.look" :kolor="kolorZnajomego(z.id)" :online="z.online" />
              <span class="kto"
                ><strong><Flaga :kraj="z.country" /> {{ z.name }}<Znaczek :bilet="z.bilet" /></strong>
                <span class="skrot" :class="{nowa: swieze(z.id)}">{{
                  ostatnia(z.id) ? trescSms(ostatnia(z.id)!) : tr('Jeszcze cisza na łączach')
                }}</span></span
              >
              <b v-if="swieze(z.id)" class="licznik liczba">{{ swieze(z.id) }}</b>
              <small v-else-if="ostatnia(z.id)" class="liczba">{{ kiedy(ostatnia(z.id)!.at) }}</small>
            </button>
          </li>
          <li v-if="!rozmowy.length" class="pusto">{{ tr('Nie ma z kim pisać. Podejdź do kogoś i wymieńcie się numerami.') }}</li>
        </ul>

        <!-- Rozmowa -->
        <template v-else-if="ekran === 'rozmowa'">
          <div v-if="opcje && osoba" class="opcje">
            <template v-if="osoba.at">
              <button type="button" class="guzik pelny" @click="nawigujDo(osoba.id)">
                <Ikona znak="strzalka" /> {{ tr('Nawiguj do: {kto}', {kto: osoba.name}) }}
              </button>
              <button type="button" class="guzik" @click="patrz(osoba.id)"><Ikona znak="oko" /> {{ tr('Patrz na żywo') }}</button>
              <button type="button" class="guzik" @click="gdzie(osoba)"><Ikona znak="mapa" /> {{ tr('Pokaż na mapie') }}</button>
            </template>
            <button v-if="maKompas()" type="button" class="guzik" @click="naKompas(osoba.id)">
              <Ikona znak="cel" /> {{ tr('Prowadź kompasem') }}
            </button>
            <Najblizszy v-else co="kompas" :tytul="tr('Kompas trafia do znajomych. Sprzedają go tutaj')" />
            <Pewne :opis="tr('Usuń numer')" :pytanie="tr('Usunąć z rozmową?')" ikona="kosz" @tak="usun(osoba.id)" />
            <Pewne :opis="tr('Zablokuj')" :pytanie="tr('Na pewno zablokować?')" ikona="zamknij" @tak="usun(osoba.id, true)" />
          </div>
          <div v-if="osoba" class="zgoda">
            <Przelacznik
              :wlaczony="osoba.moze === true"
              :opis="tr('Buduje i burzy u ciebie, jeździ po twoich torach, ale niczego nie sprzeda.')"
              @zmien="on => act({t: 'zgoda', player: osoba!.id, on})"
              >{{ tr('Pozwól ruszać moje rzeczy') }}</Przelacznik
            >
            <p v-if="osoba.pozwala"><Ikona znak="gotowe" /> {{ tr('{kto} pozwala ci na to samo u siebie.', {kto: osoba.name}) }}</p>
          </div>
          <ul ref="lista" class="ekran dymki przewijane" aria-live="polite">
            <li v-for="(s, i) in dymki" :key="`${s.at}-${i}`" :class="{mój: s.mine, dalej: dymki[i - 1]?.mine === s.mine}">
              <Dymek v-if="s.dar" :sms="s" :kto="osoba?.name ?? ''" />
              <p v-else><Tekst :t="s.text" /></p>
              <small v-if="dymki[i + 1]?.mine !== s.mine" class="liczba">{{ kiedy(s.at) }}</small>
            </li>
            <li v-if="!dymki.length" class="pusto">{{ tr('Pierwsza wiadomość jest najtrudniejsza. „Hej” wystarczy.') }}</li>
          </ul>
          <Paczka v-if="paczuje && osoba" :komu="osoba.id" :kto="osoba.name" @gotowe="paczuje = false" />
          <form class="pisanie" @submit.prevent="wyslij">
            <button
              type="button"
              class="guzik"
              :aria-label="tr('Wyślij zdjęcie, pieniądze albo rzecz')"
              :aria-expanded="paczuje"
              @click="paczuje = !paczuje"
            >
              <Ikona :znak="paczuje ? 'zamknij' : 'plus'" />
            </button>
            <input
              ref="pole"
              v-model="tekst"
              class="pole"
              data-start
              :maxlength="SMS_LENGTH"
              :placeholder="tr('Wiadomość')"
              :aria-label="tr('Wiadomość')"
              autocomplete="off"
              enterkeyhint="send"
              @keydown.stop
              @keydown.esc="pole?.blur()"
            />
            <button type="submit" class="guzik pelny" :aria-label="tr('Wyślij')" :disabled="!tekst.trim()"><Ikona znak="wyslij" /></button>
          </form>
        </template>

        <!-- Znajomi -->
        <div v-else-if="ekran === 'znajomi'" class="ekran przewijane">
          <template v-if="stan?.asks.length">
            <h3>{{ tr('Chcą się wymienić numerem') }}</h3>
            <ul>
              <li v-for="z in stan.asks" :key="z.id" class="osoba prosi">
                <Twarz :look="z.look" :kolor="kolorZnajomego(z.id)" />
                <strong><Flaga :kraj="z.country" /> {{ z.name }}<Znaczek :bilet="z.bilet" /></strong>
                <button type="button" class="guzik pelny" @click="act({t: 'przyjmij', player: z.id, ok: true})">{{ tr('Zapisz') }}</button>
                <button type="button" class="guzik" :aria-label="tr('Odrzuć')" @click="act({t: 'przyjmij', player: z.id, ok: false})">
                  <Ikona znak="zamknij" />
                </button>
              </li>
            </ul>
          </template>
          <ul>
            <li v-for="(z, i) in znajomi" :key="z.id">
              <button type="button" class="osoba" :data-start="i === 0 || undefined" @click="pisz(z.id)">
                <Twarz :look="z.look" :kolor="kolorZnajomego(z.id)" :online="z.online" />
                <span class="kto"
                  ><strong><Flaga :kraj="z.country" /> {{ z.name }}<Znaczek :bilet="z.bilet" /></strong>
                  <span v-if="razem(z)" class="skrot wspolnie"><Ikona znak="buduj" /> {{ razem(z) }}</span>
                  <span v-if="z.shelf?.length" class="gablota">
                    <Rzecz v-for="r in z.shelf.slice(0, 5)" :id="r" :key="r" :wys="32" :opis="tr(ITEMS.get(r)?.name ?? '')" />
                    <b v-if="z.shelf.length > 5">+{{ z.shelf.length - 5 }}</b>
                  </span>
                  <span v-else-if="!razem(z)" class="skrot">{{ z.online ? tr('w grze') : tr('poza grą') }}</span></span
                >
                <Ikona znak="dalej" />
              </button>
            </li>
          </ul>
          <p v-if="!znajomi.length" class="pusto">{{ tr('Pusto. Numerami wymieniają się tylko osoby, które stoją obok siebie.') }}</p>
          <template v-if="stan?.blocked.length">
            <h3>{{ tr('Zablokowane') }}</h3>
            <ul>
              <li v-for="z in stan.blocked" :key="z.id" class="osoba">
                <Twarz :look="z.look" kolor="#9aa3b5" /> <strong><Flaga :kraj="z.country" /> {{ z.name }}</strong>
                <button type="button" class="guzik" @click="act({t: 'zablokuj', player: z.id, on: false})">{{ tr('Odblokuj') }}</button>
              </li>
            </ul>
          </template>
        </div>

        <!-- Sklepy, w których się już było -->
        <ul v-else-if="ekran === 'sklepy'" class="ekran przewijane">
          <li v-for="(s, i) in stan?.shops" :key="s.id">
            <button type="button" class="osoba" :data-start="i === 0 || undefined" @click="wejdz(s.id)">
              <span class="szyld"><Ikona znak="sklep" /></span>
              <span class="kto"
                ><strong>{{ say(s.name) }}</strong>
                <span class="skrot">{{ stad(s.far) }}</span></span
              >
              <Ikona znak="dalej" />
            </button>
          </li>
          <li v-if="!stan?.shops.length" class="pusto">{{ tr('Zamawia się ze sklepów, w których już się było. Zajrzyj do jakiegoś.') }}</li>
        </ul>

        <!-- Jeden sklep -->
        <template v-else-if="ekran === 'sklep'">
          <div v-if="dzialy.length > 2" class="zakladki" role="tablist" data-zakladki :aria-label="tr('Działy')">
            <button v-for="d in dzialy" :key="d.id" type="button" role="tab" :aria-selected="dzial === d.id" @click="dzial = d.id">
              {{ d.nazwa }}
            </button>
          </div>
          <ul :key="dzial" class="ekran oferta przewijane">
            <li v-for="(i, n) in polka" :key="i.id">
              <button
                type="button"
                :aria-pressed="wybrana === i.id"
                :data-start="n === 0 || undefined"
                :class="{zamkniete: (i.level ?? 1) > (ui.me?.level ?? 1)}"
                @click="wybrana = i.id"
              >
                <Rzecz :id="i.id" :wys="66" /> <strong>{{ tr(i.name) }}</strong>
                <span class="liczba">{{ kwota(i.price) }}</span>
              </button>
            </li>
            <li v-if="!polka.length" class="pusto">{{ tr('Wszystko stąd już masz. Gratulacje dla portfela.') }}</li>
          </ul>
          <div v-if="rzecz" class="zamowienie">
            <p v-if="!adres" class="uwaga"><Ikona znak="dom" /> {{ tr('Kurier nie ma dokąd jechać. Kup najpierw jakiś budynek.') }}</p>
            <template v-else-if="kurs">
              <label v-if="(stan?.homes.length ?? 0) > 1"
                >{{ tr('Dokąd') }}
                <select v-model="dom" class="pole">
                  <option v-for="(h, i) in stan!.homes" :key="h.id" :value="i ? h.id : null">
                    {{ say(h.name) }},
                    {{ stad(Math.hypot(h.x - (ui.me?.x ?? 0), h.y - (ui.me?.y ?? 0))) }}
                  </option>
                </select></label
              >
              <p class="kurs">
                <span
                  ><Zdanie v-slot="{t}" :t="tr('Dostawa: [{cena}]', {cena: kwota(kurs.cena)})"><b class="liczba">{{ t }}</b></Zdanie></span
                > <span><Ikona znak="zegar" /> {{ czas(kurs.ms) }}</span>
              </p>
              <Bilet
                :opis="tr('Zamów: {nazwa}', {nazwa: msg(rzecz.name)})"
                :cena="rzecz.price + kurs.cena"
                :poziom="rzecz.level"
                @kup="zamow"
              />
            </template>
          </div>
        </template>

        <!-- Paczki -->
        <ul v-else class="ekran przewijane">
          <li v-for="d in stan?.deliveries" :key="d.id" class="paczka">
            <Rzecz :id="d.item" :wys="66" />
            <div class="kto">
              <strong>{{ paczka(d) }}</strong>
              <span class="skrot">{{
                d.state === 'czeka' ? OPIS.czeka : tr('{stan}, około {czas}', {stan: OPIS[d.state], czas: czas(d.arrives - teraz)})
              }}</span>
              <span class="etapy" aria-hidden="true"
                ><i v-for="(e, i) in ETAPY" :key="e" :class="{jest: ETAPY.indexOf(d.state) >= i}"
              /></span>
              <span class="skrot">{{ say(d.toName) }}</span>
            </div>
            <button type="button" class="guzik" :aria-label="tr('Pokaż, gdzie')" @click="(openPanel(null), actions.lookAt(d.x, d.y))">
              <Ikona znak="oko" />
            </button>
          </li>
          <li v-if="!stan?.deliveries.length" class="pusto">{{ tr('Nic nie jedzie. Kurier gra w karty z listonoszem.') }}</li>
        </ul>
      </template>

      <nav class="klawisze" :aria-label="tr('Telefon')">
        <button type="button" :aria-label="tr('Wstecz')" :disabled="!mam || ekran === 'pulpit'" @click="ekran = WSTECZ[ekran]">
          <Ikona znak="wstecz" />
        </button>
        <button type="button" :aria-label="tr('Pulpit')" :disabled="!mam || ekran === 'pulpit'" @click="ekran = 'pulpit'">
          <Ikona znak="dom" />
        </button>
        <button type="button" :aria-label="tr('Schowaj telefon')" @click="openPanel(null)"><Ikona znak="zamknij" /></button>
      </nav>
    </div>
  </section>
</template>

<style scoped>
/* Obudowa: gruby ciemny korpus ze ściętymi rogami i szkłem w środku */
.telefon {
  position: absolute;
  z-index: 5;
  top: 50%;
  right: calc(var(--prawo) + 14px);
  width: 384px;
  height: min(770px, 100dvh - 28px);
  padding: 11px;
  border-radius: 46px;
  corner-shape: bevel;
  background: linear-gradient(135deg, #48536f, #232b40 38%, #161c2c);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.28),
    inset 0 -4px 0 rgb(0 0 0 / 0.4),
    0 7px 0 #0d1220,
    0 26px 50px -14px rgb(9 18 38 / 0.7);
  translate: 0 -50%;
  pointer-events: auto;
  animation: wyjmij 0.5s var(--sprezyna);
}

@keyframes wyjmij {
  from {
    translate: 0 40%;
    rotate: 7deg;
    opacity: 0;
  }
}

.szyba {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: clip;
  border-radius: 36px;
  corner-shape: bevel;
  background: var(--biel);
}

.pasek {
  position: relative;
  display: flex;
  flex: none;
  align-items: center;
  gap: 9px;
  height: 38px;
  padding: 0 30px 0 34px;
  background: var(--granat);
  color: #fff;
  font: 740 19px/1 var(--napis);
}

.pasek.jasny {
  background: #6fb5dc;
}

.oczko {
  position: absolute;
  top: 8px;
  left: 50%;
  width: 78px;
  height: 20px;
  border-radius: 9px;
  corner-shape: bevel;
  background: #10172a;
  translate: -50%;
}

.zasieg {
  display: flex;
  align-items: end;
  gap: 2px;
  margin-left: auto;
}

.zasieg i {
  width: 4px;
  background: #fff;
}

.zasieg i:nth-child(1) {
  height: 5px;
}
.zasieg i:nth-child(2) {
  height: 8px;
}
.zasieg i:nth-child(3) {
  height: 11px;
}
.zasieg i:nth-child(4) {
  height: 14px;
  opacity: 0.4;
}

.bateria {
  width: 25px;
  height: 13px;
  padding: 2px;
  border: 2px solid #fff;
}

.bateria i {
  display: block;
  width: 78%;
  height: 100%;
  background: #8fe0a8;
}

.ekran {
  flex: 1;
  min-height: 0;
  padding: 10px 14px;
}

.bez {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 40px 26px 20px;
  text-align: center;
}

.gdzie {
  width: 100%;
  padding: 0 6px;
  text-align: left;
}

.bez h2 {
  font-size: 30px;
}

.bez ul {
  width: 100%;
}

/* --- Pulpit --- */

.pulpit {
  display: flex;
  flex-direction: column;
  padding: 20px 18px 14px;
}

/* Leży jak powiadomienie na ekranie; telefon ma własną obudowę zamiast wspólnego arkusza */
.nowosc {
  flex: none;
  margin-top: 14px;
  text-align: left;
}

.duzy-zegar {
  color: #fff;
  font: 800 84px/0.9 var(--napis);
  text-align: center;
  text-shadow: 0 3px 0 rgb(29 53 96 / 0.3);
}

.powiadomienie {
  --ikona: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 56px;
  margin-top: 18px;
  padding: 8px 13px;
  border: 0;
  border-radius: 12px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.9);
  box-shadow: 0 4px 0 rgb(29 53 96 / 0.22);
  color: var(--druk);
  font-size: 16px;
  line-height: 1.25;
  text-align: left;
  animation: spadnij 0.5s var(--sprezyna);
}

@keyframes spadnij {
  from {
    translate: 0 -30px;
    opacity: 0;
  }
}

.powiadomienie svg {
  flex: none;
  color: var(--zielen-c);
}

.powiadomienie span {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.powiadomienie b {
  display: block;
  font: 760 19px/1.1 var(--napis);
}

.aplikacje {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18px 6px;
  margin-top: auto;
}

.aplikacje button {
  display: grid;
  justify-items: center;
  gap: 7px;
  width: 100%;
  padding: 0;
  border: 0;
  background: none;
  color: #17305a;
  font: 730 19px/1 var(--napis);
}

.kafel {
  position: relative;
  display: grid;
  place-items: center;
  width: 82px;
  height: 78px;
  border-radius: 20px;
  corner-shape: bevel;
  background: linear-gradient(140deg, color-mix(in oklab, var(--tlo), #fff 34%) 46%, var(--tlo) 0);
  box-shadow: 0 5px 0 color-mix(in oklab, var(--tlo), #000 34%);
  transition: translate 0.35s var(--sprezyna);
}

.aplikacje button:hover .kafel {
  translate: 0 -3px;
}

.aplikacje button:active .kafel {
  translate: 0 4px;
  box-shadow: 0 1px 0 color-mix(in oklab, var(--tlo), #000 34%);
}

.licznik {
  min-width: 26px;
  padding: 6px 6px 4px;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--czerwien);
  color: #fff;
  font: 780 17px/1 var(--napis);
  text-align: center;
}

.kafel .licznik {
  position: absolute;
  top: -7px;
  right: -8px;
}

/* --- Aplikacje --- */

.naglowek {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  min-height: 60px;
  padding: 6px 8px;
  background:
    var(--scianki) center / 100% 100%,
    var(--granat);
  color: #fff;
}

.naglowek div {
  flex: 1;
  min-width: 0;
}

.naglowek h2 {
  overflow: hidden;
  font-size: 27px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.naglowek small {
  font: 640 17px/1 var(--napis);
  opacity: 0.75;
}

.naglowek small.jest {
  color: #9be8b4;
  opacity: 1;
}

.naglowek button {
  --ikona: 20px;
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: none;
  color: inherit;
}

.naglowek button:hover {
  background: rgb(255 255 255 / 0.16);
}

.ekran h3 {
  margin: 6px 0 8px;
  font-size: 20px;
}

.osoba {
  --ikona: 16px;
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 66px;
  padding: 6px 4px;
  border: 0;
  border-bottom: 2px solid var(--papier-c);
  background: none;
  text-align: left;
}

button.osoba:hover {
  background: rgb(255 255 255 / 0.8);
}

.osoba strong,
.paczka strong {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font: 740 22px/1.05 var(--napis);
  text-overflow: ellipsis;
}

.osoba small {
  color: var(--szary);
  font: 640 16px/1 var(--napis);
}

.kto {
  display: grid;
  flex: 1;
  gap: 3px;
  min-width: 0;
}

.skrot {
  overflow: hidden;
  color: var(--szary);
  font-size: 15px;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.skrot.nowa {
  color: var(--druk);
  font-weight: 680;
}

.skrot.wspolnie {
  --ikona: 15px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--zielen-c);
  font-weight: 640;
}

.gablota {
  display: flex;
  align-items: center;
  gap: 3px;
}

.gablota b {
  color: var(--szary);
  font: 700 17px/1 var(--napis);
}

.szyld {
  --ikona: 24px;
  display: grid;
  flex: none;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 12px;
  corner-shape: bevel;
  background: linear-gradient(140deg, #f0806a 46%, var(--czerwien) 0);
  color: #fff;
}

.pusto {
  padding: 40px 18px;
  color: var(--szary);
  text-align: center;
  text-wrap: balance;
}

/* --- Rozmowa --- */

.opcje {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 12px 6px;
  background: var(--papier-c);
}

.zgoda {
  --ikona: 17px;
  flex: none;
  padding: 3px 14px 7px;
  background: #fff;
  box-shadow: 0 2px 0 var(--papier-c);
}

.zgoda p {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--zielen-c);
  font-size: 15px;
  font-weight: 620;
  line-height: 1.2;
}

.dymki {
  display: flex;
  flex-direction: column;
  gap: 3px;
  background: repeating-linear-gradient(135deg, #e6f0ee 0 38px, #e0ebe9 38px 76px);
}

/* Pusta przestrzeń idzie na górę, bo rozmowa rośnie od dołu */
.dymki li:first-child {
  margin-top: auto;
}

.dymki li:not(.pusto) {
  display: grid;
  gap: 3px;
  align-self: start;
  max-width: 82%;
  margin-block-start: 8px;
}

.dymki li:first-child:not(.pusto) {
  margin-top: auto;
}

.dymki li.dalej {
  margin-block-start: 0;
}

.dymki li.mój {
  align-self: end;
  justify-items: end;
}

.dymki p {
  padding: 8px 14px 9px;
  border-radius: 13px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 2.5px 0 #c3d2cf;
  font-size: 16.5px;
  line-height: 1.32;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.mój p {
  background: #2f7f58;
  box-shadow: 0 2.5px 0 #1b5438;
  color: #fff;
}

.dymki small {
  padding-inline: 6px;
  color: #55665f;
  font: 640 15px/1.2 var(--napis);
}

.pisanie {
  --ikona: 20px;
  display: flex;
  flex: none;
  gap: 7px;
  padding: 9px 11px 6px;
  background: var(--papier-c);
}

.pisanie .pole {
  flex: 1;
  min-width: 0;
  font: 500 17px/1.2 var(--tekst);
}

/* --- Zakupy --- */

.oferta {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  align-content: start;
  gap: 9px;
}

.oferta .pusto {
  grid-column: 1 / -1;
}

.oferta button {
  display: grid;
  grid-template-rows: auto 1fr auto;
  justify-items: center;
  gap: 4px;
  width: 100%;
  height: 100%;
  padding: 7px 4px 8px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  text-align: center;
}

.oferta strong {
  font: 680 17px/1.02 var(--napis);
  text-wrap: balance;
}

.oferta span {
  font: 760 18px/1 var(--napis);
}

.oferta [aria-pressed='true'] {
  background: #cfe4ea;
  box-shadow:
    inset 0 0 0 3px var(--granat-j),
    0 3px 0 var(--linia);
}

.oferta .zamkniete .obraz {
  filter: grayscale(0.85) opacity(0.6);
}

.zamowienie {
  display: grid;
  flex: none;
  gap: 9px;
  padding: 11px 13px 12px;
  background: var(--papier-c);
  box-shadow: 0 -5px 12px -6px rgb(27 35 56 / 0.3);
}

.zamowienie label {
  display: flex;
  align-items: center;
  gap: 10px;
  font: 720 19px/1 var(--napis);
}

.kurs {
  --ikona: 17px;
  display: flex;
  justify-content: space-between;
  font: 660 19px/1 var(--napis);
}

.kurs span {
  display: flex;
  align-items: center;
  gap: 6px;
}

.paczka {
  --ikona: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 11px;
  border-radius: 11px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
}

.paczka + .paczka {
  margin-top: 10px;
}

.etapy {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  margin-block: 3px;
}

.etapy i {
  height: 8px;
  background: var(--papier-c);
}

.etapy .jest {
  background: var(--zielen);
}

/* --- Dolne klawisze --- */

.klawisze {
  --ikona: 21px;
  display: flex;
  flex: none;
  justify-content: space-around;
  padding: 3px 34px 5px;
  background: #182136;
  color: #fff;
}

.klawisze button {
  display: grid;
  place-items: center;
  width: 72px;
  height: 44px;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: none;
  color: inherit;
}

.klawisze button:hover:not(:disabled) {
  background: rgb(255 255 255 / 0.14);
}

.klawisze button:disabled {
  opacity: 0.3;
}

.ciasno .telefon {
  inset: max(6px, env(safe-area-inset-top)) 0 max(8px, env(safe-area-inset-bottom));
  width: min(430px, 100vw - 12px);
  height: auto;
  margin: 0 auto;
  translate: none;
}

.lezy .telefon {
  right: max(6px, env(safe-area-inset-right));
  left: auto;
  width: min(400px, 56vw);
  margin: 0;
  border-radius: 30px;
}

.lezy .szyba {
  border-radius: 22px;
}

/* Na boku mieszczą się same aplikacje, a o nowej wiadomości mówi licznik */
.lezy .duzy-zegar,
.lezy .powiadomienie {
  display: none;
}

/* Kartka z nowością nie mieści się tu razem z ikonami, więc wtedy pulpit się przewija */
.lezy .pulpit {
  justify-content: safe center;
  overflow-y: auto;
  padding: 6px 18px;
}

.lezy .nowosc {
  margin: 0 0 8px;
}

.lezy .aplikacje {
  gap: 10px 6px;
  margin: 0;
}

.lezy .aplikacje button {
  gap: 5px;
}

.lezy .kafel {
  width: 74px;
  height: 66px;
  border-radius: 16px;
}
</style>
