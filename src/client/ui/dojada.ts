import {computed, ref, shallowRef} from 'vue'
import {STATEK_LIST} from '../../shared/catalog/statki.ts'
import {VEHICLE_LIST} from '../../shared/catalog/vehicles.ts'
import {lang, tr} from '../../shared/i18n/tlumacz.ts'
import type {Action, ActionResult, Dojazd, Dojazdy} from '../../shared/protocol.ts'
import {fold} from '../../shared/slownictwo.ts'

/**
 * Lista pojazdów, które mogą dojechać na przystanek. Bywa ich kilkaset, a serwer musi obejrzeć całą sieć, więc dopóki nikt nie
 * otworzy tej zakładki, nie idzie do niego ani jedno pytanie.
 */

export type Karta = 'stoja' | 'dojada'
type Pytaj = (a: Extract<Action, {t: 'dojada'}>) => Promise<ActionResult>

export const KROK = 40
/** Tyle wierszy daje najwyżej serwer; resztę znajduje się po nazwie */
const NAJWIECEJ = 400
/** Pojazdy jadą dalej, więc otwarta lista co jakiś czas odświeża się sama */
const CO_ILE = 10_000
/** Serwer liczy na raty: tyle przerwy między pytaniami i tyle pytań, zanim uzna się, że coś poszło nie tak */
const PRZERWA = 40
const PROB = 400
/** Tyle ciszy na klawiaturze znaczy, że ktoś skończył pisać */
const PISZE = 250

const chwila = (ms: number): Promise<void> => new Promise(dalej => setTimeout(dalej, ms))

/** Pojazd bez własnej nazwy nazywa się tak jak jego rodzaj, a serwer zna rodzaje tylko po polsku */
function rodzaje(szukane: string): string[] {
  if (lang() === 'pl') return []
  return [...VEHICLE_LIST, ...STATEK_LIST].filter(v => fold(tr(v.name)).includes(szukane)).map(v => v.id)
}

export function listaDojazdow(station: number, pytaj: Pytaj) {
  const karta = ref<Karta>('stoja')
  const wynik = shallowRef<Dojazdy | null>(null)
  const laduje = ref(false)
  const blad = ref(false)
  const szukane = ref('')
  const moje = ref(false)
  const ile = ref(KROK)
  /** Tylko ostatnie pytanie ma prawo coś zmienić */
  let numer = 0
  let zegar: ReturnType<typeof setTimeout> | undefined

  function zaplanuj(ms: number): void {
    clearTimeout(zegar)
    zegar = setTimeout(() => void pobierz(), ms)
  }

  async function pobierz(): Promise<void> {
    clearTimeout(zegar)
    const moj = ++numer
    laduje.value = true
    const szukaj = fold(szukane.value)
    const typy = szukaj ? rodzaje(szukaj) : []
    let jest: Dojazdy | undefined
    for (let raz = 0; raz < PROB && !jest; raz++) {
      if (raz) await chwila(PRZERWA)
      if (moj !== numer) return
      const co = await pytaj({
        t: 'dojada',
        station,
        ile: ile.value,
        ...(szukaj && {szukaj}),
        ...(typy.length && {typy}),
        ...(moje.value && {moje: true})
      })
      if (moj !== numer) return
      if (!co.ok) break
      jest = co.dojazdy
    }
    laduje.value = false
    blad.value = !jest
    if (jest) wynik.value = jest
    zaplanuj(CO_ILE)
  }

  function zamknij(): void {
    numer++
    clearTimeout(zegar)
    laduje.value = false
  }

  return {
    karta,
    wynik,
    laduje,
    blad,
    szukane,
    moje,
    /** Ile jeszcze da się dołożyć do listy i ilu trzeba już szukać po nazwie */
    wiecej: computed(() => Math.max(0, Math.min(NAJWIECEJ, wynik.value?.pasuje ?? 0) - (wynik.value?.lista.length ?? 0))),
    zaDuzo: computed(() => (wynik.value?.pasuje ?? 0) > NAJWIECEJ && wynik.value!.lista.length >= NAJWIECEJ),
    otworz(k: Karta): void {
      if (karta.value === k) return
      karta.value = k
      if (k === 'dojada') void pobierz()
      else zamknij()
    },
    szukaj(tekst: string): void {
      szukane.value = tekst
      ile.value = KROK
      zaplanuj(PISZE)
    },
    tylkoMoje(tak: boolean): void {
      moje.value = tak
      ile.value = KROK
      void pobierz()
    },
    pokazWiecej(): void {
      ile.value = Math.min(NAJWIECEJ, ile.value + KROK)
      void pobierz()
    },
    ponow: () => void pobierz(),
    zamknij
  }
}

/** Dwie grupy z nagłówkami; pustej nie ma */
export const grupy = (lista: readonly Dojazd[], ja: number | undefined): {czyje: 'moje' | 'cudze'; lista: Dojazd[]}[] =>
  [
    {czyje: 'moje' as const, lista: lista.filter(w => w.owner === ja)},
    {czyje: 'cudze' as const, lista: lista.filter(w => w.owner !== ja)}
  ].filter(g => g.lista.length)
