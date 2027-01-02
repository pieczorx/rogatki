import {czynny} from '../../shared/budowy.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {distance, type Point} from '../../shared/geo.ts'
import {isRegional} from '../../shared/handel.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {deliveryLimit, levelForMore} from '../../shared/limity.ts'
import {hash} from '../../shared/random.ts'
import {HURTOWNIA_DALEKO, miejsceNa, NIE_Z_HURTOWNI, type Znaki} from '../../shared/surowce.ts'
import {zHurtowni, zMagazynu} from '../../shared/zamawianie.ts'
import {moze} from '../../shared/ziemia.ts'
import {tellLater} from '../do/ziemia.ts'
import {type Game, refuse} from '../game.ts'
import type {Building, Player, Transport} from '../types.ts'
import {czyMagazyn, doloz, gdziePoszlo, odloz, podziel, przeniesNadwyzke, przewiezione, wolne, zabierz, znakiDla} from './magazyny.ts'
import {farAt} from './rynek.ts'
import {okolicaOf, przepuszcza} from './wezel.ts'

/**
 * Dostawy zamówione do magazynów. Płaci się z góry, a towar jedzie w `world.transporty` według zegara, więc restart serwera
 * niczego nie gubi. Dostawy na budowy są osobno, w `Budowa.dostawy`.
 */

/** Ile tego towaru dopiero jedzie do tego magazynu */
export function jedzieDo(g: Game, id: number, goods: Goods): number {
  let sum = 0
  for (const d of g.world.transporty.values()) if (d.do === id && d.goods === goods) sum += d.n
  return sum
}

/** Towar krainy jedzie stamtąd, skąd pochodzi, więc bywa dużo dalej niż cegły */
export const dalekoDoHurtowni = (g: Game, {x, y}: Point, goods: Goods): number =>
  isRegional(goods) ? Math.max(HURTOWNIA_DALEKO, Math.round(farAt(g, x, y, goods))) : HURTOWNIA_DALEKO

/**
 * Co hurtownia przywiezie do tego magazynu: surowce zakładów, do których noszą z niego tragarze albo wozi taśma. Przez rampę się
 * nie liczy, bo z rampy towar może zabrać każdy pociąg, a wtedy hurtownia znowu karmiłaby budowy.
 */
export function hurtDla(g: Game, b: Building): Goods[] {
  const out = new Set<Goods>()
  for (const p of okolicaOf(g).stad.get(b.id) ?? []) {
    const z = p.cel.b
    if (!z || !g.world.industry.has(z.id) || !moze(g.world, z.owner ?? 0, b.owner)) continue
    for (const goods of czynny(z).needs ?? [])
      if (!NIE_Z_HURTOWNI.has(goods) && przepuszcza(p, goods) && miejsceNa(czynny(b), goods)) out.add(goods)
  }
  return [...out]
}

const wlasny = (g: Game, p: Player, id: number): Building => {
  const b = g.world.buildings.get(id)
  if (!b || !czyMagazyn(b)) return refuse('Tego magazynu już nie ma')
  return b.owner === p.id ? b : refuse('To nie twój magazyn')
}

export interface Zamowienie {
  do: number
  z: number | null
  goods: Goods
  n: number
  /** Kwota z ekranu: więcej serwer nie weźmie */
  price: number
}

