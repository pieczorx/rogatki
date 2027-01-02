import {OFFLINE_MS, xpForLevel} from '../../shared/balance.ts'
import {BUILDING_LIST, buildingType, BUILDINGS} from '../../shared/catalog/buildings.ts'
import {ITEMS, SHELVES} from '../../shared/catalog/rzeczy.ts'
import {locale, msg, say, tr} from '../../shared/i18n/tlumacz.ts'
import type {PlaceInfo} from '../../shared/protocol.ts'
import type {Punkty, ZrodloPunktow} from '../../shared/punkty.ts'
import {type Rada, sumaPunktow} from '../../shared/rady.ts'
import {bezBiletu} from '../bilet.ts'
import {odkryte} from '../odkrywanie.ts'
import {openPanel, type Panel, ui} from '../state.ts'
import type {NazwaBryly} from './bryly.ts'
import {nowosci} from './cele.ts'
import {doMiejsca, prowadz} from './drogowskaz.ts'
import {kwota, liczba, odmien, zl} from './slowa.ts'

/** Słowa i rachunki ekranu poziomu. Liczby przysyła serwer (server/sim/rady.ts), a tu robią się z nich zdania. */

// --- Skąd są punkty ---

export interface Grupa {
  id: string
  nazwa: string
  ikona: string
  /** Kolor należy do źródła, a nie do miejsca na liście. W tej kolejności sąsiednie wagony odróżni też daltonista. */
  kolor: string
  zrodla: readonly ZrodloPunktow[]
}
export const GRUPY: readonly Grupa[] = [
  {id: 'pasazerowie', nazwa: tr('Pasażerowie'), ikona: 'ludzie', kolor: '#2f6fb5', zrodla: ['pasazerowie']},
  {id: 'czynsz', nazwa: tr('Czynsz'), ikona: 'dom', kolor: '#d2561f', zrodla: ['czynsz']},
  {id: 'towary', nazwa: tr('Towary'), ikona: 'towary', kolor: '#1f9a63', zrodla: ['towary']},
  {id: 'misje', nazwa: tr('Misje i zlecenia'), ikona: 'misja', kolor: '#8d4bbd', zrodla: ['misje']},
  {id: 'budowa', nazwa: tr('Budowa i zakupy'), ikona: 'buduj', kolor: '#b97f00', zrodla: ['budowa', 'ziemia', 'tabor']},
  {id: 'cele', nazwa: tr('Cele'), ikona: 'cel', kolor: '#cf3d6e', zrodla: ['cele']},
  {id: 'przygody', nazwa: tr('Przygody'), ikona: 'mapa', kolor: '#0095a0', zrodla: ['przygody']},
  {id: 'inne', nazwa: tr('Cała reszta'), ikona: 'gwiazda', kolor: '#6b7184', zrodla: ['sekrety', 'inne']}
]

export interface Kawalek extends Grupa {
  ile: number
  /** Część wszystkiego, 0-1 */
  czesc: number
}
/** W stałej kolejności, bez źródeł, które nic nie dały */
export function kawalki(punkty: Punkty): Kawalek[] {
  const razem = sumaPunktow(punkty)
  return GRUPY.map(g => {
    const ile = g.zrodla.reduce((sum, z) => sum + (punkty[z] ?? 0), 0)
    return {...g, ile, czesc: razem ? ile / razem : 0}
  }).filter(k => k.ile >= 0.5)
}

/** Udział na liście. Zero procent przy czymś, co jednak coś dało, wyglądałoby jak pomyłka. */
export const procent = (czesc: number): string => (czesc < 0.01 ? '<1%' : `${Math.round(czesc * 100)}%`)

// --- Ile to potrwa ---

/** Dwie cyfry znaczące: 80 412 na godzinę to dalej „około 80 tysięcy”, a nie pomiar */
export function okolo(n: number): number {
  if (n < 10) return Math.round(n)
  const rzad = 10 ** Math.floor(Math.log10(n) - 1)
  return Math.round(n / rzad) * rzad
}

