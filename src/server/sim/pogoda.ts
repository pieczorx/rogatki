import type {BiomeId} from '../../shared/biomy.ts'
import {autoType} from '../../shared/catalog/auta.ts'
import {perkOf} from '../../shared/catalog/rzeczy.ts'
import {gearPace} from '../../shared/characters.ts'
import {poleDrogi} from '../../shared/drogi.ts'
import {chunkAt, tileKey} from '../../shared/geo.ts'
import {fromSea} from '../../shared/finds.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {odsniezone, paceAt} from '../../shared/jazda.ts'
import {hash} from '../../shared/random.ts'
import {
  bezPradu,
  HART,
  krok,
  marznie,
  maPlug,
  type Ochrona,
  ochronaOf,
  ODSNIEZONE_MS,
  PO_BURZY,
  silaOf,
  trwa,
  WIDAC,
  ZA_POLE,
  zasypane,
  type ZjawiskoId
} from '../../shared/skutki.ts'
import type {Game} from '../game.ts'
import type {Auto, Player} from '../types.ts'
import {stepKuligi} from './kulig.ts'

const landOf = (g: Game, at: {x: number; y: number}): BiomeId => g.world.biome(Math.floor(at.x), Math.floor(at.y))

const okrycia = new WeakMap<object, Ochrona>()
/** Kto się przebiera, dostaje nowy `look`, więc ten sam grzeje cały czas tak samo */
function okrycieOf(look: object): Ochrona {
  let o = okrycia.get(look)
  if (!o) okrycia.set(look, (o = ochronaOf(look)))
  return o
}

/** O tyle może się spóźniać zegar i łącze gracza */
export const SPOZNIENIE_MS = 3000
/**
 * Jak szybko wolno iść w tę pogodę i w tym ubraniu. Zamieć stulecia potrafi w dwie sekundy zabrać siódmą część kroku,
 * więc liczy się szybszy z dwóch: ten teraz i ten sprzed chwili. Inaczej uczciwy gracz odbijałby się od serwera.
 */
export function krokOf(g: Game, p: Player, ride = p.gear ? gearPace(p.gear, paceAt(g.world, p.x, p.y)) : 1): number {
  const [land, o, slota] = [landOf(g, p), okrycieOf(p.look), perkOf(p.items, 'slota')]
  const at = (time: number): number => krok(land, time, p.gear, o, p.level, ride, slota)
  return Math.max(at(g.time), at(g.time - SPOZNIENIE_MS))
}

// --- Pług ---

interface Zima {
  /** Odśnieżone od ostatniej wieści, po kawałkach */
  fresh: Map<number, number[]>
  /** Ułamki złotówek i pola, za które gmina jeszcze nie zapłaciła */
  owed: Map<Player, {sum: number; tiles: number}>
  said: Map<string, number>
  dark: Set<number>
  swept: number
}
const zimy = new WeakMap<Game, Zima>()
function zimaOf(g: Game): Zima {
  let z = zimy.get(g)
  if (!z) zimy.set(g, (z = {fresh: new Map(), owed: new Map(), said: new Map(), dark: new Set(), swept: 0}))
  return z
}

/** Ciężarówka albo pikap przejechał zasypaną drogą: pas jest czysty, a gmina płaci za każde pole */
export function plow(g: Game, p: Player, a: Auto): void {
  if (!maPlug(autoType(a.type).body)) return
  const w = g.world
  const {x, y} = poleDrogi(w, a.x, a.y)
  if (!w.road(x, y) || odsniezone(w, x, y) || !zasypane(w.biome(x, y), g.time)) return
  const z = zimaOf(g)
  w.plowed.set(tileKey(x, y), g.time + ODSNIEZONE_MS)
  const key = chunkAt(x, y)
  const list = z.fresh.get(key)
  if (list) list.push(x, y)
  else z.fresh.set(key, [x, y])
  const due = z.owed.get(p) ?? {sum: 0, tiles: 0}
  due.sum += ZA_POLE
  due.tiles++
  z.owed.set(p, due)
}

function stepPlugi(g: Game): void {
  const z = zimaOf(g)
  for (const [key, tiles] of z.fresh) g.out.chunk(key, 'odsniezone', tiles)
  z.fresh.clear()
  for (const [p, due] of z.owed) {
    // Jeden napis na kilka sekund jazdy, a nie jeden na każde pole
    if (due.tiles < 25 && g.time % 8000 > 1000) continue
    const paid = Math.floor(due.sum)
    z.owed.delete(p)
    if (paid < 1 || !g.isOnline(p.id)) continue
    g.earn(p, paid, 'misje')
    g.experience(p, due.tiles / 12, 'przygody')
    g.out.player(p.id, 'efekt', {t: 'zarobek', x: Math.floor(p.x), y: Math.floor(p.y), amount: paid, people: 0, player: p.id})
  }
  if (g.time - z.swept < 30_000) return
  z.swept = g.time
  for (const [key, until] of g.world.plowed) if (until <= g.time) g.world.plowed.delete(key)
}

// --- Komunikaty ---

