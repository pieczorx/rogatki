import {czynny} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {chunkAt, distance} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {farFrom} from '../../shared/jazda.ts'
import {dolej, podSciana, SZAMBIARKA, type Szambo, SZAMBO_CENA, WAZ, WIADRO} from '../../shared/szambo.ts'
import {tellLater} from '../do/ziemia.ts'
import {type Game, refuse} from '../game.ts'
import type {Building, Player} from '../types.ts'
import {fleetOf} from './auta.ts'

/** Kałuże żyją parę minut, więc wystarczy im pamięć serwera: po restarcie ulica jest czysta i nikt nie narzeka */
const kaluze = new WeakMap<Game, Map<number, Szambo>>()
function szambaOf(g: Game): Map<number, Szambo> {
  let map = kaluze.get(g)
  if (!map) kaluze.set(g, (map = new Map()))
  return map
}
export const szamboPrzy = (g: Game, id: number): Szambo | undefined => szambaOf(g).get(id)

const powiedz = (g: Game, b: Building, s: Szambo | null): void => g.out.chunk(chunkAt(b.x, b.y), 'szambo', {dom: b.id, szambo: s})

/** Wieść do właściciela: od razu i z przyciskiem do sprzątania, a gdy go nie ma, zaraz po powrocie. Dolewki pod nieobecność przemilczamy. */
function donies(g: Game, b: Building, text: Msg, dolewka: boolean): void {
  const owner = g.world.players.get(b.owner!)
  if (!owner) return
  if (g.isOnline(owner.id)) g.out.player(owner.id, 'dymek', {text, tone: 'zle', szambo: b.id})
  else if (!dolewka) tellLater(g, owner, text)
}

export function wylej(g: Game, p: Player, dom: number): void {
  const a = g.world.autos.get(p.auto ?? -1)
  if (!a || a.type !== SZAMBIARKA || fleetOf(g).wheels.get(a.id)?.player !== p)
    return refuse('Do tego trzeba siedzieć za kierownicą szambiarki')
  if (Math.abs(a.v) > 1.2) refuse('Najpierw stań. Wąż to nie zabawka.')
  const b = g.world.buildings.get(dom) ?? refuse('Tego domu już nie ma')
  if (b.owner === null) refuse('Ten dom jest niczyj. Nikt by się nie zdenerwował.')
  if (b.owner === p.id) refuse('Pod własnym domem? Są tańsze sposoby na samotność.')
  if (farFrom(buildingType(b.type), b, a.x, a.y) > WAZ) refuse('Wąż nie sięga. Podjedź bliżej.')
  if (!g.ready(p, 'szambo', 3000)) refuse('Pompa jeszcze pracuje')
  g.charge(p, SZAMBO_CENA, 'zakupy')
  const all = szambaOf(g)
  const stare = all.get(b.id)
  const s: Szambo = {...(stare ?? podSciana(b, a)), until: dolej(g.time, stare?.until), kto: p.id, imie: p.name}
  all.set(b.id, s)
  powiedz(g, b, s)
  g.out.chunk(chunkAt(s.x, s.y), 'efekt', {t: 'szambo', x: s.x, y: s.y, z: {x: a.x, y: a.y}})
  g.bump(p, 'szamba')
  const co = msg(czynny(b).name)
  donies(
    g,
    b,
    stare
      ? msg('{imie} dolewa pod twoim domem: {dom}. Kałuża ta sama, smród dłuższy.', {imie: p.name, dom: co})
      : msg('{imie} opróżnia szambiarkę pod twoim domem: {dom}. Wystarczy raz posprzątać.', {imie: p.name, dom: co}),
    !!stare
  )
  g.toast(p, msg('Beczka pusta. {co} ma nowy zapach.', {co}), 'dobrze')
}

export function posprzataj(g: Game, p: Player, dom: number): void {
  const b = g.world.buildings.get(dom) ?? refuse('Tego domu już nie ma')
  const s = szambaOf(g).get(dom) ?? refuse('Tu już czysto')
  if (b.owner !== p.id && distance(p.x, p.y, s.x, s.y) > WIADRO) refuse('Podejdź bliżej z tym wiadrem')
  szambaOf(g).delete(dom)
  powiedz(g, b, null)
  if (b.owner === p.id) return
  // Kto sprząta u kogoś innego, ten zasłużył na dobre słowo, byle nie sprzątał po sobie
  if (s.kto !== p.id) g.experience(p, 3, 'przygody')
  const owner = g.world.players.get(b.owner ?? -1)
  if (owner && g.isOnline(owner.id)) g.toast(owner, msg('{imie} sprząta kałużę pod twoim domem.', {imie: p.name}), 'dobrze')
}

/** Raz na sekundę: co wyschło albo straciło dom, znika */
export function stepSzambo(g: Game): void {
  const all = kaluze.get(g)
  if (!all?.size) return
  for (const [id, s] of all) {
    const b = g.world.buildings.get(id)
    if (b && s.until > g.time) continue
    all.delete(id)
    if (b) powiedz(g, b, null)
  }
}
