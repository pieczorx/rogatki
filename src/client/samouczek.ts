import {reactive} from 'vue'
import {gotowy} from '../shared/budowy.ts'
import {buildingType} from '../shared/catalog/buildings.ts'
import {pocketWorth} from '../shared/finds.ts'
import {GOALS, type GoalSpot, goalAt} from '../shared/goals.ts'
import {homeOf} from '../shared/handel.ts'
import type {BuildingInfo} from '../shared/protocol.ts'
import {tr} from '../shared/i18n/tlumacz.ts'
import {PROMIEN_TRAGARZA} from '../shared/transport.ts'
import {aboard, cargoOf} from '../shared/zapelnienie.ts'
import {stacjaPociagu} from './ahead.ts'
import {doCelu, firstHome, niesieTowar} from './doCelu.ts'
import {sprawy} from './misje.ts'
import {party} from './party.ts'
import {BIEG, profile} from './profile.ts'
import {type Panel, type Prompt, ui} from './state.ts'
import {polaczenia, rampyBlisko} from './transport.ts'
import {trop} from './trop.ts'
import {POLKI} from './ui/budynki.ts'
import {NARZEDZIA, wybrane} from './ui/narzedzia.ts'
import {znaneStacje} from './ui/pamiec.ts'
import {uklad} from './ui/uklad.ts'
import {world} from './world.ts'

/**
 * Samouczek bez okien: jedno zdanie o tym, co kliknąć teraz, i ramka wokół tego przycisku. Zdanie wynika z tego, co jest
 * na ekranie, więc kto zrobi coś innego, dostaje następny krok z miejsca, w którym stoi, a nie odmowę.
 */
export interface Krok {
  tekst: string
  /** Selektory przycisków do wskazania; ramka obejmuje pierwszy, który widać */
  pokaz: readonly string[]
}

/** `widac`: kartka z celem właśnie pokazuje krok, więc wolno też wskazać przycisk */
export const samouczek = reactive({krok: null as Krok | null, widac: false})

/** Do tego celu włącznie krok widać cały czas, a potem tylko po rozwinięciu kartki */
export const NAUKA = goalAt('trzy')

const dotyk = matchMedia('(pointer: coarse)').matches
const guzik = (...ids: string[]): string[] => ids.map(id => `[data-krok="${id}"]`)
const krok = (tekst: string, ...pokaz: string[]): Krok => ({tekst, pokaz})
const WYSIADZ = guzik('podpowiedz:wysiadz', 'wysiadz')

const podpowiedz = (poczatek: string): Prompt | undefined => ui.prompts.find(p => p.id.startsWith(poczatek))
/** Kwota nie łamie się między liczbą a „zł” */
const nazwa = (p: Prompt): string => p.text.replace(/ (?=zł$)/, '\u00a0')
const nacisnij = (p: Prompt): Krok => krok(tr('Naciśnij „{co}”.', {co: nazwa(p)}), ...guzik(`podpowiedz:${p.id}`))
/** Półka narzędzi, na pełnej półce szuflada, w której leży, a na telefonie przycisk, który ją otwiera */
const zPolki = (tekst: string, id: string): Krok =>
  ui.eyes ? krok(naGore()) : krok(tekst, ...guzik(`narzedzie:${id}`, `szuflada:${NARZEDZIA.find(n => n.id === id)?.grupa}`, 'buduj'))
/** W widoku z oczu nie ma półki ani skrótów, a mysz trzyma kamera */
const naGore = (): string =>
  uklad.ciasno ? tr('Wróć do widoku z góry, wtedy pojawi się „Buduj”.') : tr('Wróć do widoku z góry klawiszem V.')

