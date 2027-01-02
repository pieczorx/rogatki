import {reactive, shallowRef} from 'vue'
import type {BiomeId} from '../shared/biomy.ts'
import type {BuildingGroup} from '../shared/catalog/buildings.ts'
import type {Carry} from '../shared/catalog/mosty.ts'
import type {Produkt} from '../shared/ceny.ts'
import type {Dir, Point} from '../shared/geo.ts'
import {msg, type Msg, say, tr} from '../shared/i18n/tlumacz.ts'
import type {Action, ActionResult, CoMam, Crime, Effect, Me, PhoneState, Powrot, Sms, Toast} from '../shared/protocol.ts'
import type {Ciasno} from '../shared/przejscie.ts'
import type {Layer, TrackError} from '../shared/rail.ts'
import type {WycenaBudowy} from '../shared/surowce.ts'
import type {EfektId} from '../shared/swiatlo.ts'
import type {Draft} from './render/overlay.ts'
import {odkryte} from './odkrywanie.ts'
import type {Faza} from './wersja.ts'

/** Przeskok nad wodą: pierwsze pole wody, kierunek i ile pól do drugiego brzegu */
export interface Span {
  x: number
  y: number
  dir: Dir
  n: number
}

/** Przeszkoda, nad którą trasa chce przejść: jedno z jej pól i kierunek, w którym biegnie trasa */
export interface Nad {
  at: Point
  dir: Dir
  /** Najtańszy wiadukt, który tu stanie */
  cena?: number
  /** Trasa przecina szeroką drogę, a szlabanów na niej nie da się ulepszyć */
  szeroka?: true
}

/** Bramka taśmy: pole taśmy i strona, po której stoi ściana */
export interface Brama extends Point {
  dir: Dir
}

