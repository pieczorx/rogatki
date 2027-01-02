import {PLOT} from '../../shared/balance.ts'
import {frontOf, morzeTrouble, pirsPrzy, przedZlozem, shoreTrouble, waterNear} from '../../shared/brzeg.ts'
import {type BuildingType, buildingType} from '../../shared/catalog/buildings.ts'
import {PIRS, STOPS} from '../../shared/catalog/przystanki.ts'
import {scina} from '../../shared/drogi.ts'
import {DX, DY, type Point, tileOf} from '../../shared/geo.ts'
import {say as powiedz, tr} from '../../shared/i18n/tlumacz.ts'
import {tradeOf} from '../../shared/czynsz.ts'
import {foundingPlots, gdzieIndziej, pozaMiastem, townBy, wideningPlots, windName, zakladaOsade} from '../../shared/miasta.ts'
import {obrotyNaSkos, srodekNaSkosie, stoiNaSkos, umieNaSkos, zleNaSkos} from '../../shared/naSkosie.ts'
import {angleOf, cellsOf, fitsUnder} from '../../shared/obrys.ts'
import {hash} from '../../shared/random.ts'
import {jako, obrys, type Stojacy, zlyPirs} from '../../shared/przystanki.ts'
import {isBuildable, isRock, isWater, type Resource, Terrain} from '../../shared/worldgen.ts'
import {zajezdnia} from '../../shared/zajezdnie.ts'
import {maTransport, polaBudynku} from '../../shared/transport.ts'
import {HALF_HERE, hostOf, plotsUnder, quotePlots} from '../../shared/ziemia.ts'
import {buildingShape} from '../render/models/index.ts'
import type {Draft} from '../render/overlay.ts'
import {footing} from '../render/town.ts'
import {newName} from '../rozeznanie.ts'
import {type BuildPlan, facing, ui} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {dopytaj, wycenaTu} from '../wyceny.ts'
import {czemuRog, nastepnyObrot, scieteRogi, zaRogiem} from './naSkosie.ts'
import {zKimWymieni} from './obok.ts'
import {zasiegBudynku} from './zasieg.ts'
import {EMPTY, type Idea, noRoom, notForSale, type Planner} from './plan.ts'
import {coStoi} from './przystanek.ts'

export const GOOD = '#4fe07a'
export const BAD = '#ff4b3e'

/** Te same zasady co na serwerze: ściana chce gołej ziemi, a pod łukiem może biec tor, droga i woda */
function crowded(type: BuildingType, x: number, y: number, turn: number): string | null {
  for (const c of cellsOf(type, turn)) {
    const [tx, ty] = [x + c.x, y + c.y]
    const here = world.buildingsAt(tx, ty)
    if (world.spis.nad(tx, ty) < Infinity) return tr('Nad głową wisi jezdnia')
    for (const {b, solid} of here) {
      const other = buildingType(b.type)
      if (solid === c.solid || !(solid ? fitsUnder(other, type) : fitsUnder(type, other)))
        return solid ? tr('Coś tu już stoi') : tr('To miejsce ma już dach')
    }
    // Zajęte bez budynku znaczy peron, a ten pod dachem może stać
    if (c.solid && world.occupied(tx, ty)) return tr('Coś tu już stoi')
    if (type.naMorzu) {
      if (!type.deposit && world.ropa(tx, ty)) return tr('Pod spodem jest ropa, szkoda zabudować')
      if (world.gen.sightAt(tx, ty)) return tr('Rafa jest pod ochroną')
      if (world.rail(tx, ty) || world.tram(tx, ty) || world.road(tx, ty) || world.bridgeInfo(tx, ty)) return tr('Tędy biegnie most')
      continue
    }
    if (type.deposit) continue
    if (world.deposit(tx, ty)) return tr('Tu jest złoże, szkoda zabudować')
    const kind = world.kind(tx, ty)
    if (!c.solid && !type.onWater) {
      if (isRock(kind)) return tr('Za stromo')
      continue
    }
    if (world.rail(tx, ty) || world.tram(tx, ty) || world.road(tx, ty))
      return type.plan && !type.onWater ? tr('Tor i droga zmieszczą się tylko pod łukiem') : tr('Tędy ktoś jeździ')
    if (scina(world, tx, ty)) return czemuRog(type)
    if (world.przody.dotyka(tx, ty)) return tr('Wchodzi tu przodem dom, który stoi na skos')
    if (!type.onWater && !isBuildable(kind)) return tr('Za mokro albo za stromo')
  }
  const skos = stoiNaSkos(turn) ? zleNaSkos(world, type, {x, y, turn}, ui.me?.id ?? 0) : null
  if (skos) return powiedz(skos)
  const trouble = type.naMorzu ? morzeTrouble(type, x, y, turn, kindAt) : type.onWater && shoreTrouble(type, x, y, turn, kindAt)
  if (trouble) return tr(trouble)
  const bezPirsu = type.pirs && zlyPirs(world, PIER, pirsDla(type, x, y, turn), {nazwij: coStoi})
  return bezPirsu ? tr('Pirs staje przed frontem. {powod}', {powod: bezPirsu.error}) : null
}

