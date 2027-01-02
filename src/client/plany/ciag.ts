import {reactive} from 'vue'
import {REFUND} from '../../shared/balance.ts'
import {colorOf, OZDOBY, type OzdobaType, ozdobaType} from '../../shared/catalog/ozdoby.ts'
import {type Ciag, CIAG_MAX, dobierz, type Ksztalt, naCiag, ogrodzenie, polaczone, type Stoi, ulozCiag} from '../../shared/ciagi.ts'
import type {Point} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {mayTake, snap, trinketLimit} from '../../shared/ozdoby.ts'
import type {OzdobaInfo} from '../../shared/protocol.ts'
import {mojBilet} from '../bilet.ts'
import {ozdobaModel} from '../render/models/ozdoby/index.ts'
import {pozaOf} from '../render/ozdoby.ts'
import type {Duchy} from '../render/rzad.ts'
import {type BuildTool, ui} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {EMPTY, type Idea, type PlanContext} from './plan.ts'

/** Jak ma biec następny płot; „sam” łapie się brzegu toru albo drogi, a na wolnym polu idzie za ręką */
export const plot = reactive({ksztalt: 'sam' as 'sam' | Exclude<Ksztalt, 'wzdluz'>})
const PO_KOLEI = {sam: 'rog', rog: 'odwrotnie', odwrotnie: 'skos', skos: 'dookola', dookola: 'sam'} as const
export const nastepnyKsztalt = (): void => void (plot.ksztalt = PO_KOLEI[plot.ksztalt])

/** Czy to, co jest w ręku, prowadzi się od początku do końca */
export const ciagnieSie = (tool: BuildTool | null): boolean => {
  const type = tool?.kind === 'ozdoba' ? OZDOBY.get(tool.type) : undefined
  return !!type && naCiag(type)
}

function* wOkolicy(x: number, y: number, r: number): Generator<OzdobaInfo> {
  for (const o of world.ozdoby.values()) if (Math.abs(o.x - x) <= r && Math.abs(o.y - y) <= r) yield o
}

/** Ten sam model w jednym rzędzie, a furtki i bramy osobno */
function duchy(list: readonly (Stoi & {color?: string})[], bad: boolean, znak = '', farba?: string): Duchy[] {
  const out = new Map<string, {key: string; shape: Duchy['shape']; at: ReturnType<typeof pozaOf>[]; bad: boolean}>()
  for (const k of list) {
    const type = ozdobaType(k.type)
    const color = (type.tint ? (k.color ?? farba) : undefined) ?? colorOf(type)
    const key = `${znak}${k.type} ${color}`
    let d = out.get(key)
    if (!d) out.set(key, (d = {key, shape: () => ozdobaModel(k.type, color).shape, at: [], bad}))
    d.at.push(pozaOf(type, k.x, k.y, k.turn))
  }
  return [...out.values()]
}

/** Ile z tego wyjdzie i co zostanie z dziurą: jedno zdanie, zanim ktokolwiek zapłaci */
function opowiedz(c: Ciag): {text: string; good: boolean} {
  const dobre =
    c.ksztalt === 'wzdluz'
      ? tr('Trzyma się brzegu toru albo drogi.')
      : c.ksztalt === 'dookola'
        ? tr('Dookoła, razem z furtką.')
        : c.przejscia
          ? tr('Tam, gdzie coś przejeżdża, stanie brama.')
          : tr('Każdy i tak przez niego przelezie, jak się uprze.')
  if (!c.pominiete.length || !c.powod) return {text: dobre, good: true}
  return {text: `${tr('Zostanie dziura na {n} {n|pole|pola|pól}.', {n: c.pominiete.length})} ${tr(c.powod)}`, good: false}
}