/** Otwarty panel. Naraz jest najwyżej jeden, bo na telefonie drugi by się nie zmieścił. */
export type Panel =
  /** `bramka`: od razu na ustawieniach tej bramki taśmy */
  | {kind: 'stacja'; id: number; bramka?: Brama}
  /** Na przystanku albo w zajezdni: station to numer przystanku, a depot budynku */
  | {kind: 'sklep'; station?: number; depot?: number}
  /** `karta`: od razu na kursie */
  | {kind: 'pociag'; id: number; karta?: 'kurs'}
  | {kind: 'pociagi'}
  /** `pisz`: od razu z polem na nową nazwę */
  | {kind: 'miasto'; id: number; pisz?: boolean}
  | {kind: 'przejazd'; x: number; y: number}
  /** `grupa` otwiera od razu tę zakładkę */
  | {kind: 'budynki'; grupa?: BuildingGroup | 'morze' | 'sklad'}
  /** Magazyny, zakłady i dostawy */
  | {kind: 'surowce'}
  /** Na czym się zarabia i na co wydaje */
  | {kind: 'finanse'}
  /** Z miejscem: od razu na nim, z nazwą tego, co tam stoi */
  /** `znajomy`: na mapie wskazana jest osoba, a nie miejsce */
  | {kind: 'mapa'; x?: number; y?: number; nazwa?: string; rozmiar?: number; znajomy?: number}
  /** Gdzie stoją moje sztuki tego rodzaju */
  | {kind: 'mam'; co: CoMam; type: string}
  | {kind: 'postac'}
  | {kind: 'ranking'}
  | {kind: 'cele'}
  /** Ile brakuje do awansu, co daje punkty i jak mieć ich więcej */
  | {kind: 'poziom'}
  | {kind: 'ustawienia'}
  | {kind: 'zlecenia'; station?: number}
  | {kind: 'album'}
  /** Dziennik sekretów; `id` otwiera go na stronie świeżego odkrycia */
  | {kind: 'sekrety'; id?: string}
  | {kind: 'garaz'}
  /** Herbata i gofry na promie, w czasie rejsu */
  | {kind: 'bar'}
  | {kind: 'kalendarz'}
  | {kind: 'prezent'; player: number}
  | {kind: 'dzialka'; plot: number}
  | {kind: 'budynek'; id: number; bramka?: Brama}
  /** Sklep, w którym się stoi: `id` budynku */
  | {kind: 'kram'; id: number}
  | {kind: 'auto'; id: number}
  | {kind: 'auta'}
  /** Auta na sprzedaż: `id` to budynek salonu */
  | {kind: 'salon'; id: number}
  /** Warsztat, lakiernia, przegląd albo myjnia */
  | {kind: 'serwis'; id: number}
  /** `with` otwiera od razu rozmowę ze znajomym */
  | {kind: 'telefon'; with?: number}
  /** Zamawianie taksówki; dokąd, pamięta `taxi.ts` */
  | {kind: 'taxi'}
  | {kind: 'plecak'}
  | {kind: 'kompas'}
  /** Półka z lampami, ławkami i tabliczkami, a `ozdoba` to jedna postawiona */
  | {kind: 'ozdoby'; polka?: 'ochrona'}
  | {kind: 'ozdoba'; id: number}
  /** Baner z własną grafiką */
  | {kind: 'baner'; id: number; type?: string}
  /** Statki na sprzedaż: `id` to budynek stoczni, a `station` przystań, na którą przywiozą prom */
  | {kind: 'stocznia'; id?: number; station?: number}
  | {kind: 'statek'; id: number}
  | {kind: 'statki'}
  | {kind: 'misje'}
  /** Najbliższy sklep każdego rodzaju */
  | {kind: 'sklepy'}
  /** Co nowego w grze, wersja po wersji */
  | {kind: 'nowosci'}
  /** Logowanie i zakładanie konta */
  | {kind: 'konto'}
  /** Co się działo pod nieobecność */
  | {kind: 'powrot'; co: Powrot}
  /** Co czeka na naprawę po groźnej pogodzie */
  | {kind: 'szkody'}
  /** Wyłączenie reklam za prawdziwe pieniądze */
  | {kind: 'reklamy'}
  /** Zgody na statystyki i reklamy */
  | {kind: 'prywatnosc'}
  /** Kasa na prawdziwe pieniądze: `what` to numer kupowanej rzeczy, a `nr` to zakup, z którego się właśnie wraca */
  | {kind: 'kasa'; product?: Produkt; what?: string; nr?: string}
  /** Bilet miesięczny: co daje, jak go kupić i co z nim zrobić */
  | {kind: 'bilet'}
  /** Sklep z ubraniami i przymierzalnia: `id` budynku */
  | {kind: 'butik'; id: number}
  | {kind: 'drogi'; pieszo?: boolean}
  /** Bramki na autostradzie: cena i kasa, a dla kierowcy sam cennik */
  | {kind: 'myto'; id: number}
  /** Katalog przystanków */
  | {kind: 'przystanki'; layer?: Layer}
  /** `span`: rzeka, na której utknęła trasa, `back`: narzędzie, które po zbudowaniu mostu wraca do ręki */
  | {kind: 'mosty'; karta?: Carry | 'wiadukt'; span?: Span; nad?: Nad; who?: Carry; back?: BuildTool}