const PIER = STOPS.get(PIRS)!
/** Pirs, który stanie razem z tym budynkiem */
const pirsDla = (type: BuildingType, x: number, y: number, turn: number): Stojacy =>
  jako(PIER, 'woda', {...pirsPrzy({type, x, y, turn}, PIER.deep), waski: false})

/** Ile pól ulicy biegnie przed frontem */
function street(size: number, x: number, y: number, turn: number): number {
  const d = frontOf(turn)
  let n = 0
  for (let i = 0; i < size; i++) {
    const tx = DX[d] ? (DX[d] > 0 ? x + size : x - 1) : x + i
    const ty = DY[d] ? (DY[d] > 0 ? y + size : y - 1) : y + i
    if (world.road(tx, ty)) n++
  }
  return n
}

const portowy = (type: BuildingType): boolean => type.shelf === 'port' && !type.naMorzu

/** Ile wody, na której ten budynek pracuje, jest za jego plecami; najbliższa liczy się najbardziej */
function waterBehind(type: BuildingType, x: number, y: number, turn: number): number {
  const {size} = type
  const d = frontOf(turn)
  let n = 0
  for (let i = 0; i < size; i++) {
    for (let far = 1; far <= 3; far++) {
      const tx = DX[d] ? (DX[d] > 0 ? x - far : x + size - 1 + far) : x + i
      const ty = DY[d] ? (DY[d] > 0 ? y - far : y + size - 1 + far) : y + i
      const kind = kindAt(tx, ty)
      if (isWater(kind) && (type.onWater || type.river || kind !== Terrain.RIVER)) n += 4 - far
    }
  }
  return n / size
}

/** Dopóki gracz sam nie obróci, front patrzy na ulicę, port stoi tyłem do wody, a brama trafia nad tor */
function bestTurn(type: BuildingType, x: number, y: number): number {
  let best = 0
  let most = -Infinity
  const port = portowy(type)
  for (const turn of [0, 1, 2, 3, ...(umieNaSkos(type) ? obrotyNaSkos(world, x, y) : [])]) {
    const score =
      // Zwykła ulica tuż przy ścianie jest trochę lepsza niż skos za rogiem
      (type.naMorzu ? 0 : stoiNaSkos(turn) ? 0.9 : street(type.size, x, y, turn)) +
      (port ? waterBehind(type, x, y, turn) * 9 : 0) -
      (crowded(type, x, y, turn) ? 100 : 0)
    if (score <= most) continue
    most = score
    best = turn
  }
  return best
}

/** Port sam szuka sobie brzegu obok wskaźnika, bo w linię wody trudno trafić co do pola, a duży trzeba by odsunąć o pół długości */
const shoreReach = (size: number): number => 3 + Math.ceil(size / 2)