export function zamowTowar(g: Game, p: Player, {do: id, z, goods, n, price}: Zamowienie): void {
  const cel = wlasny(g, p, id)
  if (!miejsceNa(czynny(cel), goods)) refuse('Ten magazyn takiego towaru nie przyjmuje')
  // Także z własnego magazynu: inaczej cysterna na zamówienie zastąpiłaby całą trasę
  if (NIE_Z_HURTOWNI.has(goods)) refuse('Ropy i paliwa nikt nie przywiezie na zamówienie. Wożą je tylko twoje kursy.')
  if (z === null && !hurtDla(g, cel).includes(goods))
    refuse('Hurtownia wozi tylko to, co zużyje zakład połączony z tym magazynem. Buduje się ze swoich towarów.')
  const miejsce = Math.floor(wolne(cel, goods) - jedzieDo(g, cel.id, goods))
  if (miejsce < 1) refuse('Na ten towar nie ma tu już miejsca')
  if (miejsce < n) refuse(msg('Zmieści się tu jeszcze tylko {n} {n|sztuka|sztuki|sztuk}', {n: miejsce}))
  let moich = 0
  for (const d of g.world.transporty.values()) if (d.player === p.id) moich++
  const poziom = levelForMore(deliveryLimit, p.level, moich)
  if (poziom) refuse(msg('W drodze masz już {n} {n|dostawę|dostawy|dostaw}. Na więcej naraz trzeba {poziom}. poziomu.', {n: moich, poziom}))
  const skad = z === null ? null : wlasny(g, p, z)
  if (skad === cel) refuse('Ten towar już tu jest')
  if (skad && Math.floor(skad.stock[goods] ?? 0) < n) refuse('Tyle tam nie leży')

  const far = skad ? distance(skad.x, skad.y, cel.x, cel.y) : dalekoDoHurtowni(g, cel, goods)
  const {koszt, czas} = skad ? zMagazynu(n, far) : zHurtowni(goods, n, far)
  if (koszt > price) refuse(msg('Ta dostawa kosztuje teraz {ile:zl}', {ile: koszt}))
  g.charge(p, koszt, 'dostawy')
  const znaki: Znaki = skad ? znakiDla(skad, goods, n) : {naZaklady: n}
  if (skad) zabierz(g, skad, goods, n)
  const kat = (hash(cel.x, cel.y, far) % 628) / 100
  g.world.addTransport({
    id: g.world.newId(),
    player: p.id,
    do: cel.id,
    goods,
    n,
    skad: skad ? {magazyn: skad.id} : {hurtownia: true},
    x: skad ? skad.x : Math.round(cel.x + Math.cos(kat) * far),
    y: skad ? skad.y : Math.round(cel.y + Math.sin(kat) * far),
    wyjazd: g.time,
    przyjazd: g.time + czas,
    koszt,
    ...(znaki.naBudowe && {naBudowe: znaki.naBudowe}),
    ...(znaki.naZaklady && {naZaklady: znaki.naZaklady}),
    ...przewiezione(znaki)
  })
}

/** Dostawa jest zapłacona, więc zawsze gdzieś trafia, choćby magazyn w tym czasie zapełnił pociąg albo ktoś go zburzył */
function rozladuj(g: Game, d: Transport): void {
  g.world.removeTransport(d)
  const p = g.world.players.get(d.player)
  if (!p) return
  const b = g.world.buildings.get(d.do)
  const towar = msg(GOODS[d.goods].name)
  const weszlo = b && b.owner === p.id && czyMagazyn(b) ? doloz(g, b, d.goods, d.n, d) : 0
  const reszta = d.n - weszlo
  if (reszta <= 0) {
    if (g.isOnline(p.id)) g.toast(p, msg('Dostawa dojechała: {towar}, {n} szt.', {towar, n: d.n}), 'dobrze')
    return
  }
  const gdzie = gdziePoszlo(towar, odloz(g, p, d.goods, reszta, b ?? d, b, podziel(d, weszlo)[1]))
  tellLater(
    g,
    p,
    b ? msg('Dostawa nie zmieściła się w magazynie. {gdzie}', {gdzie}) : msg('Dostawa nie zastała magazynu. {gdzie}', {gdzie})
  )
}

/** Co tyle milisekund nadwyżka z dawnych składów szuka miejsca w magazynach */
const NADWYZKI_MS = 20_000
const nadwyzki = new WeakMap<Game, number>()

/** Co sekundę */
export function stepTransporty(g: Game): void {
  for (const d of g.world.transporty.values()) if (d.przyjazd <= g.time) rozladuj(g, d)
  if (g.time - (nadwyzki.get(g) ?? -Infinity) < NADWYZKI_MS) return
  nadwyzki.set(g, g.time)
  const wlasciciele = new Set([...g.world.sklady].map(id => g.world.buildings.get(id)!.owner))
  for (const id of wlasciciele) {
    const p = id === null ? undefined : g.world.players.get(id)
    if (p && przeniesNadwyzke(g, p)) tellLater(g, p, 'To, co nie mieściło się w składzie podręcznym, leży teraz w twoim magazynie.')
  }
}
