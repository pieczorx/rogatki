<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, useTemplateRef, watch} from 'vue'
import {type BanerInfo, GRAFIKA_CZEKA_DNI, POWODY, type Powod, type StanBanera} from '../../../shared/banery.ts'
import {NOSNIKI, rozmiarGrafiki, TABLICE} from '../../../shared/catalog/tablice.ts'
import {CENY, kwotaTekstem} from '../../../shared/ceny.ts'
import {locale, say, tr} from '../../../shared/i18n/tlumacz.ts'
import {onOwnLand} from '../../../shared/ozdoby.ts'
import {zaDni} from '../../../shared/terminy.ts'
import {
  bezMiejsca,
  czekaNaMiejsce,
  moje,
  mojaGrafika,
  odloz,
  odmowa,
  odstap,
  odswiez,
  otworzMoje,
  postaw,
  wgraj,
  wyrzuc,
  zdejmij,
  zglos
} from '../../banery.ts'
import {otworz, zakoduj} from '../../grafika.ts'
import {kup, mojaWaluta, powod} from '../../kasa.ts'
import {ozdobaModel} from '../../render/models/ozdoby/index.ts'
import {act, openPanel, toast, ui} from '../../state.ts'
import {uslugi} from '../../uslugi.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import Obraz from '../Obraz.vue'
import PodgladBanera from '../PodgladBanera.vue'
import {uklad} from '../uklad.ts'

/** `id` to numer banera albo ozdoby, na której wisi. Zero otwiera własne banery, a z `type` od razu nowy na tym nośniku. */
const props = defineProps<{id: number; type?: string}>()

const baner = computed((): BanerInfo | null => (props.id && moje.value?.find(b => b.id === props.id || b.ozdoba === props.id)) || null)
const ozdoba = shallowRef(world.ozdoby.get(props.id))
/** Kadrowanie: nowy baner albo nowa grafika na stary */
const kadruje = ref(!!props.type)
const wczytane = ref(false)

const tryb = computed((): 'kadr' | 'lista' | 'moj' | 'cudzy' | null => {
  if (props.id) {
    if (baner.value) return kadruje.value ? 'kadr' : 'moj'
    return !wczytane.value ? null : ozdoba.value ? 'cudzy' : 'lista'
  }
  if (kadruje.value) return 'kadr'
  return moje.value?.length ? 'lista' : wczytane.value ? 'kadr' : null
})

const stop = [
  world.on('ozdoba', o => void (o.id === props.id && (ozdoba.value = o))),
  world.on('ozdoba-gone', o => void (o.id === props.id && !baner.value && openPanel(null)))
]
onMounted(async () => {
  await odswiez().catch(error => toast(powod(error), 'zle'))
  wczytane.value = true
})
onBeforeUnmount(() => stop.forEach(s => s()))

/** Powód, żeby nie iść teraz do kasy. Zapłacony baner dostaje nową grafikę bez pytania. */
const nieTeraz = computed(() => (odmowa.value && (!baner.value || baner.value.state === 'szkic') ? say(odmowa.value) : null))

const cena = kwotaTekstem(CENY.baner[mojaWaluta()], mojaWaluta(), locale())
const szer = computed(() => (uklad.lezy ? 330 : 400))
const wys = computed(() => (uklad.lezy ? 150 : uklad.ciasno ? 168 : 268))
const zajety = ref(false)
async function zrob(co: () => Promise<unknown>): Promise<void> {
  if (zajety.value) return
  zajety.value = true
  try {
    await co()
  } catch (error) {
    toast(powod(error), 'zle')
  } finally {
    zajety.value = false
  }
}

// --- Kadrowanie ---