function nearestShore(type: BuildingType, x: number, y: number, set: number | undefined): Point | null {
  const reach = shoreReach(type.size)
  for (let r = 0; r <= reach; r++) {
    let best: Point | null = null
    let most = -Infinity
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue
        const at = {x: x + dx, y: y + dy}
        if (type.nearWater && !waterNear(type, at.x, at.y, kindAt)) continue
        const turn = set ?? bestTurn(type, at.x, at.y)
        if (crowded(type, at.x, at.y, turn)) continue
        const score = waterBehind(type, at.x, at.y, turn) - Math.hypot(dx, dy)
        if (score <= most) continue
        most = score
        best = at
      }
    }
    if (best) return best
  }
  return null
}

/** Zajezdnia dosuwa się do ulicy obok wskaźnika: z placu oddalonego o jedno pole nie byłoby wyjazdu */
const DO_ULICY = 2
const zPlacem = (type: BuildingType): boolean => (zajezdnia(type.id)?.stanowiska.length ?? 0) > 0

function przyUlicy(type: BuildingType, x: number, y: number, set: number | undefined): Point | null {
  let best: Point | null = null
  let most = -Infinity
  for (let dx = -DO_ULICY; dx <= DO_ULICY; dx++) {
    for (let dy = -DO_ULICY; dy <= DO_ULICY; dy++) {
      const at = {x: x + dx, y: y + dy}
      const turn = set ?? bestTurn(type, at.x, at.y)
      const pola = street(type.size, at.x, at.y, turn)
      const score = pola * 9 - Math.hypot(dx, dy)
      if (!pola || score <= most || crowded(type, at.x, at.y, turn)) continue
      most = score
      best = at
    }
  }
  return best
}

function nearestDeposit(p: Point, resource: Resource): Point | null {
  let best: Point | null = null
  let near = 6
  for (let dx = -5; dx <= 5; dx++) {
    for (let dy = -5; dy <= 5; dy++) {
      const d = resource === 'ropa' ? world.ropa(p.x + dx, p.y + dy) : world.deposit(p.x + dx, p.y + dy)
      const far = Math.hypot(dx, dy)
      if (d?.resource !== resource || far >= near) continue
      near = far
      best = {x: d.x, y: d.y}
    }
  }
  return best
}

const kindAt = (x: number, y: number): Terrain => world.kind(x, y)

/** Do której miejscowości trafi budynek, o ile ją powiększy i co z tego ma ten, kto go stawia */
function belongs(type: BuildingType, plots: readonly number[]): {gains: number[]; found: boolean; say: BuildPlan['say']} {
  const townOn = (plot: number): number | undefined => world.plots.get(plot)
  const joins = pozaMiastem(type) ? null : townBy(townOn, plots)
  const town = joins && world.towns.get(joins.town)
  if (joins && town) {
    const co = {miasto: town.name}
    const gains = wideningPlots(townOn, plots, joins)
    const text =
      town.owner === ui.me?.id
        ? gains.length
          ? tr('Powiększy miejscowość {miasto}, a ty tu rządzisz.', co)
          : tr('Stanie w miejscowości {miasto}, a ty tu rządzisz.', co)
        : gains.length
          ? tr('Powiększy miejscowość {miasto}. Lokatorzy i klienci już tu są.', co)
          : tr('Stanie w miejscowości {miasto}. Lokatorzy i klienci już tu są.', co)
    return {gains, found: false, say: {text, good: true}}
  }
  if (!zakladaOsade(type)) {
    const trade = pozaMiastem(type) ? null : tradeOf(type)
    // Serwer daje na pustkowiu trzy dziesiąte zarobku; lepiej wiedzieć to przed zapłatą
    const samotny = trade === 'uslugi' || trade === 'turysci'
    return {
      gains: [],
      found: false,
      say: samotny ? {text: tr('Poza miejscowością zarobi niecałą jedną trzecią.'), good: false} : null
    }
  }
  return {
    gains: foundingPlots(townOn, plots),
    found: true,
    say: {text: tr('Założysz nową osadę: od razu rządzisz i masz 10% z biletów do niej.'), good: true}
  }
}

/** Podgląd liczy się przy każdym ruchu myszy, a granice miast stoją w miejscu */
let znane = {klucz: '', rada: null as string | null}

