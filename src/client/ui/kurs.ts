import {computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch} from 'vue'
import {type Msg, say} from '../../shared/i18n/tlumacz.ts'
import {type Kurs, MAX_STOPS, type Tryb, trybOf, wstaw} from '../../shared/kursy.ts'
import type {ActionResult, Powod, Reach, ReachStop, Szkic as Droga, Uklad} from '../../shared/protocol.ts'
import {actions, ui} from '../state.ts'
import {dokad, nazwaCelu} from './pamiec.ts'

/** Skąd edytor wie, co się da. Nie wie za to, czym się jedzie: pociągiem, autobusem czy promem. */
export interface Zrodlo {
  /** Kurs, który ten pojazd ma teraz; bez kursu lista jest pusta */
  kurs: () => Kurs & {auto?: true}
  /** Gdzie jest pojazd */
  miejsce: () => {x: number; y: number} | null
  /** Czy pytać serwer: edytor zamknięty albo bez uprawnień nie szuka dróg */
  czynny: () => boolean
  zasieg: (stops: number[], tryb: Tryb, name: string) => Promise<ActionResult>
  uloz: () => Promise<ActionResult>
}

/** To samo dla każdego pojazdu, który jest `Train`: pociągu, tramwaju, autobusu i trolejbusu */
export const zrodloPojazdu = (id: number): Pick<Zrodlo, 'zasieg' | 'uloz'> => ({
  zasieg: (stops, tryb, name) => actions.act({t: 'zasieg', train: id, stops, tryb, ...(name && {name})}),
  uloz: () => actions.act({t: 'uloz-kurs', train: id})
})

interface Szkic {
  stops: number[]
  tryb: Tryb
  /** Kurs pilnuje się sam: dopisuje nowe przystanki na swojej linii */
  auto: boolean
  /** Od kogo jest wzięty i czy z jego numerem linii; po ręcznej zmianie to już inna linia */
  wzor?: {wzor: number; numer: boolean}
}

/** Co ile sekund sprawdzać, czy tory nadal pozwalają na ten kurs */
const CO_ILE = 6000
const PROB = 60
/** Droga na mapę liczy się po trochu: tyle czeka się na następny kawałek i tyle razy pyta */
const DROGA_MS = 200
const DROGA_PROB = 40

const chwila = (ms: number): Promise<void> => new Promise(dalej => setTimeout(dalej, ms))