const typ = ref(props.type ?? 'baner-billboard')
const plik = useTemplateRef('plik')
const polka = useTemplateRef('polka')
/** Wybrany nośnik ma być widać na półce, a nie dopiero po przewinięciu */
watch(polka, p => {
  const wybrany = p?.querySelector('[aria-pressed=true]')?.getBoundingClientRect()
  // Bez scrollIntoView, bo przewinęłoby też cały panel i schowało podgląd
  if (p && wybrany) p.scrollLeft = wybrany.left - p.getBoundingClientRect().left - (p.clientWidth - wybrany.width) / 2
})
/** Wgrany obrazek, pomniejszony tylko raz, żeby przesuwanie nie szarpało */
const zrodlo = shallowRef<HTMLCanvasElement | null>(null)
const kadr = document.createElement('canvas')
const wersja = ref(0)
const uloz = reactive({x: 0, y: 0, skala: 1})
let tlo = '#ffffff'
/** Tyle mieści obrazek w całości, z tłem po bokach; 1 wypełnia całą tablicę */
const calosc = ref(1)
const ZBLIZENIE = 4

const mieszcza = (wolne: number, v: number): number => Math.max(-wolne, Math.min(wolne, v))
function kadruj(): void {
  const z = zrodlo.value
  if (!z) return
  const {w, h} = rozmiarGrafiki(typ.value)
  const [wypelnia, miesci] = [Math.max(w / z.width, h / z.height), Math.min(w / z.width, h / z.height)]
  calosc.value = miesci / wypelnia
  uloz.skala = Math.max(calosc.value, Math.min(ZBLIZENIE, uloz.skala))
  const [dw, dh] = [z.width * wypelnia * uloz.skala, z.height * wypelnia * uloz.skala]
  uloz.x = mieszcza(Math.abs(dw / w - 1) / 2, uloz.x)
  uloz.y = mieszcza(Math.abs(dh / h - 1) / 2, uloz.y)
  if (kadr.width !== w || kadr.height !== h) Object.assign(kadr, {width: w, height: h})
  // Bez przezroczystości: serwer przyjmuje tylko zwykły, pełny obraz
  const ctx = kadr.getContext('2d', {alpha: false})!
  ctx.imageSmoothingQuality = 'high'
  ctx.fillStyle = tlo
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(z, (w - dw) / 2 + uloz.x * w, (h - dh) / 2 + uloz.y * h, dw, dh)
  wersja.value++
}
watch(typ, () => {
  Object.assign(uloz, {x: 0, y: 0, skala: 1})
  kadruj()
})
function przesun(dx: number, dy: number): void {
  uloz.x += dx
  uloz.y += dy
  kadruj()
}
function skaluj(ile: number): void {
  uloz.skala *= ile
  kadruj()
}

async function wez(f: File | null | undefined): Promise<void> {
  if (!f || nieTeraz.value) return
  try {
    const c = await otworz(f)
    // Pasy po bokach biorą kolor z rogu obrazka, więc logo na granatowym tle nie dostaje białych uszu
    const [r, g, b, a] = c.getContext('2d')!.getImageData(0, 0, 1, 1).data
    tlo = a === 255 ? `rgb(${r} ${g} ${b})` : '#ffffff'
    zrodlo.value = c
    Object.assign(uloz, {x: 0, y: 0, skala: 1})
    kadruj()
  } catch (error) {
    toast(powod(error), 'zle')
  }
}
const nieostra = computed(() => {
  const z = zrodlo.value
  const {w, h} = rozmiarGrafiki(typ.value)
  return !!z && (z.width < w * 0.55 || z.height < h * 0.55) && uloz.skala > calosc.value * 0.99
})
function wybrano(e: Event): void {
  const pole = e.target as HTMLInputElement
  void wez(pole.files?.[0])
  // Ten sam plik wybrany drugi raz ma znowu zadziałać
  pole.value = ''
}
function wklejono(e: ClipboardEvent): void {
  const f = [...(e.clipboardData?.files ?? [])].find(one => one.type.startsWith('image/'))
  if (f && tryb.value === 'kadr') void wez(f)
}
onMounted(() => addEventListener('paste', wklejono))
onBeforeUnmount(() => removeEventListener('paste', wklejono))

function zmien(): void {
  if (baner.value) typ.value = baner.value.type
  zrodlo.value = null
  kadruje.value = true
}

