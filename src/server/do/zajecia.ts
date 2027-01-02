import {type WaterKind, waterOf} from '../../shared/fish.ts'
import {chunkAt} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {type NaPokladzie, zeSwiata} from '../../shared/poklady.ts'
import {BAR, ESKORTA, ESKORTA_XP, ktoreNurkowanie, type Mewa, NAJEDZONE, type ZBaruId, zlapie} from '../../shared/zajecia.ts'
import {type Game, refuse} from '../game.ts'
import {ruchOf} from '../sim/ruchwodny.ts'
import {afloat, crewOn} from '../sim/statki.ts'
import type {Player, Statek} from '../types.ts'
import type {Doer} from './wejscie.ts'

// Co robi pasażer, gdy prom płynie: łowi z burty (fishing.ts), karmi mewy i stoi przy barze. Każde kończy się samo po dobiciu.

/** Stoi przy przystani: rampa leży albo kapitan czeka na pasażerów */
export const dobity = (g: Game, s: Statek): boolean => g.world.rampy.all.has(s.id) || (ruchOf(g).kursy.get(s.id)?.przy ?? null) !== null

/** Statek, na którym gracz jest gościem w trakcie rejsu */
export function wRejsie(g: Game, p: Player): Statek {
  const s = g.world.statki.get(p.statek ?? -1) ?? refuse('To zajęcie na rejs, a nie na brzeg')
  if (s.helm === p.id) refuse('Sternik ma zajęte ręce')
  if (!afloat(s) || dobity(g, s)) refuse('Statek stoi przy brzegu. Poczekaj, aż odbije.')
  return s
}

export const miejsceNa = (s: Statek, p: Player): NaPokladzie => p.na ?? zeSwiata(s, p.x, p.y)

/** Jaka woda jest pod statkiem; w porcie i pod mostem liczy się ta, po której przypłynął */
export const wodaPod = (g: Game, s: Statek): WaterKind | null => waterOf(g.world.kind(Math.floor(s.x), Math.floor(s.y)))

// --- Mewy ---

interface Karmienie {
  /** Dokąd płynął statek; następny rejs zaczyna się od nowa */
  cel: number | null
  ostatnio: number
  razem: number
  eskorta: boolean
  ludzie: Map<number, {seria: number; zlapane: number; ktore: number}>
}
const stada = new WeakMap<Statek, Karmienie>()
/** Bez kapitana nie wiadomo, kiedy rejs się skończył, więc mewy zapominają po takiej przerwie */
const PRZERWA_MS = 5 * 60_000
/** Tyle może się różnić zegar przeglądarki razem z drogą przez sieć */
const POSLIZG_MS = 2500

function karmienie(g: Game, s: Statek): Karmienie {
  const cel = ruchOf(g).kursy.get(s.id)?.cel ?? null
  let k = stada.get(s)
  if (!k || k.cel !== cel || g.time - k.ostatnio > PRZERWA_MS)
    stada.set(s, (k = {cel, ostatnio: g.time, razem: 0, eskorta: false, ludzie: new Map()}))
  k.ostatnio = g.time
  return k
}

function nakarm(g: Game, p: Player, czas: number): Mewa {
  const s = wRejsie(g, p)
  if (!Number.isFinite(czas) || Math.abs(g.time - czas) > POSLIZG_MS) refuse('Mewa już odleciała')
  const k = karmienie(g, s)
  const ja = k.ludzie.get(p.id) ?? {seria: 0, zlapane: 0, ktore: 0}
  k.ludzie.set(p.id, ja)
  const ktore = ktoreNurkowanie(s.id, czas)
  if (ktore <= ja.ktore) refuse('Jedna bułka na jedną mewę')
  ja.ktore = ktore
  const trafiona = zlapie(s.id, czas, ja.seria)
  if (trafiona) {
    ja.seria++
    k.razem++
    if (++ja.zlapane <= NAJEDZONE) g.experience(p, 1, 'przygody')
  } else ja.seria = 0
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'mewa', statek: s.id, player: p.id, trafiona, razem: k.razem})
  if (k.razem >= ESKORTA && !k.eskorta) {
    k.eskorta = true
    for (const kto of crewOn(g, s)) if (k.ludzie.get(kto.id)?.zlapane) g.experience(kto, ESKORTA_XP, 'przygody')
    g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'brawo', player: p.id, text: 'Eskorta mew!'})
  }
  return {trafiona, seria: ja.seria, zlapane: ja.zlapane, razem: k.razem}
}

// --- Bar ---

/** Kupuje sobie albo stawia wszystkim na pokładzie; połowa utargu idzie do armatora */
function zamow(g: Game, p: Player, co: ZBaruId, wszystkim: boolean): void {
  const s = wRejsie(g, p)
  if (!Object.hasOwn(BAR, co)) refuse('Tego w barze nie ma')
  if (!g.ready(p, 'bar', 1500)) refuse('Barman jeszcze nalewa')
  const {name, price, buff} = BAR[co]
  const goscie = wszystkim ? crewOn(g, s) : [p]
  const suma = price * goscie.length
  g.charge(p, suma, 'zakupy')
  const owner = g.world.players.get(s.owner)
  if (owner && owner !== p) {
    g.earn(owner, Math.round(suma / 2), 'sklepy')
    g.track.pay(owner.id, 'bilety', Math.round(suma / 2))
  }
  for (const kto of goscie) {
    const {buffs} = g.sessions.get(kto.id) ?? {}
    if (!buffs) continue
    const stary = buffs[buff.trait]
    // Mocniejsza rzecz, którą ktoś już zjadł, zostaje
    const slabsza = !stary || stary.until < g.time || Math.abs(stary.k - 1) <= Math.abs(buff.k - 1)
    if (slabsza) buffs[buff.trait] = {k: buff.k, until: g.time + buff.s * 1000}
    g.tell(kto, {buffs})
    g.out.chunk(chunkAt(kto.x, kto.y), 'efekt', {t: 'bar', player: kto.id, co})
    if (kto !== p) g.toast(kto, msg('{imie} stawia: {co}', {imie: p.name, co: msg(name)}), 'dobrze')
  }
}

export const doZajecia: Doer = (g, p, a) => {
  switch (a.t) {
    case 'nakarm-mewe':
      return {ok: true, mewa: nakarm(g, p, Number(a.czas))}
    case 'bar':
      zamow(g, p, a.co, a.wszystkim === true)
      return {ok: true}
    default:
      return undefined
  }
}