/** Kto jeszcze nie zrobił kroku, dowiaduje się, czym się chodzi */
let start: {x: number; y: number} | null = null
let ruszone = false
function jakChodzic(): string {
  const wejscie = document.documentElement.dataset.wejscie
  if (wejscie === 'pad') return tr('Idź za żółtą strzałką. Chodzi się lewą gałką.')
  if (wejscie === 'dotyk' || uklad.ciasno) return tr('Idź za żółtą strzałką. Przeciągnij palcem w lewym dolnym rogu.')
  return tr('Idź za żółtą strzałką. Chodzi się klawiszami W, A, S, D.')
}
/** Kto jeszcze ani razu nie pobiegł, a ma daleko, ten nie wie, że się da */
function jakBiegac(): string {
  if (profile.wiem.includes(BIEG) || doCelu.far < 15 || ui.me!.riding !== null || ui.me!.auto != null) return ''
  const wejscie = document.documentElement.dataset.wejscie
  if (wejscie === 'pad') return tr('Przytrzymaj R2, a pobiegniesz.')
  return wejscie === 'dotyk' || uklad.ciasno ? tr('Odchyl gałkę do końca, a pobiegniesz.') : tr('Przytrzymaj Shift, a pobiegniesz.')
}
function idz(tekst: string): Krok {
  const {x, y, goal} = ui.me!
  start ??= {x, y}
  // Kto skończył naukę, umie chodzić, także zaraz po wejściu do gry
  ruszone ||= goal > NAUKA || Math.hypot(x - start.x, y - start.y) > 3
  return krok(ruszone ? [tekst, jakBiegac()].filter(Boolean).join(' ') : jakChodzic())
}

/** Skąd wziąć brakujące pieniądze. Strzałka już tam prowadzi (`doCelu.brak`). */
function zarob(brak: number): Krok {
  if (ui.panel?.kind === 'kram') return sprzedajZnaleziska()
  const p = podpowiedz('zbierz') ?? (pocketWorth(ui.me!.pocket) ? podpowiedz('kram') : undefined)
  if (p) return nacisnij(p)
  return krok(
    pocketWorth(ui.me!.pocket) >= Math.min(brak, 40)
      ? tr('Brakuje {ile:zl}. Sprzedaj w kramie to, co masz w kieszeni.', {ile: brak})
      : tr('Brakuje {ile:zl}. Podnoś, co świeci w trawie, albo pomóż komuś z wykrzyknikiem.', {ile: brak})
  )
}

const sprzedajZnaleziska = (): Krok =>
  pocketWorth(ui.me!.pocket)
    ? krok(tr('Naciśnij „Sprzedaj” na samej górze.'), ...guzik('sprzedaj-znaleziska'))
    : krok(tr('Kieszenie są puste. Zamknij kram i podnieś coś, co świeci w trawie.'), ...guzik('zamknij-panel'))

/** Narzędzie w ręku, którego ten cel nie potrzebuje, zasłania podpowiedzi, więc trzeba je najpierw odłożyć */
const odloz = (): Krok => krok(tr('Masz w ręku narzędzie. Odłóż je, żeby wrócić do celu.'), ...guzik('odloz', `narzedzie:${wybrane()}`))

const stawiam = (tekst: string): Krok => {
  const p = podpowiedz('buduj')
  return p ? nacisnij(p) : krok(ui.plan?.error ? tr('Tu się nie da, bo coś stoi na drodze. Spróbuj kawałek dalej.') : tekst)
}

function budowa(): Krok {
  const t = ui.tool
  if (t?.kind === 'tor' && t.layer === 'rail')
    return stawiam(
      ui.plan?.started ? tr('Teraz kliknij koniec toru.') : tr('Kliknij początek toru. Trasę pokazują żółte strzałki na ziemi.')
    )
  if (t?.kind === 'stacja' && t.layer === 'rail') return stawiam(tr('Kliknij pole pod żółtym znacznikiem.'))
  return odloz()
}