const dalej = (): Promise<void> =>
  zrob(async () => {
    const b = await wgraj(typ.value, await zakoduj(kadr), baner.value?.id)
    await odswiez()
    if (b.state === 'szkic') {
      kup('baner', String(b.id))
      return
    }
    kadruje.value = false
    toast(tr('Nowa grafika czeka na akceptację'), 'dobrze')
  })

// --- Własny baner ---

const STAN: Record<StanBanera, {tytul: string; opis: string}> = {
  szkic: {tytul: tr('Jeszcze niezapłacony'), opis: tr('Szkic poczeka dwa dni, a potem zniknie.')},
  pusty: {tytul: tr('Zapłacony, tylko pusty'), opis: tr('Wgraj grafikę, a pójdzie do akceptacji.')},
  czeka: {tytul: tr('Czeka na akceptację'), opis: tr('Inni zobaczą go, gdy ktoś na niego zerknie. Ty widzisz go już teraz.')},
  wisi: {tytul: tr('Zatwierdzony'), opis: tr('Widzą go wszyscy, którzy przechodzą obok.')},
  zmiana: {tytul: tr('Nowa grafika czeka na akceptację'), opis: tr('Do tego czasu inni widzą starą.')},
  sprawdzany: {tytul: tr('Schowany do sprawdzenia'), opis: tr('Zgłosiło go kilka osób. Wróci, jeśli nic w nim nie ma.')},
  odrzucony: {tytul: tr('Tego banera już nie ma'), opis: tr('Pieniądze wracają tą samą drogą, którą przyszły.')},
  wstrzymany: {tytul: tr('Bank sprawdza płatność'), opis: tr('Do tego czasu baner nie wisi.')},
  minal: {tytul: tr('Jego czas minął'), opis: tr('Przedłuż go, a wróci na swoje miejsce z tą samą grafiką.')},
  koniec: {tytul: tr('Tego banera już nie ma'), opis: tr('Jego czas minął, a grafika nie doczekała się przedłużenia.')}
}
const stan = computed(() => (baner.value ? STAN[baner.value.state] : null))
/** Bez miejsca w świecie nikt go nie widzi, więc nie wolno mówić, że wisi */
const opisStanu = computed(() => {
  const b = baner.value
  if (!b || b.state === 'pusty' || !czekaNaMiejsce(b)) return stan.value?.opis
  return b.state === 'wisi'
    ? tr('Leży w magazynie. Postaw go, a zobaczą go wszyscy.')
    : tr('Postaw go już teraz. Inni zobaczą go po akceptacji.')
})
const wLiscie = (b: BanerInfo): string =>
  b.state !== 'pusty' && czekaNaMiejsce(b)
    ? tr('Czeka, aż go postawisz')
    : b.state === 'wisi' && b.until
      ? tr('Wisi do {data}', {data: dzien(b.until)})
      : STAN[b.state].tytul
const DZIEN_MS = 24 * 60 * 60_000
/** „28 stycznia”, a w innym roku z rokiem. Terminy kończą się o polskiej północy, więc i data jest polska. */
function dzien(at: number): string {
  const inny = new Date(at).getFullYear() !== new Date().getFullYear()
  const format = new Intl.DateTimeFormat(locale(), {
    day: 'numeric',
    month: 'long',
    ...(inny && {year: 'numeric'}),
    timeZone: 'Europe/Warsaw'
  })
  return format.format(at)
}
/** Ile zostało albo ile grafika jeszcze poczeka */
const czas = computed((): string | null => {
  const b = baner.value
  if (!b || ['szkic', 'odrzucony', 'koniec'].includes(b.state)) return null
  if (b.state === 'minal') return tr('Grafika poczeka do {data}.', {data: dzien(zaDni(b.until!, GRAFIKA_CZEKA_DNI))})
  if (b.until === null) return tr('Opłacony na {n} {n|miesiąc|miesiące|miesięcy}. Czas ruszy, gdy zobaczą go inni.', {n: b.months})
  const n = Math.max(1, Math.ceil((b.until - Date.now()) / DZIEN_MS))
  return tr('Do {data}, {n|został|zostały|zostało} {n} {n|dzień|dni|dni}.', {data: dzien(b.until), n})
})
/** O przedłużeniu mówi się dopiero wtedy, gdy jest co przedłużać */
const doPrzedluzenia = computed(
  () => uslugi.banery && !!baner.value && czas.value !== null && !['czeka', 'pusty'].includes(baner.value.state)
)
const odstepuje = ref(false)
const zwrot = computed(() => {
  const u = baner.value?.undo
  return u && {kwota: kwotaTekstem(u.back, u.currency, locale()), data: dzien(u.until)}
})
const odstepujZa = (b: BanerInfo): Promise<void> =>
  zrob(async () => {
    await odstap(b.id)
    odstepuje.value = false
    toast(tr('Umowa cofnięta. Pieniądze wracają do ciebie.'), 'dobrze')
    await odswiez()
  })