/** Narzędzie w ręku. Null = zwykłe chodzenie. */
export type BuildTool =
  | {kind: 'tor'; layer: Layer}
  /** `axis`: w którą stronę biegnie tor, gdy przystanek stawia się w polu, albo którą stroną ulicy jedzie autobus; bez `type` najprostszy */
  | {kind: 'stacja'; layer: Layer; axis?: Dir; type?: string}
  | {kind: 'trakcja'}
  /** Druty trolejbusowe nad jezdnią */
  | {kind: 'siec'}
  /** `z`: budynek albo przystanek z rampą, od którego taśma się zaczyna, gdy wybrało się go w panelu */
  | {kind: 'tasma'; z?: number}
  | {kind: 'droga'; road: number; przekroj?: number}
  | {kind: 'wezel'; type: string; road: number; przekroj?: number}
  /** Bramki na własnej autostradzie, jednym kliknięciem */
  | {kind: 'myto'}
  | {kind: 'most'; type: string; span?: Span; back?: BuildTool}
  /** Pusty wiadukt, po którym dopiero potem prowadzi się tor albo drogę */
  | {kind: 'wiadukt'; type: string; nad?: Nad; back?: BuildTool}
  /** Ze `strzalka` to znak kierunku, a nie semafor */
  | {kind: 'semafor'; strzalka?: true}
  /** Tor do mijania razem z semaforami, jednym kliknięciem */
  | {kind: 'mijanka'}
  | {kind: 'dzialka'}
  | {kind: 'burz'}
  | {kind: 'budynek'; type: string; turn?: number}
  | {kind: 'ozdoba'; type: string; color?: string; text?: string; effect?: EfektId; baner?: number}
  | {kind: 'krowa'}

/** Podgląd tego, co stanie się po kliknięciu */
export interface BuildPlan {
  /** Null, gdy jeszcze nie wybrano początku */
  cost: number | null
  length: number
  bridges: number
  tunnels: number
  crossings: number
  /** W ilu miejscach nowy tor połączy się z tym, który już leży */
  zlacza?: number
  /** Ile z ceny to dokupowana ziemia i ile to działek */
  land?: {cost: number; plots: number}
  /** Ile z ceny to drugi tor, który przyjdzie razem z peronem dwustronnym */
  drugiTor?: number
  /** Przeszkoda, którą da się przejść wiaduktem, zamiast przecinać ją w poziomie */
  nad?: Nad | null
  /** Ile starych pól drogi i drobiazgów zniknie pod budową */
  znika?: {drogi: number; ozdoby: number}
  /** Skąd przyjadą materiały, za ile i na kiedy; `liczy` = serwer jeszcze nie odpowiedział o tym miejscu */
  materialy?: {wycena: WycenaBudowy | null; liczy: boolean}
  /** Jedno zdanie o tym, co z tego będzie, i czy to dobry pomysł */
  say?: {text: string; good: boolean} | null
  /** Ile pól i w którą stronę się odsunąć, żeby budynek należał gdzie indziej */
  odsun?: string | null
  /** Budynek w ręku: kto za niego płaci i kogo obejmie jego koło; `kolo` bywa null, gdy budynek działa bez zasięgu */
  daje?: {typ: string; kolo: {text: string; good: boolean} | null}
  /** Mosty albo estakada, które powstaną razem z drogą: ile z ceny, na ile pól wody i jakie mosty jeszcze tu sięgną */
  przeprawa?: {cena: number; n: number; ile: number; typ: string; typy: readonly string[]} | null
  /** Dom stanie z dala od innych i założy osadę, więc trzeba ją nazwać */
  found?: boolean
  /** Da się obrócić, choć samo narzędzie zwykle nie ma przodu */
  turns?: boolean
  error: TrackError | string | null
  /** Początek toru już wybrany, czekamy na koniec */
  started: boolean
}

/** To, co można zrobić tu, gdzie się stoi. Pierwsze na liście jest pod głównym przyciskiem. */
export interface Prompt {
  id: string
  text: string
  /** Nazwa ikony, na przykład wsiadz, stacja, sklep, miasto, przejazd, krzyk */
  icon: string
  run: () => void
  /** Nie woła na żółto, choć stoi pierwsza: salon, w którym nie stać na nic */
  ciemna?: boolean
}

export interface ToastItem {
  id: number
  text: string
  /** Napis z kodu, sprzed tłumaczenia: po nim poznaje się, o czym jest dymek */
  key: string
  tone: Toast['tone']
  /** Przycisk przy dymku: od razu robi to, o czym dymek mówi */
  guzik?: Guzik
}

export interface Guzik {
  napis: string
  run: () => void
}

export interface ChatLine {
  id: number
  from: number
  name: string
  country: string
  text: string
  bilet: boolean
}