/** Ile gry brakuje do awansu przy takim tempie, bez udawanej dokładności; null, gdy tempa nie ma */
export function zaIle(brakuje: number, tempo: number | null): string | null {
  if (!tempo || tempo < 1) return null
  const minut = (brakuje * 60) / tempo
  if (minut < 7) return tr('kilka minut')
  const po = minut < 60 ? 5 : minut < 600 ? 10 : 60
  const okragle = Math.round(minut / po) * po
  const [h, m] = [Math.floor(okragle / 60), okragle % 60]
  if (h >= 200) return tr('ponad 200 h')
  return h ? (m ? tr('ok. {h} h {m} min', {h, m}) : tr('ok. {h} h', {h})) : tr('ok. {m} min', {m})
}

export const mnozy = (k: number): string => `×${k.toLocaleString(locale(), {maximumFractionDigits: 2})}`

// --- Rady ---

export interface Slowa {
  tytul: string
  opis: string
  /** Rzecz ze sklepu, budynek albo figurka */
  obraz: {rzecz: string} | {budynek: string} | {bryla: NazwaBryly}
  cena?: number
  guzik?: {tekst: string; ikona: string; rob: () => void}
}

const otworz = (p: Panel, tekst: string, ikona: string): Slowa['guzik'] => ({tekst, ikona, rob: () => openPanel(p)})
const doSklepu = (sklep: PlaceInfo | null): Slowa['guzik'] =>
  sklep
    ? {tekst: tr('Prowadź', undefined, 'do sklepu'), ikona: 'strzalka', rob: () => prowadz(sklep)}
    : otworz({kind: 'budynki', grupa: 'sklep'}, tr('Postaw sklep'), 'budynki')
/** Gdy gracz nie zna jeszcze żadnego sklepu z tą rzeczą, dowiaduje się, jak taki sklep się nazywa */
function gdzie(id: string, sklep: PlaceInfo | null): string {
  if (sklep) return tr('Kupisz w: {sklep}.', {sklep: msg(buildingType(sklep.type).name)})
  const sklepy = Object.keys(SHELVES).filter(b => SHELVES[b]!.includes(id) && BUILDINGS.has(b) && !bezBiletu('budynek', b))
  const nazwy = sklepy
    .slice(0, 2)
    .map(b => tr(buildingType(b).name))
    .join(', ')
  return tr('Szukaj szyldu: {sklepy}. Możesz też postawić własny.', {sklepy: nazwy})
}