/** Stan edytora kursu, wspólny dla mapy i listy. Wołać w `setup`. */
export function edytorKursu(z: Zrodlo) {
  const szkic = ref<Szkic | null>(null)
  const kurs = computed((): Szkic => {
    if (szkic.value) return szkic.value
    const {stops, tryb, auto} = z.kurs()
    // Pierwszy kurs układany ręcznie to prawie zawsze linia od końca do końca
    return {stops, tryb: stops.length ? trybOf(tryb) : 'wahadlo', auto: auto === true}
  })
  const zasieg = ref<Reach | null>(null)
  /** Którędy biegnie kurs; przy zmianie zostaje poprzednia droga, aż przyjdzie nowa, żeby mapa nie migała */
  const trasy = shallowRef<readonly Droga[]>([])
  /** Zdanie o ostatnim ułożonym kursie albo powód, czemu się nie dało */
  const wynik = ref<{opis: string; powod: Powod | null} | null>(null)
  const uklada = ref(false)
  /** Przystanki, które podał serwer: panel zna z nich miejsca i nazwy także tam, gdzie gracza nigdy nie było */
  const opisane = reactive(new Map<number, ReachStop>())

  /** Długie liczenie serwer dzieli na raty, żeby nie zatrzymać gry innym, więc pyta się go do skutku */
  async function doSkutku(pytaj: () => Promise<ActionResult>, dalej: () => boolean): Promise<Extract<ActionResult, {ok: true}> | null> {
    for (let raz = 0; raz < PROB; raz++) {
      const co = await pytaj()
      if (!co.ok) return null
      if (!co.pending && !co.reach?.pending) return co
      await chwila(60)
      if (!dalej()) return null
    }
    return null
  }

  const klucz = computed(() => `${kurs.value.tryb} ${kurs.value.stops.join()}`)
  async function zapytaj(name = ''): Promise<Reach | null> {
    const {stops, tryb} = kurs.value
    const teraz = klucz.value
    const co = await doSkutku(
      () => z.zasieg([...stops], tryb, name),
      () => klucz.value === teraz
    )
    for (const s of [...(co?.reach?.stops ?? []), ...(co?.reach?.kurs ?? [])]) opisane.set(s.id, s)
    return co?.reach ?? null
  }

  let pytanie = 0
  async function zbadaj(): Promise<void> {
    if (!z.czynny()) return
    const nr = ++pytanie
    // Cicho, bo to odświeżanie w tle: odmowę zobaczy się przy zatrudnianiu
    for (let raz = 0; raz < DROGA_PROB; raz++) {
      const co = await zapytaj()
      if (nr !== pytanie || !co) return
      zasieg.value = co
      if (co.trasy) return void (trasy.value = co.trasy)
      await chwila(DROGA_MS)
      if (nr !== pytanie || !z.czynny()) return
    }
  }
  /** Przystanki kursu, do których nie da się dojechać, i dlaczego */
  const zle = computed(() => new Map(zasieg.value?.zle?.map(o => [o.id, o.why])))
  /** Czyj jest przystanek; null = mój albo jeszcze nie wiadomo */
  const cudzy = (id: number): string | null => {
    const s = opisane.get(id)
    return s && s.owner !== ui.me?.id ? s.ownerName : null
  }

  async function ulozSam(): Promise<void> {
    if (uklada.value) return
    uklada.value = true
    const co = await doSkutku(z.uloz, () => true)
    uklada.value = false
    if (co?.uklad) przyjmij(co.uklad)
    else if (co?.powod) wynik.value = {opis: '', powod: co.powod}
  }
  function przyjmij({stops, tryb, opis}: Uklad): void {
    for (const s of stops) opisane.set(s.id, s)
    szkic.value = {stops: stops.map(s => s.id), tryb, auto: true}
    wynik.value = {opis: say(opis), powod: null}
  }

  /** Ręczna zmiana: od tej chwili kurs jest gracza i nikt mu nic nie dopisuje */
  function zmien(stops: number[], tryb = kurs.value.tryb): void {
    szkic.value = {stops, tryb, auto: false}
    wynik.value = null
  }
  const gdzie = (id: number): {id: number; name: string; x: number; y: number} | null => {
    const s = opisane.get(id) ?? dokad(id)
    return s ? {id, name: s.name, x: s.x, y: s.y} : null
  }
  const pelny = computed(() => kurs.value.stops.length >= MAX_STOPS)
  /** W pętli można stanąć dwa razy na tej samej stacji, byle nie raz za razem */
  const mozeDojsc = (id: number): boolean =>
    !pelny.value && (kurs.value.tryb === 'wahadlo' ? !kurs.value.stops.includes(id) : kurs.value.stops.at(-1) !== id)
  function dodaj(id: number): void {
    if (!mozeDojsc(id)) return
    const {stops, tryb} = kurs.value
    const nowy = gdzie(id)
    const lista = stops.map(gdzie)
    const znane = nowy !== null && lista.every(s => s !== null)
    zmien(znane ? wstaw(lista, nowy, tryb).map(s => s.id) : [...stops, id])
  }
  const usun = (i: number): void => zmien(kurs.value.stops.toSpliced(i, 1))
  /** Stuknięcie w przystanek na mapie: dokłada go albo zdejmuje */
  function przelacz(id: number): void {
    const i = kurs.value.stops.lastIndexOf(id)
    if (i < 0) dodaj(id)
    else usun(i)
  }
  function przesun(z: number, na: number): void {
    if (z === na) return
    const stops = [...kurs.value.stops]
    stops.splice(na, 0, ...stops.splice(z, 1))
    zmien(stops)
  }
  function ustawTryb(tryb: Tryb): void {
    if (tryb === kurs.value.tryb) return
    // W wahadle każdy przystanek jest na liście raz, bo i tak staje się przy nim w obie strony
    zmien(tryb === 'wahadlo' ? [...new Set(kurs.value.stops)] : [...kurs.value.stops], tryb)
  }

  const zmieniony = computed(() => {
    if (!szkic.value) return false
    const {stops, tryb, auto} = z.kurs()
    return szkic.value.stops.join() !== stops.join() || szkic.value.tryb !== trybOf(tryb) || szkic.value.auto !== (auto === true)
  })
  function porzuc(): void {
    szkic.value = null
    wynik.value = null
  }

  const naMapie = computed(() => kurs.value.stops.flatMap(id => gdzie(id) ?? []))
  const nazwa = (id: number): string => opisane.get(id)?.name ?? nazwaCelu(id)

  /** Bez kursu gra od razu podpowiada najlepszy, więc zatrudnienie to jedno kliknięcie */
  function zacznij(): void {
    if (!z.czynny()) return
    if (!z.kurs().stops.length && !szkic.value) void ulozSam()
    void zbadaj()
  }
  // Także po zwolnieniu maszynisty, bo razem z nim znika kurs
  watch([z.czynny, () => !z.kurs().stops.length], zacznij)
  watch(klucz, zbadaj)
  let zegar = 0
  onMounted(() => {
    zacznij()
    zegar = window.setInterval(zbadaj, CO_ILE)
  })
  onBeforeUnmount(() => clearInterval(zegar))

  return {
    kurs,
    zasieg,
    trasy: computed(() => (kurs.value.stops.length > 1 ? trasy.value : [])),
    zle,
    cudzy,
    wynik,
    uklada,
    zmieniony,
    naMapie,
    pelny,
    miejsce: z.miejsce,
    teraz: computed(() => (szkic.value ? null : z.kurs().next)),
    nazwa,
    zapytaj,
    ulozSam,
    zmien,
    dodaj,
    mozeDojsc,
    usun,
    przelacz,
    przesun,
    ustawTryb,
    porzuc,
    /** Kurs innego pojazdu jako szkic, do obejrzenia przed zapisaniem */
    wez: (stops: number[], tryb: Tryb, auto: boolean, wzor: {wzor: number; numer: boolean}, opis: Msg): void => {
      szkic.value = {stops: [...stops], tryb, auto, wzor}
      wynik.value = {opis: say(opis), powod: null}
    },
    /** Do dołożenia przy zapisie: z czyjego kursu jest ten szkic */
    wzor: (): {wzor?: number; numer?: boolean} => szkic.value?.wzor ?? {}
  }
}

export type Edytor = ReturnType<typeof edytorKursu>