export const ui = reactive({
  phase: 'start' as Faza,
  /** Świat jest już na ekranie; do tej chwili zostaje na nim ekran startowy */
  widac: false,
  me: null as Me | null,
  online: 0,
  panel: null as Panel | null,
  /** Wiki stoi na wierzchu, nad wszystkim, także nad otwartym panelem; resztą zajmuje się `wiki/okno.ts` */
  wiki: false,
  tool: null as BuildTool | null,
  plan: null as BuildPlan | null,
  prompts: [] as Prompt[],
  /** Która podpowiedź czeka na przycisk; bez myszy to jedyna droga do pozostałych */
  pick: 0,
  /** Pad i klawiatura chodzą po przyciskach całego ekranu */
  hud: false,
  toasts: [] as ToastItem[],
  /** O ile zegar serwera wyprzedza nasz */
  clockShift: 0,
  chat: [] as ChatLine[],
  chatOpen: false,
  /** Prowadzony pociąg: prędkość 0-1, wybrany kierunek na najbliższym rozjeździe */
  drive: null as {train: number; speed: number; throttle: -1 | 0 | 1; steer: -1 | 0 | 1; junction: boolean} | null,
  /** Obrót kamery w radianach, do kompasu i minimapy */
  heading: 0,
  /** Godzina w świecie gry, 0-24 */
  hour: 10,
  /** Kraina, w której stoi postać: od niej zależy śnieg pod nogami i to, co widać w okienku zegara */
  land: 'laki' as BiomeId,
  /** Kamera jest w świecie (z oczu albo zza pleców), a nie nad nim */
  eyes: false,
  view: 'gora' as 'gora' | 'plecy' | 'oczy',
  /** Mysz obraca głowę i jest schowana */
  grabbed: false,
  /** Przeglądarka nie daje schować myszy, więc rozgląda się przeciąganiem albo przy brzegu ekranu */
  wolnaMysz: false,
  /** Co się działo pod nieobecność. Czeka na swój panel, aż zejdzie z ekranu kartka z nową wersją. */
  powrot: null as Powrot | null
})

/** Auto, w którym się siedzi, i wszystko, co z niego wynika dla ekranu */
export const wheel = reactive({
  /** Prędkości w polach na sekundę; `limit` 0 = poza drogą nikt nie patrzy */
  auto: null as {id: number; speed: number; fuel: number; limit: number; top: number; range: number; driver: boolean} | null,
  /** Pedały z ekranu dotykowego; gazem jest wychylenie gałki */
  brake: 0,
  hand: false,
  /** Stanowisko, przy którym auto właśnie tankuje */
  pump: null as number | null,
  /** Mój elektryk i ładowarka, przy której stoi; mówi o nich ui/Ladowanie.vue */
  prad: null as {auto: number; stand: number} | null,
  /** Do kiedy (performance.now) trwa majstrowanie przy cudzym zamku */
  pick: null as number | null,
  /** Ile pól do najbliższego radiowozu na sygnale */
  near: null as number | null,
  /** Jak skończyła się ostatnia rozmowa z policją */
  verdict: null as {id: number; amount: number; crime: Crime; escaped: boolean; radar: boolean} | null
})

/** Statek, na którego pokładzie się stoi, i to, co widać z niego na pulpicie */
export const ster = reactive({
  /** Prędkości w polach na sekundę. `wind` to miejsce, z którego wieje, licząc od dziobu; `off` to samo bez strony. */
  statek: null as {
    id: number
    helm: boolean
    speed: number
    top: number
    fuel: number
    sail: number
    force: number
    wind: number
    off: number
    ice: boolean
  } | null,
  /** Żagiel stawia automat */
  auto: true,
  /** Wstecz z ekranu dotykowego */
  back: false,
  /** Nabrzeże, przy którym statek właśnie tankuje */
  pump: null as number | null,
  /** Co nie puszcza statku dalej, a przy moście także ile pod nim miejsca i czego statkowi brakuje */
  stop: null as {what: 'most' | 'zwodzony' | 'mielizna' | 'lod'; room: number; ciasno?: Ciasno | null} | null,
  /** Jak równo się wiosłuje, 0-1, i w której chwili ruchu jest wiosło */
  rytm: 0,
  faza: 0,
  /** Na tonącym liniowcu gra orkiestra */
  orkiestra: false
})

