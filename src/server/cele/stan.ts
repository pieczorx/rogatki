import type {CeleGracza, StanCelow} from '../../shared/cele/typy.ts'
import {GOALS} from '../../shared/goals.ts'
import type {Msg} from '../../shared/i18n/tlumacz.ts'
import {nagroda, type RodzajNagrody} from '../../shared/cele/nagrody.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {chunkAt} from '../../shared/geo.ts'
import type {Game} from '../game.ts'
import type {Player} from '../types.ts'

/** Co gra pamięta o celach jednego gracza i jak płaci za nie nagrody */

const nowyStan = (): StanCelow => ({
  teraz: [],
  ile: 0,
  wymiana: 0,
  kamienie: {},
  ukryte: [],
  gminaPo: 0,
  wyzwaniePo: 0,
  zrobione: [],
  odlozone: [],
  gminy: [],
  stopnie: {},
  kolej: 0,
  widziane: {krainy: [], cuda: [], towary: [], modele: []},
  slady: {}
})

/** Powstaje dopiero wtedy, gdy jest co zapamiętać */
export const stanOf = (p: Player): StanCelow => (p.cele ??= nowyStan())

/** Główna lista skończona: od teraz trzy cele naraz */
export const poLiscie = (p: Player): boolean => p.goal === GOALS.length

/** Główna lista i wszystko po niej */
export const zrobioneCele = (p: Player): number => p.goal + (p.cele?.ile ?? 0)

/** Bez tego, co jest tylko dla serwera, a w szczególności bez śladów ukrytych celów */
export function celeGracza(p: Player): CeleGracza {
  const {teraz, ile, wymiana, kamienie, ukryte, gminaPo, wyzwaniePo, pora, gmina, wyzwanie} = p.cele ?? nowyStan()
  return {
    teraz,
    ile,
    wymiana,
    kamienie,
    ukryte,
    gminaPo,
    wyzwaniePo,
    ...(pora && {pora}),
    ...(gmina && {gmina}),
    ...(wyzwanie && {wyzwanie})
  }
}

export function pokazCele(g: Game, p: Player): void {
  g.tell(p, {cele: celeGracza(p)})
  g.world.touch('gracz', p)
}

/** Płaci i mówi za co. `glosno` to także napis nad głową, który widzą inni, a bez `zKasa` są same punkty. */
export function zaplac(g: Game, p: Player, rodzaj: RodzajNagrody, za: string, co: Msg, glosno?: string, zKasa = true): void {
  const {xp, money} = nagroda(rodzaj, p.level)
  g.toast(p, msg(za, {co: typeof co === 'string' ? msg(co) : co, xp, kasa: money}), 'dobrze')
  if (zKasa) g.earn(p, money, 'misje')
  g.experience(p, xp, 'cele')
  if (glosno) g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'brawo', player: p.id, text: msg(glosno)})
}

const razem = <T>(a: readonly T[] = [], b: readonly T[] = []): T[] => [...new Set([...a, ...b])]

/**
 * Cele postaci połączonej z dwóch. To, co zrobione i widziane, dodaje się, a trzy cele zostają po tej, która ma je dalej.
 * Kamieni milowych się nie przenosi: liczniki się zsumują, więc przy wejściu liczą się od nowa, bez płacenia drugi raz.
 */
export function polaczCele(a?: StanCelow, b?: StanCelow): StanCelow | undefined {
  if (!a || !b) return (a ?? b) ? {...(a ?? b)!, kamienie: {}} : undefined
  const [dalej, drugi] = a.ile >= b.ile ? [a, b] : [b, a]
  return {
    ...dalej,
    kamienie: {},
    zrobione: razem(a.zrobione, b.zrobione),
    ukryte: razem(a.ukryte, b.ukryte),
    gminy: razem(a.gminy, b.gminy),
    widziane: {
      krainy: razem(a.widziane.krainy, b.widziane.krainy),
      cuda: razem(a.widziane.cuda, b.widziane.cuda),
      towary: razem(a.widziane.towary, b.widziane.towary),
      modele: razem(a.widziane.modele, b.widziane.modele)
    },
    // Mapę obu postaci trzeba obejrzeć od początku
    slady: {...drugi.slady, ...dalej.slady, mapa: 0}
  }
}