function pociagiem(): Krok {
  const {me, drive} = ui
  const t = me!.riding === null ? undefined : world.trains.get(me!.riding)
  if (!t) {
    const p = podpowiedz('cel:wsiadz')
    if (p) return nacisnij(p)
    const mam = [...world.trains.values()].some(one => one.owner === me!.id)
    return idz(
      mam ? tr('Idź za strzałką do swojej drezyny.') : tr('Idź na swój przystanek. Tam czeka drezyna, a nowy pociąg kupisz na miejscu.')
    )
  }
  // Chwilę po wejściu do własnej drezyny pulpitu jeszcze nie ma, a to nie znaczy, że prowadzi ktoś inny
  const ktosInny = t.driver !== null && !(t.driver.kind === 'gracz' && t.driver.id === me!.id)
  if (!drive && t.owner === me!.id && !ktosInny) return krok(tr('Poczekaj chwilę na peronie, aż ktoś wsiądzie.'))
  if (!drive) return krok(tr('Teraz jedziesz jako pasażer. Wysiądź i wsiądź do własnej drezyny.'), ...WYSIADZ)
  if (drive.speed >= 0.04) {
    const p = podpowiedz('stan')
    return p
      ? krok(tr('Naciśnij „{co}”, a drezyna sama stanie przy peronie.', {co: p.text}), ...guzik(`podpowiedz:${p.id}`))
      : krok(tr('Jedziesz! Przystanek i odległość widać na pulpicie.'))
  }
  if (stacjaPociagu(t) && !aboard(t.passengers)) return krok(tr('Poczekaj chwilę na peronie, aż ktoś wsiądzie.'))
  // Gdy przed drezyną nie ma dokąd jechać, podpowiedzi zostawiają samo zawracanie
  const jedz = podpowiedz('jedz')
  if (jedz) return krok(tr('Ludzie siedzą. Naciśnij „{co}”.', {co: jedz.text}), ...guzik(`podpowiedz:${jedz.id}`, 'gaz'))
  const p = podpowiedz('zawroc')
  return p
    ? krok(tr('Dalej nie ma toru. Naciśnij „{co}”.', {co: p.text}), ...guzik(`podpowiedz:${p.id}`, 'zawroc'))
    : krok(tr('Jedź do drugiego przystanku.'), ...guzik('gaz'))
}

function dom(): Krok {
  if (ui.tool?.kind === 'budynek') return stawiam(tr('Kliknij wolną trawę. Zielony podgląd znaczy, że się zmieści.'))
  if (ui.tool) return odloz()
  if (ui.panel?.kind === 'budynki') {
    const dom = firstHome()
    const polka = POLKI.dom!.findIndex(p => p.ma(dom))
    // Kto zajrzał na inną półkę, temu ramka pokazuje drogę powrotną
    return krok(
      tr('Wybierz dom, na który cię stać: {co}, półka „{polka}”.', {co: tr(dom.name), polka: POLKI.dom![polka]!.nazwa}),
      // Dotyk najpierw tylko zaznacza kafelek, a bierze dopiero bilet na dole
      `[data-dom="${dom.id}"]${dotyk ? ':not([data-start])' : ''}`,
      '[data-karta="dom"][aria-selected="false"]',
      `[data-polka="${polka}"][aria-pressed="false"]`,
      ...guzik('bierz-dom')
    )
  }
  const p = podpowiedz('cel')
  if (p) return nacisnij(p)
  return doCelu.at ? idz(tr('Idź za strzałką na wolną działkę.')) : zPolki(tr('Otwórz „Budynki” i wybierz dom.'), 'budynki')
}

const mojeDomy = (): BuildingInfo[] => [...world.buildings.values()].filter(b => b.owner === ui.me!.id && buildingType(b.type).housing)

/** Lokatorzy wysiadają na przystanku w tej samej miejscowości, więc dom w innej wsi zostałby pusty */
function bezPrzystanku(): boolean {
  const dom = mojeDomy()[0]
  return !!dom && dom.town !== null && ![...znaneStacje().values()].some(s => s.town === dom.town)
}