export function slowaRady(r: Rada): Slowa {
  switch (r.co) {
    case 'rzecz': {
      const {name, perk} = ITEMS.get(r.id)!
      const n = Math.round((perk!.k - 1) * 100)
      return {
        tytul: tr('Kup raz na zawsze: {co}', {co: msg(name)}),
        opis: `${tr('Każdy punkt większy o {n}%, także wtedy, gdy cię nie ma.', {n})} ${gdzie(r.id, r.sklep)}`,
        obraz: {rzecz: r.id},
        cena: r.cena,
        guzik: doSklepu(r.sklep)
      }
    }
    case 'jedzenie':
      return {
        tytul: tr('Zjedz: {co}', {co: msg(ITEMS.get(r.id)!.name)}),
        opis: `${tr('Przez {n} min wszystkie punkty {k}. Najlepiej tuż przed końcem dużej budowy.', {n: r.minut, k: mnozy(r.k)})} ${gdzie(r.id, r.sklep)}`,
        obraz: {rzecz: r.id},
        cena: r.cena,
        guzik: doSklepu(r.sklep)
      }
    case 'szkola': {
      const {name, effect} = buildingType(r.typ)
      const nazwa = tr('Miejsce na szkołę')
      return {
        tytul: tr('Postaw przy domach: {co}', {co: msg(name)}),
        opis: tr('Czynsz bez zmian, a punktów z niego o {p}% więcej. {n|Skorzysta|Skorzystają|Skorzysta} {n} {n|dom|domy|domów}.', {
          p: Math.round(effect!.power * 100),
          n: r.domy
        }),
        obraz: {budynek: r.typ},
        cena: r.cena,
        guzik: {
          tekst: tr('Pokaż miejsce'),
          ikona: 'strzalka',
          rob: () => doMiejsca(r.x, r.y, nazwa)
        }
      }
    }
    case 'pojazdy': {
      const n = r.garaz + r.bezMaszynisty + r.bezPunktow
      const czemu = [
        r.garaz && tr('{n} w garażu', {n: r.garaz}),
        r.bezMaszynisty && tr('{n} bez maszynisty', {n: r.bezMaszynisty}),
        r.bezPunktow && tr('{n} od godziny nic nie {n|dowozi|dowożą|dowozi}', {n: r.bezPunktow})
      ].filter(Boolean)
      return {
        tytul: tr('{n} {n|pojazd stoi|pojazdy stoją|pojazdów stoi} bez zajęcia', {n}),
        opis: `${czemu.join(', ')}.`,
        obraz: {bryla: 'pociagi'},
        ...(odkryte('pociagi', ui.me) && {guzik: otworz({kind: 'pociagi'}, tr('Moje pojazdy'), 'pociagi')})
      }
    }
    case 'miejsce':
      return {
        tytul: tr('Kup jeszcze jeden pojazd'),
        opis: tr('Masz miejsce na {n} {n|pojazd|pojazdy|pojazdów}, a każdy, który pracuje, daje średnio właśnie tyle.', {n: r.wolne}),
        obraz: {bryla: 'pociagi'},
        ...(odkryte('pociagi', ui.me) && {guzik: otworz({kind: 'pociagi'}, tr('Moje pojazdy'), 'pociagi')})
      }
    case 'kasa':
      return {
        tytul: tr('Zbuduj coś za {ile}', {ile: kwota(okolo(r.kwota))}),
        opis: tr('Pieniądze leżą, a domy mogłyby zarabiać. Za samo budowanie wpadnie od razu {n} pkt, potem punkty z czynszu.', {
          n: liczba(okolo(r.zaraz))
        }),
        obraz: {bryla: 'moneta'},
        guzik: otworz({kind: 'budynki'}, tr('Budynki'), 'budynki')
      }
    case 'cel':
      return {
        tytul: say(r.cel),
        opis: r.brakuje > 0 ? tr('To twój cel. Zostało {n}.', {n: liczba(Math.ceil(r.brakuje))}) : tr('To twój cel.'),
        obraz: {bryla: 'cel'},
        guzik: otworz({kind: 'cele'}, tr('Cele'), 'cel')
      }
    case 'linia':
      return {
        tytul: tr('Połącz dwa przystanki'),
        opis: tr('Każdy pasażer, którego dowiezie twój pojazd, to jeden punkt.'),
        obraz: {bryla: 'tory'}
      }
    case 'maszynista':
      return {
        tytul: tr('Zatrudnij maszynistę'),
        opis: tr('Pojazd wozi wtedy ludzi sam i zbiera punkty jeszcze {n} godzin po twoim wyjściu z gry.', {n: OFFLINE_MS / 3_600_000}),
        obraz: {bryla: 'maszynista'},
        ...(odkryte('pociagi', ui.me) && {guzik: otworz({kind: 'pociagi'}, tr('Moje pojazdy'), 'pociagi')})
      }
    case 'dom':
      return {
        tytul: tr('Postaw dom'),
        opis: tr('Punkty są za gotowy budynek, a potem co chwilę za czynsz.'),
        obraz: {bryla: 'dom'},
        guzik: otworz({kind: 'budynki'}, tr('Budynki'), 'budynki')
      }
  }
}

/** Zysk na zielonej plakietce; pusty, gdy nie ma czego obiecywać */
export function zysk(r: Rada): string {
  if (r.ile < 1) return ''
  const n = liczba(okolo(r.ile))
  if (r.na === 'raz') return r.co === 'jedzenie' ? tr('+{n} za sztukę', {n}) : tr('+{n} od razu', {n})
  return r.co === 'kasa' ? tr('do +{n} / h', {n}) : tr('+{n} / h', {n})
}
export const cenaRady = (cena: number): string => zl(cena)

