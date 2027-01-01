import {computed, reactive, shallowRef, watch} from 'vue'
import {czekaja, dopisz, kartka, nieznane, type Nowosc, type Wersja, WERSJE} from '../../shared/nowosci/index.ts'
import type {Powrot} from '../../shared/protocol.ts'
import {mowiOBilecie} from '../bilet.ts'
import {actions, ui, wOknie} from '../state.ts'

/**
 * Jedno miejsce, które wie, co świeci tabliczką „Nowe”. Powody są dwa: gracz właśnie do czegoś dorósł (`doszlo`)
 * albo rzecz przyszła z nową wersją gry, a on jej jeszcze nie widział (`swieze`).
 */

// --- Odblokowane przed chwilą ---

/** Co właśnie doszło na półkę i do ikon, a jeszcze się nie przedstawiło. Kto wraca do gry, dostaje wszystko bez fanfar. */
export const doszlo = reactive({polka: [] as string[], ikony: [] as string[]})

/** Tyle świeci podpis „Nowe: Most”, licząc od chwili, gdy go widać */
export const NOWE_MS = 9000

/** Wypatruje, co przybyło na liście. Woła to Interfejs, bo listy znają panele, a panele znają ten plik. */
export function sledz(lista: () => readonly {id: string}[], gdzie: keyof typeof doszlo): void {
  let kto: number | undefined
  let znane = new Set<string>()
  watch(
    () =>
      [
        ui.me?.id,
        lista()
          .map(n => n.id)
          .join()
      ] as const,
    ([id, klucz]) => {
      const teraz = klucz.split(',')
      if (id !== undefined && id === kto) doszlo[gdzie].push(...teraz.filter(n => !znane.has(n)))
      else znane = new Set()
      kto = id
      for (const n of teraz) znane.add(n)
    },
    {immediate: true}
  )
}

// --- Z nową wersją gry ---

/** Bez kasy na serwerze biletu nie ma, a komuś na początku gry jeszcze się o nim nie mówi */
const dlaMnie = (n: Nowosc): boolean => !n.oBilecie || mowiOBilecie()
export const nowosciDlaMnie = (w: Wersja): Nowosc[] => w.nowosci.filter(dlaMnie)

/** Nowości, których ta osoba jeszcze nie widziała, od najnowszej wersji */
export const swieze = computed((): readonly Nowosc[] => (ui.me ? czekaja(ui.me.nowosci).filter(dlaMnie) : []))

/** W którym panelu ogląda się rzecz z katalogu */
const PANEL_RZECZY: Record<string, string> = {pojazd: 'sklep', przystanek: 'stacja', budynek: 'budynki', statek: 'stocznia'}

/** Gdzie nowość się pokazuje: `panel:stacja`, `karta:pociag/kurs`, `przycisk:most`, `rzecz:budynek:zajezdnia` */
export const miejscaNowosci = (n: Nowosc): string[] =>
  n.gdzie.flatMap(g =>
    'przycisk' in g
      ? [`przycisk:${g.przycisk}`]
      : 'rzecz' in g
        ? [`rzecz:${g.rzecz}`, `panel:${PANEL_RZECZY[g.rzecz.split(':')[0]!]}`]
        : [`panel:${g.panel}`, ...(g.karta ? [`karta:${g.panel}/${g.karta}`] : [])]
  )

const poMiejscach = computed(() => {
  const m = new Map<string, Nowosc[]>()
  for (const n of swieze.value) for (const gdzie of new Set(miejscaNowosci(n))) m.set(gdzie, [...(m.get(gdzie) ?? []), n])
  return m
})

/** Co nowego czeka w tych miejscach */
export const czekaTu = (miejsca: readonly string[]): Nowosc[] => [...new Set(miejsca.flatMap(m => poMiejscach.value.get(m) ?? []))]

/**
 * Przycisk świeci, gdy wielka nowość jest w nim samym albo w panelu, który otwiera. Mniejsze przedstawiają się dopiero
 * na miejscu: w dużej wersji mają je prawie wszystkie narzędzia, a gdy świeci wszystko, nie świeci nic.
 */
export const nowyPrzycisk = (id: string, panel?: string): boolean =>
  czekaTu([`przycisk:${id}`, ...(panel === undefined ? [] : [`panel:${panel}`])]).some(n => n.wielka)

let doWyslania = new Set<string>()
let poczta = 0

async function wyslij(): Promise<void> {
  const ids = [...doWyslania]
  doWyslania = new Set()
  const wynik = await actions.act({t: 'obejrzane', ids})
  // Bez sieci zostają na następny raz
  if (!wynik.ok) for (const id of ids) doWyslania.add(id)
}

/** Obejrzane znika na zawsze. Serwer dowiaduje się hurtem, bo kilka nowości naraz to jedna wiadomość. */
export function obejrzane(ids: readonly string[]): void {
  if (!ui.me || !ids.length) return
  ui.me.nowosci = dopisz(ui.me.nowosci, ids)
  for (const id of ids) doWyslania.add(id)
  clearTimeout(poczta)
  poczta = window.setTimeout(() => void wyslij(), 1200)
}

// --- Kartki po wejściu do gry ---

/** Kartka z najnowszą wersją jeszcze czeka na tę osobę */
export const premiera = computed(() => {
  const w = WERSJE[0]!
  const {me} = ui
  return !!me && nowosciDlaMnie(w).length > 0 && nieznane(me.nowosci).includes(w) && !me.nowosci.ids.includes(kartka(w))
})
export const wolneRece = computed(
  () => !wOknie() && !ui.tool && !ui.drive && !ui.chatOpen && ui.me?.riding === null && ui.me.auto === null && ui.me.statek === null
)
/** Podsumowanie nieobecności przychodzi zaraz po wejściu, ale najpierw jest nowa wersja, a dwie kartki naraz to żadna */
export const poraNaPowrot = computed((): Powrot | null => (premiera.value || !wolneRece.value ? null : ui.powrot))

/** Nowość, do której prowadzi „Pokaż”: panel pokazuje ją jeszcze raz, choć była już widziana */
export const pokazywana = shallowRef<Nowosc | null>(null)
/** Nowość, która przedstawia się obok karty celu, bo nie ma swojego panelu albo właśnie się do niej podeszło */
export const obok = shallowRef<Nowosc | null>(null)