/** Do placu budowy nikt się nie wprowadzi, więc wożenie ludzi od razu po postawieniu domu nic by nie dało */
function samPlac(): boolean {
  const domy = mojeDomy()
  return domy.length > 0 && !domy.some(gotowy)
}

/** Towar krainy kupuje się w kramie, a sprzedaje w kramie w innej krainie */
function handel(): Krok {
  const towar = niesieTowar()
  if (ui.panel?.kind === 'kram') {
    const karta = '[role="tab"][data-karta="towary"][aria-selected="false"]'
    const {id} = ui.panel
    const b = world.buildings.get(id)
    if (!towar) return krok(tr('Kup tutejszy towar: tu kosztuje najmniej.'), karta, ...guzik('kup-towar'))
    if (b && world.biome(b.x, b.y) === homeOf(towar))
      return krok(tr('Tu go nie kupią, bo jest stąd. Zawieź go do innej krainy.'), ...guzik('zamknij-panel'))
    return krok(tr('Naciśnij „Sprzedaj” przy swoim towarze.'), karta, ...guzik('sprzedaj-towar'))
  }
  const p = podpowiedz('cel:kram') ?? podpowiedz('kram')
  if (p && doCelu.far < 5) return nacisnij(p)
  return towar
    ? krok(tr('Towar jest w plecaku. Strzałka prowadzi do innej krainy, tam go kupią.'))
    : krok(tr('Idź do kramu i kup tutejszy towar w zakładce „Towary krain”.'))
}

/** Pierwszy ładunek: zakład na złożu, przystanek blisko, tragarze, wagon i ktoś, kto kupi. Widać tylko okolicę, więc mowa jest o niej. */
function towary(): Krok {
  const {me} = ui
  // Platforma ma już swój pirs, a rady niżej są o torze
  const zaklad = [...world.buildings.values()].find(
    b => b.owner === me!.id && buildingType(b.type).deposit && !buildingType(b.type).naMorzu
  )
  if (ui.tool?.kind === 'budynek') return stawiam(tr('Kliknij złoże. Najbliższe pokaże „Prowadź” obok podglądu.'))
  if (!zaklad) return zPolki(tr('W okolicy nie masz tartaku ani kopalni. Postaw je na złożu.'), 'budynki')
  const type = buildingType(zaklad.type)
  const co = {co: tr(type.name), n: PROMIEN_TRAGARZA}
  if (!gotowy(zaklad)) return krok(tr('{co}: budowa trwa. Tymczasem postaw obok przystanek.', co))
  const {do: dokad} = polaczenia(zaklad.id)
  const rampa = [...dokad].flatMap(id => world.stations.get(id) ?? [])[0] ?? rampyBlisko(zaklad, zaklad.id).find(s => s.owner === me!.id)
  if (!rampa) return zPolki(tr('{co}: postaw przystanek najdalej {n} pól od ściany. Towar zaniosą na niego tragarze.', co), 'stacja')
  if (!dokad.size) {
    if (ui.panel?.kind === 'budynek' && ui.panel.id === zaklad.id)
      return krok(tr('Naciśnij „Podłącz, co trzeba”, a tragarze zaczną nosić towar na przystanek.'), ...guzik('podlacz', 'tragarze'))
    const p = podpowiedz(`budynek${zaklad.id}`)
    return p ? nacisnij(p) : krok(tr('{co}: kliknij ten budynek, żeby podłączyć go do przystanku.', co))
  }
  if (![...world.trains.values()].some(t => t.owner === me!.id && cargoOf(t.cars).room > 0))
    return krok(tr('Kup na przystanku {nazwa} pociąg i doczep wagon towarowy.', {nazwa: rampa.name}))
  return krok(tr('Jedź z towarem do wsi albo zakładu, który go kupi. Na innym przystanku rozładuje się sam.'))
}