/** Ile się odsunąć, żeby dom założył własną osadę albo właśnie dołączył do sąsiedniej miejscowości */
function odsun(type: BuildingType, x: number, y: number, turn: number): string | null {
  if (pozaMiastem(type)) return null
  const klucz = [type.id, x, y, turn, world.plots.size, world.towns.size].join()
  if (klucz === znane.klucz) return znane.rada
  const half = Math.floor(type.size / 2)
  const p = gdzieIndziej(
    plot => world.plots.get(plot),
    (dx, dy) => plotsUnder({type: type.id, x: x + dx, y: y + dy, turn}),
    (dx, dy) => isWater(kindAt(x + half + dx, y + half + dy)) === (!!type.onWater || !!type.naMorzu)
  )
  const co = p && {n: p.pol, dokad: windName(p.wiatr)}
  const miasto = p?.town != null ? world.towns.get(p.town) : undefined
  let rada: string | null = null
  if (co && miasto) rada = tr('{n} {n|pole|pola|pól} dalej {dokad} dołączy do miejscowości {miasto}.', {...co, miasto: miasto.name})
  else if (co && zakladaOsade(type)) rada = tr('Własną osadę założysz {n} {n|pole|pola|pól} dalej {dokad}.', co)
  znane = {klucz, rada}
  return rada
}

/** Pole, na którym budynek stoi w podglądzie: od niego zależy, na ile stron da się go obrócić */
let pole: Point | null = null
export const obroconyBudynek = (type: BuildingType): number =>
  pole ? nastepnyObrot(facing.turn, type, pole.x, pole.y) : (facing.turn + 1) % 4