/** Cały płot od początku do wskaźnika; null, gdy to jeszcze jeden kawałek, a nie ciąg */
export function planCiagu(type: OzdobaType, color: string | undefined, c: PlanContext): Idea | null {
  const {start} = c
  if (!start) return null
  const od = {x: snap(start.x), y: snap(start.y)}
  const kres = {x: snap(c.exact.x), y: snap(c.exact.y)}
  if (Math.hypot(kres.x - od.x, kres.y - od.y) < 0.7) return null
  const {id = -1, level = 1} = ui.me ?? {}
  const ksztalt = plot.ksztalt === 'sam' ? dobierz(world, od, kres) : plot.ksztalt
  const ciag = ulozCiag(world, {id, level}, type, ksztalt, od, kres, wOkolicy)
  if (!ciag) return null
  const {kawalki, cena} = ciag
  const metka = {x: kres.x - 0.5, y: kres.y - 0.5}
  const ile = tr('{n} {n|kawałek|kawałki|kawałków}', {n: kawalki.length})
  const wolne = trinketLimit(level, !!mojBilet()) - (ui.me?.drobiazgi ?? 0)
  const reason =
    (type.level ?? 1) > level
      ? tr('Od poziomu {n}', {n: type.level!})
      : !kawalki.length
        ? tr(ciag.powod ?? 'Tu już stoi płot')
        : kawalki.length > CIAG_MAX
          ? tr('Za długi płot naraz. Najwyżej {n} kawałków.', {n: CIAG_MAX})
          : [od, kres, ...kawalki].some(k => !c.near({x: k.x - 0.5, y: k.y - 0.5}))
            ? tr('Za daleko, trzeba podejść bliżej')
            : ciag.ciasno
              ? tr('Na tej działce nie zmieści się już nawet krasnal')
              : kawalki.length > wolne
                ? tr('Ten płot to {n} {n|kawałek|kawałki|kawałków}, a masz miejsce na {ile}. Więcej z wyższym poziomem.', {
                    n: kawalki.length,
                    ile: Math.max(0, wolne)
                  })
                : null
  const dziury = ciag.pominiete.length && !reason ? {tiles: {at: ciag.pominiete, color: '#ff4b3e'}} : {}
  const rzad = duchy(kawalki, reason !== null, '', color)
  if (reason) return c.fail({rzad, text: {...metka, text: reason, bad: true}}, reason)
  return {
    draft: {rzad, ...dziury, text: {...metka, text: `${ile} · ${zl(cena)}`, bad: false}},
    plan: {...EMPTY, cost: cena, started: true, say: opowiedz(ciag)},
    actions: [{t: 'postaw-ciag', type: type.id, ksztalt, x1: od.x, y1: od.y, x2: kres.x, y2: kres.y, cena, ...(color && {color})}],
    ...(ciag.koniec && {next: ciag.koniec})
  }
}

// --- Rozbieranie ---

const doZabrania = (at: Point, near: number): OzdobaInfo | null => {
  let best: OzdobaInfo | null = null
  const me = ui.me?.id ?? -1
  for (const o of world.ozdoby.values()) {
    const type = ozdobaType(o.type)
    if (!ogrodzenie(type) || !mayTake(world, me, o, type)) continue
    const far = Math.hypot(o.x - at.x, o.y - at.y) - type.wide! * 0.6
    if (far >= near) continue
    near = far
    best = o
  }
  return best
}

/** Czy od tego miejsca da się pociągnąć rozbieranie płotu */
export const rozbieralny = (at: Point): boolean => doZabrania(at, 0.32) !== null

/** Płot od kawałka, od którego zaczęto, do tego pod wskaźnikiem, także za róg i razem z furtkami */
export function razeCiag(from: Point, to: Point, fail: PlanContext['fail']): Idea {
  const od = doZabrania(from, 0.4)
  const kres = doZabrania(to, 1.2)
  if (!od || !kres) return fail({}, tr('Przeciągnij wzdłuż płotu'))
  const me = ui.me?.id ?? -1
  const list = polaczone(
    [...world.ozdoby.values()].filter(o => mayTake(world, me, o, ozdobaType(o.type))),
    od,
    kres
  )
  if (!list.length) return fail({rzad: duchy([od], true, 'bez ')}, tr('Ten płot nie łączy się z tamtym'))
  const some = list.slice(0, CIAG_MAX)
  const zwrot = some.reduce((sum, o) => sum + (o.owner === me ? Math.round(ozdobaType(o.type).price * REFUND) : 0), 0)
  const ile = tr('{n} {n|kawałek|kawałki|kawałków}', {n: some.length})
  return {
    draft: {
      rzad: duchy(some, true, 'bez '),
      text: {x: kres.x - 0.5, y: kres.y - 0.5, text: zwrot ? `${ile} · +${zl(zwrot)}` : ile, bad: false}
    },
    plan: {...EMPTY, started: true},
    actions: [{t: 'zabierz-ciag', ids: some.map(o => o.id)}]
  }
}