// --- Co dalej ---

export interface Przystanek {
  poziom: number
  /** Tyle punktów od teraz */
  za: number
  rzeczy: {klucz: string; nazwa: string; bryla?: NazwaBryly; budynek?: string; pojazd?: ReturnType<typeof nowosci>['pojazdy'][number]}[]
}
/** Kilka następnych poziomów i to, co z nimi przyjdzie */
export function przystanki(poziom: number, xp: number, ile: number): Przystanek[] {
  return Array.from({length: ile}, (_, i) => {
    const nr = poziom + i + 1
    const {narzedzia, pojazdy, limity} = nowosci(nr)
    const budynki = BUILDING_LIST.filter(b => b.level === nr && b.price !== null && !bezBiletu('budynek', b.id)).toSorted(
      (a, b) => (b.price ?? 0) - (a.price ?? 0)
    )
    return {
      poziom: nr,
      za: Math.max(0, Math.ceil(xpForLevel(nr) - xp)),
      rzeczy: [
        ...narzedzia.map(n => ({klucz: n.nazwa, nazwa: n.nazwa, bryla: n.bryla})),
        ...(pojazdy[0]
          ? [
              {
                klucz: 'pojazdy',
                nazwa: `${pojazdy.length} ${odmien(pojazdy.length, 'nowy pojazd', 'nowe pojazdy', 'nowych pojazdów')}`,
                pojazd: pojazdy[0]
              }
            ]
          : []),
        ...(budynki[0]
          ? [
              {
                klucz: 'budynki',
                nazwa: `${budynki.length} ${odmien(budynki.length, 'nowy budynek', 'nowe budynki', 'nowych budynków')}`,
                budynek: budynki[0].id
              }
            ]
          : []),
        ...limity.map(l => ({klucz: l.bryla, nazwa: l.nazwa, bryla: l.bryla}))
      ]
    }
  })
}

// --- Pętla torów dookoła liczby ---

/** Połowa szerokości pętli; rysunek ma środek w zerze */
export const PETLA = 100
const ROG = PETLA * Math.tan(Math.PI / 8)
/** Foremny ośmiokąt od środka górnego boku, zgodnie z zegarem */
const naroza = (r: number): [number, number][] => {
  const k = (r * ROG) / PETLA
  return [
    [0, -r],
    [k, -r],
    [r, -k],
    [r, k],
    [k, r],
    [-k, r],
    [-r, k],
    [-r, -k],
    [-k, -r],
    [0, -r]
  ]
}
export const osmiokat = (r: number): string =>
  `M${naroza(r)
    .map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`)
    .join('L')}Z`

const PUNKTY = naroza(PETLA)
const ODCINKI = PUNKTY.slice(1).map(([x, y], i) => Math.hypot(x - PUNKTY[i]![0], y - PUNKTY[i]![1]))
const DLUGOSC = ODCINKI.reduce((a, b) => a + b, 0)
export const dlugoscPetli = DLUGOSC

/** Miejsce na pętli po przejechaniu `droga` jednostek od startu */
export function naPetli(droga: number): [number, number] {
  let zostalo = ((droga % DLUGOSC) + DLUGOSC) % DLUGOSC
  for (const [i, dl] of ODCINKI.entries()) {
    if (zostalo > dl && i < ODCINKI.length - 1) {
      zostalo -= dl
      continue
    }
    const [a, b] = [PUNKTY[i]!, PUNKTY[i + 1]!]
    const t = zostalo / dl
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  }
  return PUNKTY[0]!
}

/** Ustawienie wagonu, którego środek jest w tym miejscu: oba wózki stoją na szynach, więc na zakręcie skręca płynnie */
export function wagonNaPetli(droga: number, rozstaw: number): string {
  const [x1, y1] = naPetli(droga - rozstaw / 2)
  const [x2, y2] = naPetli(droga + rozstaw / 2)
  const kat = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI
  return `translate(${((x1 + x2) / 2).toFixed(2)} ${((y1 + y2) / 2).toFixed(2)}) rotate(${kat.toFixed(1)})`
}