const grafika = shallowRef<HTMLImageElement | null>(null)
const adresGrafiki = (): Promise<string> =>
  baner.value
    ? mojaGrafika(baner.value)
    : ozdoba.value?.image
      ? Promise.resolve(`/banery/${ozdoba.value.image}`)
      : Promise.reject(new Error('pusty'))
watch(
  () => [baner.value?.picture, ozdoba.value?.image, wczytane.value],
  async () => {
    if (!baner.value && !wczytane.value) return
    const img = new Image()
    try {
      img.src = await adresGrafiki()
      await img.decode()
      grafika.value = img
    } catch {
      grafika.value = null
    }
  },
  {immediate: true}
)

const naKadr = computed(() => !!baner.value && !['odrzucony', 'wstrzymany', 'minal', 'koniec'].includes(baner.value.state))
/** Kto sam zdjął baner, tego nie trzeba od razu prosić, żeby go postawił; wystarczy powiedzieć, gdzie go potem szukać */
const doMagazynu = (b: BanerInfo): Promise<void> =>
  zrob(async () => {
    await zdejmij(b.id)
    await odswiez()
    odloz()
  })
const doKosza = (b: BanerInfo): Promise<void> =>
  zrob(async () => {
    await wyrzuc(b.id)
    await odswiez()
    openPanel(moje.value?.length ? {kind: 'baner', id: 0} : null)
  })

// --- Cudzy baner ---

const zglasza = ref(false)
const naMoimPolu = computed(() => !!ozdoba.value && onOwnLand(world, ui.me?.id ?? -1, ozdoba.value.x, ozdoba.value.y))
const zglosZa = (why: Powod): Promise<void> =>
  zrob(async () => {
    await zglos(props.id, why)
    openPanel(null)
    toast(tr('Dzięki. Ktoś na to spojrzy.'), 'dobrze')
  })

const nazwa = (type: string): string => tr(NOSNIKI.get(type)?.name ?? 'Baner')
const tytul = computed(() => {
  if (tryb.value === 'lista') return tr('Moje banery')
  if (tryb.value === 'kadr') return baner.value ? tr('Nowa grafika') : tr('Własny baner')
  const type = baner.value?.type ?? ozdoba.value?.type
  return type ? nazwa(type) : tr('Baner')
})
</script>