/** Własne pojazdy: ile razy coś się w nich zmieniło i w którym ostatnio, żeby lista i panel nie czekały na swoją kolej */
export const tabor = reactive({zmiana: 0, id: 0})

/** Telefon w kieszeni. `ring` ustawia ten, kto gra dzwonek. */
export const phone = reactive({
  state: null as PhoneState | null,
  ring: null as ((sms: Sms, from: string) => void) | null
})

/** Co ma przód i tył, to da się obrócić */
export const turnable = (tool: BuildTool | null): boolean =>
  tool?.kind === 'semafor' ||
  tool?.kind === 'most' ||
  tool?.kind === 'wiadukt' ||
  tool?.kind === 'budynek' ||
  tool?.kind === 'ozdoba' ||
  // Obrót toru to przełącznik „Dwa tory”, a tego przy pierwszej linii jeszcze nie ma
  (tool?.kind === 'tor' && (tool.layer === 'tram' || odkryte('drugi-tor', ui.me))) ||
  tool?.kind === 'droga' ||
  (tool?.kind === 'wezel' && tool.type !== 'estakada') ||
  !!ui.plan?.turns

/** Czy jest jeszcze świeża robota drogowa, którą da się cofnąć */
export const roboty = reactive({cofnij: false})

/** Którędy patrzy semafor pod wskaźnikiem; zmienia go obrót */
export const facing = reactive({
  dir: 0 as Dir,
  turn: 0,
  /** Nazwa nowej osady; null, zanim się ją wylosuje */
  name: null as string | null
})

/** Jak kłaść następny tor kolejowy */
export const tory = reactive({
  para: false,
  /** Przy dwóch torach: po semaforze dla każdego kierunku, żeby pociągi trzymały się prawej strony */
  semafory: true,
  /** Przy dwóch torach: po znaku kierunku na każdym, żeby nikt nie jechał lewym */
  znaki: true,
  drut: false,
  /** Czy tor, kolejowy i tramwajowy, łączy się z leżącym tam, gdzie się go wskaże */
  laczy: true
})

/** Jak kłaść następny tor tramwajowy. Zostaje na całą grę, bo nikt nie zmienia zdania co odcinek. */
export const torowisko = reactive({
  para: true,
  podklad: 0,
  /** Osobne torowisko wzdłuż jezdni zamiast szyn w asfalcie */
  obok: false,
  /** Element, który staje od razu cały, za ślepym końcem toru */
  gotowe: null as 'petla' | 'zajezdnia' | null
})

/** Jak prowadzić zwykłą drogę: skos tam, gdzie krócej i ładniej, zawsze albo nigdy. Zostaje na całą grę. */
export type Skos = 'sam' | 'zawsze' | 'nigdy'
const PO_KOLEI: Readonly<Record<Skos, Skos>> = {sam: 'zawsze', zawsze: 'nigdy', nigdy: 'sam'}
export const kladzenie = reactive({
  skos: 'sam' as Skos,
  /** Most, który staje razem z drogą, gdy trafi ona na wodę; null = najtańszy, jaki sięgnie */
  most: null as string | null
})
export const nastepnySkos = (): Skos => PO_KOLEI[kladzenie.skos]