export const planBuilding: Planner<'budynek'> = (tool, c): Idea => {
  const type = buildingType(tool.type)
  const {size} = type
  const zloze = type.deposit ? nearestDeposit(c.hover, type.deposit) : null
  const deposit = zloze && {x: zloze.x - przedZlozem(type), y: zloze.y - przedZlozem(type)}
  const [cx, cy] = [Math.floor(c.exact.x - (size - 1) / 2), Math.floor(c.exact.y - (size - 1) / 2)]
  const snapped =
    deposit ??
    (portowy(type) ? nearestShore(type, cx, cy, tool.turn) : zPlacem(type) ? przyUlicy(type, cx, cy, tool.turn) : null) ??
    zaRogiem(type, {x: cx, y: cy}, c.exact, tool.turn, (at, obrot) => crowded(type, at.x, at.y, obrot) !== null)
  const {x, y} = snapped ?? {x: cx, y: cy}
  // Dom obrócony na skos wraca do zwykłego ustawienia, gdy odsunąć go od drogi, do której stał frontem
  const wraca = stoiNaSkos(tool.turn) && !obrotyNaSkos(world, x, y).includes(tool.turn)
  const turn = wraca ? bestTurn(type, x, y) : (tool.turn ?? bestTurn(type, x, y))
  const srodek = stoiNaSkos(turn) ? srodekNaSkosie({x, y, turn}) : {x: x + size / 2, y: y + size / 2}
  facing.turn = turn
  pole = {x, y}
  const plots = plotsUnder({type: tool.type, x, y, turn})
  const land = quotePlots(world, ui.me?.id ?? 0, plots)
  const {w: wycena, pewna} = wycenaTu(type, x, y)
  const cost = (type.price ?? 0) + (type.pirs ? PIER.price : 0) + land.cost + (wycena?.koszt ?? 0)
  // Wielki budynek w kilku odmianach liczyłby się od nowa przy każdym ruchu myszy
  const seed = size > 2 ? 7 : hash(x, y, 13)
  const wrong =
    type.deposit && !deposit
      ? tr('To stawia się dokładnie na złożu')
      : (crowded(type, x, y, turn) ??
        (type.nearWater && !waterNear(type, x, y, kindAt)
          ? type.river
            ? tr('Musi stać nad wodą')
            : tr('Musi stać nad jeziorem albo morzem')
          : null) ??
        (c.near({x: x + size / 2 - 0.5, y: y + size / 2 - 0.5}) ? null : tr('Za daleko, trzeba podejść bliżej')) ??
        (land.blocked === null ? null : notForSale(land.blocked)) ??
        (hostOf(world, ui.me?.id ?? 0, plots, land) === null ? tr(HALF_HERE) : null) ??
        noRoom(land.buy.length) ??
        (wycena?.brak ? tr('Brakuje materiałów') : null))
  const color = wrong ? BAD : GOOD
  const mine = plots.filter(p => world.parcel(p)?.owner === ui.me?.id)
  const draft: Draft = {
    area: {
      cells: [
        ...cellsOf(type, turn).map(q => ({x: x + q.x, y: y + q.y, solid: q.solid})),
        ...(type.pirs ? obrys(pirsDla(type, x, y, turn), PIER).map(q => ({...q, solid: false})) : [])
      ],
      color,
      front: {x: srodek.x - size / 2, y: srodek.y - size / 2, size, dir: frontOf(turn), water: portowy(type)}
    },
    rogi: type.naMorzu ? [] : scieteRogi(x, y, size),
    plots: {free: land.buy.map(b => tileOf(b.plot)), own: mine.map(tileOf), hover: null, bad: false},
    ghost: {
      key: `${tool.type}${seed % 97}`,
      shape: () => buildingShape(tool.type, seed),
      x: srodek.x,
      y: srodek.y,
      z: footing(type, x, y, turn).high,
      turn: angleOf(turn),
      bad: wrong !== null
    }
  }
  const {gains, found, say: gdzie} = belongs(type, plots)
  const bezWyjazdu = zPlacem(type) && !street(size, x, y, turn)
  // Budynek na morzu przynosi i przystanek, i tragarzy, więc o sąsiadów nie trzeba się martwić
  const towar = !maTransport(type)
    ? null
    : type.pirs
      ? {text: tr('Pirs i tragarze są w cenie. Dalej towar wozi statek z kapitanem.'), draft: {}}
      : zKimWymieni(polaBudynku({type: tool.type, x, y, turn}), type)
  const say = bezWyjazdu
    ? {text: tr('Plac nie dochodzi do ulicy, więc autobusy będą czekać na najbliższej jezdni.'), good: false}
    : towar
      ? {text: gdzie ? `${gdzie.text} ${towar.text}` : towar.text, good: true}
      : gdzie
  if (towar) Object.assign(draft, towar.draft)
  if (found) facing.name ??= newName()
  const plan = {
    ...EMPTY,
    cost,
    land: {cost: land.cost, plots: land.buy.length},
    say,
    found,
    odsun: wrong ? null : odsun(type, x, y, turn),
    ...(type.materials && {materialy: {wycena, liczy: !pewna}})
  }
  if (gains.length) draft.gains = gains.map(tileOf)
  const kolo = zasiegBudynku(type, {x, y, turn}, wrong === null)
  plan.daje = {typ: type.id, kolo: kolo && {text: powiedz(kolo.text), good: kolo.good}}
  if (kolo) draft.reach = kolo.reach
  if (wrong) return c.fail(draft, wrong, plan)
  return {
    draft: {...draft, text: {x: x + size / 2 - 0.5, y: y + size + 0.6, text: zl(cost), bad: false}},
    plan,
    actions: [{t: 'budynek', type: tool.type, x, y, turn, ...(found && {name: facing.name ?? ''}), ...(wycena && {dostawa: wycena.koszt})}],
    ...(!pewna && {dopytaj: () => dopytaj(type, x, y)}),
    ...(found && {label: tr('Załóż osadę · {cena:zl}', {cena: cost})}),
    ...(bezWyjazdu && {label: tr('Postaw mimo to · {cena:zl}', {cena: cost})})
  }
}

/** Środek działki na mapie pól */
export const middleOf = (plot: number): Point => {
  const p = tileOf(plot)
  return {x: p.x * PLOT + PLOT / 2, y: p.y * PLOT + PLOT / 2}
}