<template>
  <Arkusz :tytul="tytul" :class="{kadruje: tryb === 'kadr'}">
    <template v-if="tryb === 'kadr'">
      <section class="scena niebo" @dragover.prevent @drop.prevent="wez($event.dataTransfer?.files[0])">
        <PodgladBanera
          :type="typ"
          :obraz="zrodlo ? kadr : null"
          :wersja="wersja"
          :szer="szer"
          :wys="wys"
          :chwyt="!!zrodlo"
          :opis="tr('Podgląd: {co}', {co: nazwa(typ)})"
          @przesun="przesun"
          @skaluj="skaluj"
        />
      </section>
      <section v-if="nieTeraz" class="sekcja mowi" role="status">
        <p class="uwaga"><Ikona znak="zegar" /> {{ nieTeraz }}</p>
      </section>
      <section v-else class="sekcja plik">
        <input ref="plik" type="file" accept="image/*" hidden @change="wybrano" />
        <button type="button" class="guzik" :class="{pelny: !zrodlo}" data-start @click="plik?.click()">
          <Ikona znak="aparat" /> {{ zrodlo ? tr('Inna grafika') : tr('Wybierz grafikę') }}
        </button>
        <label v-if="zrodlo" class="suwak">
          <Ikona znak="lupa" />
          <input
            v-model.number="uloz.skala"
            type="range"
            :min="calosc"
            :max="ZBLIZENIE"
            step="0.01"
            :aria-label="tr('Powiększenie')"
            @input="kadruj"
          />
        </label>
        <p v-else class="cicho">{{ tr('Zdjęcie albo rysunek, z telefonu lub z dysku.') }}</p>
      </section>
      <button v-if="!baner && moje?.length" type="button" class="wiersz niski" @click="otworzMoje()">
        <span class="kto">
          {{ tr('Moje banery') }}
          <small v-if="bezMiejsca.length" class="wola">{{ tr('{n} {n|czeka|czekają|czeka} na miejsce', {n: bezMiejsca.length}) }}</small>
        </span>
        <Ikona znak="dalej" />
      </button>
      <p v-if="nieostra" class="cicho drobna">{{ tr('To mała grafika, z bliska będzie nieostra.') }}</p>
      <section v-if="baner?.ozdoba == null" class="sekcja">
        <h3>{{ nazwa(typ) }}</h3>
        <p class="zart">{{ tr(NOSNIKI.get(typ)!.joke) }}</p>
        <ul ref="polka" class="nosniki" :aria-label="tr('Na czym ma wisieć')">
          <li v-for="t in TABLICE" :key="t.id">
            <button type="button" :aria-pressed="typ === t.id" :aria-label="tr(t.name)" :title="tr(t.name)" @click="typ = t.id">
              <Obraz :klucz="`baner ${t.id}`" :ksztalt="() => ozdobaModel(t.id).shape" widok="skos" :szer="92" :wys="78" />
            </button>
          </li>
        </ul>
      </section>
    </template>

    <template v-else-if="tryb === 'lista'">
      <section class="sekcja">
        <button v-for="b in moje" :key="b.id" type="button" class="wiersz" data-start @click="openPanel({kind: 'baner', id: b.id})">
          <Obraz :klucz="`baner ${b.type}`" :ksztalt="() => ozdobaModel(b.type).shape" widok="skos" :szer="78" :wys="62" />
          <span class="kto">
            <strong>{{ nazwa(b.type) }}</strong>
            <small :class="{wola: czekaNaMiejsce(b)}">{{ wLiscie(b) }}</small>
          </span>
          <Ikona znak="dalej" />
        </button>
      </section>
    </template>

    <template v-else-if="tryb === 'moj' && baner && stan">
      <section class="scena niebo">
        <PodgladBanera :type="baner.type" :obraz="grafika" :szer="szer" :wys="wys" :opis="tr('Podgląd: {co}', {co: nazwa(baner.type)})" />
      </section>
      <section class="sekcja mowi" role="status">
        <h3>{{ stan.tytul }}</h3>
        <p>{{ opisStanu }}</p>
        <p v-if="czas">{{ czas }}</p>
        <p v-if="baner.why" class="uwaga">
          <Ikona znak="krzyk" />
          <span>{{ tr('Odrzucona grafika: {powod}.', {powod: tr(POWODY[baner.why])}) }} {{ baner.note }}</span>
        </p>
      </section>
      <section v-if="!odstepuje" class="sekcja rzad">
        <button v-if="naKadr && baner.state !== 'pusty' && !nieTeraz" type="button" class="guzik" @click="zmien">
          {{ tr('Zmień grafikę') }}
        </button>
        <button v-if="baner.ozdoba !== null" type="button" class="guzik" :disabled="zajety" @click="doMagazynu(baner)">
          {{ tr('Zdejmij do magazynu') }}
        </button>
        <button v-if="baner.state === 'szkic'" type="button" class="guzik grozny" :disabled="zajety" @click="doKosza(baner)">
          {{ tr('Wyrzuć') }}
        </button>
        <button
          v-if="doPrzedluzenia && !baner.stop && baner.ozdoba === null && baner.state !== 'minal'"
          type="button"
          class="guzik"
          @click="kup('baner-dalej', String(baner.id))"
        >
          {{ tr('Przedłuż') }}
        </button>
        <button v-if="zwrot" type="button" class="guzik" @click="odstepuje = true">{{ tr('Odstąp od umowy') }}</button>
        <button type="button" class="guzik" @click="openPanel({kind: 'baner', id: 0})">{{ tr('Moje banery') }}</button>
      </section>
      <p v-if="doPrzedluzenia && baner.stop" class="cicho">{{ say(baner.stop) }}</p>
      <p v-else-if="zwrot && !odstepuje" class="cicho">{{ tr('Odstąpić od umowy możesz do {data}.', {data: zwrot.data}) }}</p>
    </template>

    <template v-else-if="tryb === 'cudzy' && ozdoba">
      <section class="scena niebo">
        <PodgladBanera :type="ozdoba.type" :obraz="grafika" :szer="szer" :wys="wys" :opis="tr('Podgląd: {co}', {co: nazwa(ozdoba.type)})" />
      </section>
      <section class="sekcja">
        <template v-if="zglasza">
          <h3>{{ tr('Co jest z nim nie tak?') }}</h3>
          <button v-for="(co, id) in POWODY" :key="id" type="button" class="wiersz niski" :disabled="zajety" @click="zglosZa(id)">
            {{ tr(co) }}
          </button>
        </template>
        <template v-else>
          <p>{{ ozdoba.image ? tr('Tę grafikę wgrał inny gracz.') : tr('Ktoś ma tu plany. Grafiki na razie nie ma.') }}</p>
          <div class="rzad">
            <button v-if="ozdoba.image" type="button" class="guzik" data-start @click="zglasza = true">{{ tr('Zgłoś') }}</button>
            <button v-if="naMoimPolu" type="button" class="guzik" @click="act({t: 'zabierz-ozdobe', id: ozdoba.id})">
              {{ tr('Zdejmij z mojej działki') }}
            </button>
            <button v-if="uslugi.banery" type="button" class="guzik" @click="openPanel({kind: 'baner', id: 0, type: ozdoba.type})">
              {{ tr('Chcę taki sam') }}
            </button>
          </div>
        </template>
      </section>
    </template>

    <template v-if="tryb === 'moj' && baner && odstepuje && zwrot" #dol>
      <h3>{{ tr('Odstępujesz od umowy?') }}</h3>
      <p>
        {{ tr('Z ostatniej wpłaty wraca {kwota}.', {kwota: zwrot.kwota}) }}
        {{ baner.months > 1 ? tr('Baner będzie wisiał o miesiąc krócej.') : tr('Baner zniknie od razu.') }}
      </p>
      <div class="rzad">
        <button type="button" class="guzik grozny" :disabled="zajety" @click="odstepujZa(baner)">{{ tr('Potwierdź odstąpienie') }}</button>
        <button type="button" class="guzik" data-start @click="odstepuje = false">{{ tr('Zostaje') }}</button>
      </div>
    </template>
    <template v-else-if="tryb && tryb !== 'cudzy' && nieTeraz" #dol>
      <p v-if="tryb !== 'kadr'" class="uwaga" role="status"><Ikona znak="zegar" /> {{ nieTeraz }}</p>
      <button type="button" class="guzik pelny szeroki" data-start @click="openPanel(null)">{{ tr('Wracam do gry') }}</button>
    </template>
    <template v-else-if="tryb === 'kadr'" #dol>
      <button type="button" class="guzik pelny szeroki" :disabled="!zrodlo || zajety" @click="dalej">
        {{ baner?.state && baner.state !== 'szkic' ? tr('Wyślij do akceptacji') : tr('Do kasy · {cena} za miesiąc', {cena}) }}
      </button>
      <p class="cicho">
        {{
          baner?.state && baner.state !== 'szkic'
            ? tr('Bez dopłaty. Inni zobaczą ją, gdy ktoś ją zatwierdzi.')
            : tr('Potem stawiasz go na swojej działce. Płacisz raz, nic nie pobierze się samo. Bez akceptacji pieniądze wracają do ciebie.')
        }}
      </p>
    </template>
    <template v-else-if="tryb === 'lista' && uslugi.banery" #dol>
      <button type="button" class="guzik pelny szeroki" @click="kadruje = true">{{ tr('Nowy baner · {cena} za miesiąc', {cena}) }}</button>
    </template>
    <template v-else-if="tryb === 'moj' && baner && (naKadr || baner.state === 'minal')" #dol>
      <button v-if="baner.state === 'szkic'" type="button" class="guzik pelny szeroki" data-start @click="kup('baner', String(baner.id))">
        {{ tr('Do kasy · {cena} za miesiąc', {cena}) }}
      </button>
      <template v-else-if="doPrzedluzenia && !baner.stop && (baner.ozdoba !== null || baner.state === 'minal')">
        <button type="button" class="guzik pelny szeroki" data-start @click="kup('baner-dalej', String(baner.id))">
          {{ tr('Przedłuż · {cena} za miesiąc', {cena}) }}
        </button>
        <p class="cicho">{{ tr('Płacisz raz. Nic nie pobierze się samo.') }}</p>
      </template>
      <button v-else-if="baner.state === 'pusty'" type="button" class="guzik pelny szeroki" data-start @click="zmien">
        {{ tr('Wybierz grafikę') }}
      </button>
      <button
        v-else-if="baner.ozdoba === null && baner.state !== 'minal'"
        type="button"
        class="guzik pelny szeroki"
        data-start
        @click="postaw(baner)"
      >
        {{ tr('Postaw na swojej działce') }}
      </button>
      <button v-else type="button" class="guzik pelny szeroki" data-start @click="openPanel(null)">{{ tr('Wracam do gry') }}</button>
    </template>
  </Arkusz>