/** O czym warto mówić głośno. Zwykły deszcz każdy widzi sam. */
const WIESCI: Partial<Record<ZjawiskoId, readonly string[]>> = {
  upal: ['Upał. Lodziarnie proszą o wyrozumiałość, a najlepiej o drugą zamrażarkę.', 'Upał. Kto ma dom nad wodą, ten ma dziś gości.'],
  gololedz: ['Gołoledź. Stowarzyszenie Blacharzy pozdrawia kierowców.', 'Gołoledź. Prosimy hamować z wczorajszą datą.'],
  przymrozek: ['Przymrozek. Skrobaczki do szyb znowu zginęły.'],
  zamiec: ['Śnieżyca. Gmina ma jeden pług i dwie opinie, gdzie on jest.', 'Śnieżyca. Wyprzedaje się wszystko oprócz namiotów.'],
  burza: ['Burza. Prosimy nie stać pod drzewem, pod słupem ani pod wrażeniem.'],
  wichura: ['Wichura. Wiatraki pracują, parasole składają wypowiedzenia.'],
  piasek: ['Burza piaskowa. Mycie auta odwołane do odwołania.'],
  mgla: ['Mgła. Kto widzi ten komunikat, stoi za blisko.'],
  piekny: ['Piękny dzień. Nikt nie wie, na co teraz narzekać.']
}
/** To samo zdanie wraca dopiero po trzech dobach, a między dowolnymi dwoma musi minąć kilka minut */
const SAME_MS = 48 * 60_000
const ANY_MS = 6 * 60_000

/** Komunikat dostają tylko ci, którzy w tej krainie są: na pustyni nikogo nie obchodzi śnieżyca w tajdze */
function announce(g: Game): void {
  const {said} = zimaOf(g)
  // Kolej ogłasza swoje kłopoty sama i to ona ma pierwszeństwo przy megafonie
  if (g.time - (g.climate.said[g.climate.trouble] ?? -Infinity) < 60_000) return
  const lands = new Map<BiomeId, Player[]>()
  for (const {player: p} of g.sessions.values()) {
    const land = landOf(g, p)
    const here = lands.get(land)
    if (here) here.push(p)
    else lands.set(land, [p])
  }
  for (const [land, people] of lands) {
    if (g.time - (said.get(land) ?? -Infinity) < ANY_MS) continue
    const id = trwa(land, g.time).find(one => WIESCI[one] && g.time - (said.get(land + one) ?? -Infinity) > SAME_MS)
    // Tylko początek: kto wszedł w środku upału, widzi go na zegarze
    if (!id || silaOf(id, land, g.time - 40_000) >= WIDAC) continue
    said.set(land, g.time)
    said.set(land + id, g.time)
    const lines = id === 'burza' ? [...WIESCI.burza!, PO_BURZY[fromSea(land)].wiesc] : WIESCI[id]!
    const text: Msg = lines[hash(Math.floor(g.time / SAME_MS), 5) % lines.length]!
    for (const p of people) g.out.player(p.id, 'megafon', text)
  }
}

/** Burza wyłączyła prąd: mówi o tym tylko tym, którzy właśnie siedzą po ciemku */
function stepPrad(g: Game): void {
  const {dark} = zimaOf(g)
  const near = new Map<number, Player[]>()
  for (const {player: p} of g.sessions.values()) {
    const town = g.world.townAt(Math.floor(p.x), Math.floor(p.y))
    if (!town) continue
    const here = near.get(town.id)
    if (here) here.push(p)
    else near.set(town.id, [p])
  }
  for (const [id, people] of near) {
    const town = g.world.towns.get(id)!
    const out = bezPradu(id, landOf(g, town), g.time)
    if (out === dark.has(id)) continue
    if (out) dark.add(id)
    else dark.delete(id)
    const text = out
      ? '{miasto}: burza wyłączyła prąd. Korki szukają świeczki, świeczka szuka zapałek.'
      : '{miasto}: prąd wrócił. Lodówki udają, że nic się nie stało.'
    for (const p of people) g.toast(p, msg(text, {miasto: town.name}))
  }
  for (const id of dark) if (!near.has(id)) dark.delete(id)
}

/** Zaraz po wejściu gracz ma co czytać i bez nas */
const POWITANIE_MS = 2 * 60_000
/** Komu zimno, ten dowiaduje się dlaczego idzie wolniej, najwyżej raz na dobę */
function shiver(g: Game): void {
  for (const {player: p, since} of g.sessions.values()) {
    if (p.level < HART || g.time - since < POWITANIE_MS) continue
    if (p.auto !== null || p.riding !== null || marznie(landOf(g, p), g.time, ochronaOf(p.look)) < 0.5) continue
    if (g.ready(p, 'marznie', 16 * 60_000)) g.toast(p, 'Zęby dzwonią, nogi zwalniają. Coś cieplejszego kupisz w sklepie z ubraniami.')
  }
}

/** Raz na sekundę */
export function stepPogoda(g: Game): void {
  stepPlugi(g)
  stepKuligi(g)
  const second = Math.floor(g.tick / 10)
  if (second % 5 === 0) announce(g)
  if (second % 5 === 1) shiver(g)
  if (second % 3 === 2) stepPrad(g)
}