/** Wypełnia je net.ts i game.ts. Panele i wejście wołają tylko to, więc nie zależą od sieci ani od obrazu 3D. */
export const actions = {
  act: (_action: Action): Promise<ActionResult> => Promise.resolve({ok: false, error: msg('Brak połączenia')}),
  honk: (): void => undefined,
  chat: (_text: string): void => undefined,
  /** Gaz i hamulec z dotyku; klawiatura i pad ustawiają je same */
  throttle: (_value: -1 | 0 | 1): void => undefined,
  steer: (_value: -1 | 0 | 1): void => undefined,
  /** Zmienia kierunek prowadzonego pociągu */
  zawroc: (): void => undefined,
  rotate: (_by: number): void => undefined,
  /** Obraca to, co trzyma się w ręku */
  turnTool: (): void => undefined,
  /** Cofa ostatnią robotę drogową */
  cofnij: (): void => undefined,
  zoom: (_by: number): void => undefined,
  /** Widok z oczu i z powrotem */
  eyes: (): void => undefined,
  /** Kamera leci na chwilę w inne miejsce świata */
  lookAt: (_x: number, _y: number, _ms?: number): void => undefined,
  /** Kamera idzie za znajomym, aż ktoś ją zawróci */
  patrzNa: (_znajomy: number): void => undefined,
  effect: (_effect: Effect): void => undefined
}

let counter = 0

export function toast(message: Msg, tone: Toast['tone'] = 'info', guzik?: Guzik): void {
  const id = ++counter
  const text = say(message)
  // Ten sam napis kilka razy pod rząd to szum, nie informacja
  ui.toasts = ui.toasts.filter(t => t.text !== text).slice(-3)
  ui.toasts.push({id, text, key: typeof message === 'string' ? message : message.t, tone, ...(guzik && {guzik})})
  // Dymek z przyciskiem musi poczekać, aż ktoś do niego trafi
  setTimeout(() => (ui.toasts = ui.toasts.filter(t => t.id !== id)), guzik ? 14_000 : tone === 'zle' ? 5200 : 3800)
}

export function addChat(from: number, name: string, text: string, country = '', bilet = false): void {
  ui.chat.push({id: ++counter, from, name, country, text, bilet})
  if (ui.chat.length > 60) ui.chat.shift()
}

const listeners = new Set<(action: Action) => void>()
/** Dowiaduje się o każdej udanej czynności, na przykład żeby zagrać dźwięk */
export const acted = (run: (action: Action) => void): void => void listeners.add(run)

/** Czynność z komunikatem o odmowie: w dymku albo tam, gdzie pokaże go `odmowa`. Zwraca wynik, gdy się udała, albo null. */
export async function act(action: Action, odmowa?: (powod: Msg) => void): Promise<Extract<ActionResult, {ok: true}> | null> {
  const result = await actions.act(action)
  if (result.ok) {
    for (const run of listeners) run(action)
    return result
  }
  const {zawadza} = result
  if (odmowa) odmowa(result.error)
  else if (zawadza?.length)
    toast(result.error, 'zle', {napis: tr('Odeślij'), run: () => zawadza.forEach(train => void act({t: 'odeslij', train}))})
  else toast(result.error, 'zle')
  return null
}

/** Klawiatura, pad i uwaga gracza są w oknie, a nie w świecie */
export const wOknie = (): boolean => ui.panel !== null || ui.wiki

/** Na wierzchu stoi plansza z aktualizacją, więc gra pod nią niczego od gracza nie przyjmuje */
export const aktualizuje = (): boolean => ui.phase === 'aktualizacja' || ui.phase === 'nowa-wersja'

export function openPanel(panel: Panel | null): void {
  ui.panel = panel
  if (panel) {
    ui.tool = null
    // Nowy panel otworzyłby się pod wiki
    ui.wiki = false
  }
  ui.hud = false
}

/** Zegar serwera: dzień i noc oraz ochrona miast mają być wszędzie takie same, także przy źle ustawionym zegarku */
export const serverNow = (): number => Date.now() + ui.clockShift

/** Co otwarty panel pokazuje na ziemi: obrys przebudowy przystanku albo drugi koniec trasy tragarzy */
export const rzut = shallowRef<Draft | null>(null)

export function useTool(tool: BuildTool | null): void {
  ui.tool = tool
  ui.plan = null
  ui.hud = false
  if (tool) {
    ui.panel = null
    ui.wiki = false
  }
}