</template>

<style scoped>
.scena {
  display: grid;
  place-items: center;
  margin: 0 -16px;
  padding: 14px 16px 6px;
}

.plik {
  display: flex;
  align-items: center;
  gap: 14px;
}

.plik .guzik {
  flex: none;
}

.suwak {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 10px;
  min-width: 0;
  color: var(--szary);
}

.scena + .sekcja {
  border-top: 0;
}

.drobna {
  margin: -8px 0 12px;
}

.zart {
  margin-bottom: 10px;
}

.nosniki {
  display: flex;
  gap: 6px;
  margin: 0 -16px;
  padding: 2px 16px 10px;
  overflow-x: auto;
  scroll-snap-type: x proximity;
  scrollbar-width: thin;
}

.nosniki li {
  flex: none;
  scroll-snap-align: center;
}

.nosniki button {
  display: block;
  padding: 5px;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
}

.nosniki [aria-pressed='true'] {
  background: var(--granat);
  box-shadow: 0 3px 0 var(--granat-c);
}

.kto {
  display: grid;
  flex: 1;
  gap: 2px;
}

.kto strong {
  font: 720 20px/1.05 var(--napis);
}

.kto small {
  color: var(--szary);
  font-size: 15px;
}

.kto .wola {
  color: var(--czerwien-c);
  font-weight: 650;
}

.mowi {
  display: grid;
  gap: 6px;
}

.mowi h3 {
  margin: 0;
}

.niski {
  min-height: 46px;
  font-size: 17px;
}

.rzad {
  margin-top: 12px;
}

.sekcja.rzad {
  margin-top: 0;
}

.szeroki {
  width: 100%;
  min-height: 54px;
  font-size: 23px;
}

footer .uwaga {
  margin-bottom: 11px;
}

footer .cicho {
  margin-top: 6px;
  text-align: center;
}

.ciasno .scena {
  padding: 6px 16px 0;
}

/* Na telefonie nośniki mają być widoczne od razu, a ich nazwę mówi obrazek */
.ciasno .plik {
  padding: 10px 0 8px;
}

.ciasno .plik + .sekcja {
  padding: 0;
  border: 0;
}

.ciasno .plik + .sekcja > :is(h3, .zart) {
  display: none;
}
</style>