/** Okna, które ktoś otwiera po drodze do celu. Zostawione otworem zasłaniają podpowiedzi, a w jednym z nich robi się następny cel. */
const PO_DRODZE = new Set<Panel['kind']>(
  'kram butik budynki budynek dzialka miasto stacja sklep zlecenia salon'.split(' ') as Panel['kind'][]
)
const OKNA: Partial<Record<GoalSpot, readonly Panel['kind'][]>> = {
  kram: ['kram'],
  handel: ['kram'],
  ciucholand: ['butik'],
  dzialka: ['budynki'],
  pociag: ['stacja', 'sklep'],
  stacja: ['stacja', 'sklep', 'zlecenia']
}

/** Cel z trzema budynkami nie ma miejsca na mapie, ale robi się go w tym samym oknie co pierwszy dom */
const potrzebne = (okno: Panel['kind'], id: string, spot: GoalSpot | undefined): boolean =>
  doCelu.brak ? okno === 'kram' : (OKNA[id === 'trzy' ? 'dzialka' : (spot ?? 'wies')]?.includes(okno) ?? false)

/** Krok do celu, na którym stoi gracz; null = wystarczy opis celu */
export function krokTeraz(): Krok | null {
  const {me} = ui
  if (!me || ui.phase !== 'gra') return null
  const cel = GOALS[me.goal]
  if (!cel) return null
  const wroc = podpowiedz('wroc')
  if (wroc && me.goal <= NAUKA) return nacisnij(wroc)
  // Strzałka pokazuje sprawę poboczną: zdanie o strzałce kłamałoby, dokąd prowadzi
  // Nawigacja nieraz każe wsiąść i jechać, więc przy niej milkną też rady, co zrobić z pociągiem
  const nawigacja = trop.nawigacja !== null && sprawy.cel === 'znacznik'
  if (!ui.panel && (nawigacja || (sprawy.cel !== null && sprawy.cel !== 'wyscig' && doCelu.at && doCelu.far > 5)))
    return krok(tr('Strzałka prowadzi teraz gdzie indziej. Kliknij tę kartę, żeby wróciła do celu.'))
  const {spot, id} = cel
  const okno = ui.panel?.kind
  if (me.goal <= NAUKA && okno && PO_DRODZE.has(okno) && !potrzebne(okno, id, spot))
    return krok(tr('Zamknij to okno, żeby iść dalej.'), ...guzik('zamknij-panel'))
  if (me.goal <= NAUKA && me.riding !== null && spot !== 'pociag') return krok(tr('Najpierw wysiądź. Dalej trzeba iść na piechotę.'), ...WYSIADZ)
  const pieszo = spot === 'znalezisko' || spot === 'kram' || spot === 'ciucholand' || spot === 'pociag'
  if (me.goal <= NAUKA && pieszo && ui.tool) return odloz()
  if (doCelu.brak && !ui.tool) return zarob(doCelu.brak)
  switch (id) {
    case 'gest':
      if (party.wheel) return krok(tr('Wybierz gest. Widzą go wszyscy obok.'), ...guzik('gest'))
      if (uklad.ciasno) return krok(tr('Otwórz menu i wybierz „Gesty i rzuty”.'), ...guzik('skrot:gesty', 'menu'))
      if (ui.eyes) return krok(tr('Otwórz koło gestów klawiszem G.'))
      return krok(tr('Otwórz koło gestów: klawisz G albo „Gesty i rzuty” w menu.'), ...guzik('skrot:gesty', 'menu'))
    case 'trzy':
      return dom()
    case 'zdjecie': {
      const p = podpowiedz('zdjecie')
      return p ? nacisnij(p) : null
    }
    case 'zlecenie': {
      if (me.orders.length) return krok(tr('Zlecenie jest wzięte. Co zrobić, mówi pasek pod tą kartą.'))
      const p = podpowiedz('cel:zlecenia')
      if (ui.panel?.kind === 'zlecenia') return krok(tr('Wybierz kartkę i naciśnij „Biorę”.'), '.kartka [data-start]')
      return p ? nacisnij(p) : idz(tr('Idź za strzałką na przystanek. Wisi tam tablica zleceń.'))
    }
    case 'most':
      if (ui.tool?.kind === 'most') return stawiam(tr('Kliknij wodę między brzegami.'))
      if (ui.tool?.kind === 'wiadukt') return stawiam(tr('Kliknij tor, drogę albo wodę, nad którą ma stanąć.'))
      if (ui.panel?.kind === 'mosty') return krok(tr('Wybierz most. Drogę albo tor poprowadzisz po nim potem.'))
      return zPolki(tr('Otwórz „Most”. Są tam mosty na rzeki i wiadukty nad torami.'), 'most')
    case 'towary':
      return towary()
    case 'czynsz':
      if (me.income > 0) return krok(tr('Ktoś już u ciebie mieszka. Czynsz wpadnie za chwilę.'))
      if (!ui.tool && me.riding === null && samPlac()) return krok(tr('Twój dom jeszcze się buduje. Wprowadzą się, gdy ekipa skończy.'))
      if (!bezPrzystanku()) break
      if (ui.tool) return ui.tool.kind === 'stacja' ? stawiam(tr('Kliknij miejsce blisko domów w tej wsi.')) : odloz()
      return zPolki(tr('Twój dom stoi w miejscowości bez przystanku. Postaw tam przystanek albo dom przy swojej linii.'), 'stacja')
  }
  if ((spot === 'przystanek' || spot === 'tor' || spot === 'dzialka') && world.swims(me.x, me.y))
    return krok(tr('Wyjdź na brzeg. Z wody nie da się budować.'))
  switch (spot) {
    case 'znalezisko': {
      const p = podpowiedz('zbierz')
      if (p) return nacisnij(p)
      return doCelu.at ? idz(tr('Idź za strzałką. W trawie coś świeci.')) : idz(tr('W pobliżu nic już nie świeci. Przejdź kawałek dalej.'))
    }
    case 'przystanek':
    case 'tor': {
      if (ui.tool) return budowa()
      const p = podpowiedz('cel')
      if (p) return nacisnij(p)
      const stop = doCelu.at?.stop
      return idz(
        stop
          ? tr('Idź za strzałką. Tu stanie przystanek: {miasto}.', {miasto: stop.town})
          : tr('Idź za strzałką. Tam zaczyna się następny kawałek toru.')
      )
    }
    case 'kram': {
      if (ui.panel?.kind === 'kram' && id === 'kram') return sprzedajZnaleziska()
      const p = podpowiedz('cel:kram') ?? (pocketWorth(me.pocket) ? undefined : podpowiedz('zbierz'))
      if (p) return nacisnij(p)
      return pocketWorth(me.pocket) || id !== 'kram'
        ? idz(tr('Idź za strzałką do kramu we wsi.'))
        : idz(tr('Kieszenie są puste. Najpierw podnieś coś, co świeci w trawie.'))
    }
    case 'ciucholand': {
      if (ui.panel?.kind === 'butik') return krok(tr('Wybierz spodnie i naciśnij „Kup i załóż”.'), ...guzik('kup-ubranie'))
      const p = podpowiedz('cel:kram')
      return p ? nacisnij(p) : idz(tr('Idź za strzałką do sklepu z używanymi ubraniami.'))
    }
    case 'dzialka':
      return dom()
    case 'pociag':
      return pociagiem()
    case 'stacja': {
      const p = podpowiedz('cel:sklep')
      return p ? nacisnij(p) : null
    }
    case 'handel':
      return handel()
    default:
      return null
  }
}

/** Cztery razy na sekundę, bo tyle wystarczy, żeby zdanie nadążało za ręką. Bez zmiany nic się nie rysuje od nowa. */
export function ustalKrok(): void {
  const nowy = krokTeraz()
  const {krok: stary} = samouczek
  if (stary?.tekst !== nowy?.tekst || stary?.pokaz.join() !== nowy?.pokaz.join()) samouczek.krok = nowy
}
