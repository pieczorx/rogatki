import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Point} from '../../shared/geo.ts'
import {say} from '../../shared/i18n/tlumacz.ts'
import {srodekPlacu} from '../../shared/myto.ts'
import {MYTO_NA_START} from '../../shared/oplaty.ts'
import {planujMyto} from '../../shared/ukladanieMyta.ts'
import {placNa, typWezla, type Wezel, zasieg} from '../../shared/wezly.ts'
import {quoteLand} from '../../shared/ziemia.ts'
import {modelBramek, obrotModelu} from '../render/myta.ts'
import {ui} from '../state.ts'
import {world} from '../world.ts'
import {EMPTY, type Idea, landTrouble, type Planner, stoiPrzystanek} from './plan.ts'
import {obrys, znikaja} from './wezly.ts'

const RED = '#ff4b3e'
const WHITE = '#ffffff'

/** Bramki same znajdują środek i kierunek drogi, więc w ręku są tylko po to, żeby wskazać gdzie */
export const planMyto: Planner<'myto'> = (_, {hover, near, fail}): Idea => {
  const me = ui.me?.id ?? 0
  const {wezel: w, plan} = planujMyto(world, hover, me)
  if (!w) return fail({cursor: {x: hover.x, y: hover.y, size: 1, color: WHITE}}, say(plan.error ?? ''))
  const {x, y} = srodekPlacu(placNa(w), w)
  const nowe: Wezel = {...w, myto: {zl: MYTO_NA_START, od: 0}}
  const ghost = {key: `myto ${w.przekroj} ${w.kind}`, shape: () => modelBramek(nowe), x, y, turn: obrotModelu(w), bad: false, still: true}
  const pola = zasieg(w)
  const bad = (error: string, zle: readonly Point[] = []): Idea =>
    fail({ghost: {...ghost, bad: true}, area: obrys(pola, true), tiles: {at: zle, color: RED}}, error)
  if (plan.error) return bad(say(plan.error), plan.zle)
  if (!near({x: Math.floor(x), y: Math.floor(y)})) return bad(tr('Za daleko, trzeba podejść bliżej'))
  const stoi = stoiPrzystanek(plan.zmiany)
  if (stoi) return bad(say(stoi.error), [stoi.at])
  const land = quoteLand(world, me, plan.pola)
  const obca = landTrouble(land)
  if (obca) return bad(obca)
  const cost = plan.cost + land.cost
  const gone = znikaja(plan.zmiany, plan.pola)
  return {
    draft: {
      ghost,
      area: obrys(pola),
      tiles: {at: gone.at, color: RED},
      text: {x: hover.x, y: hover.y, text: tr('{co} · {cena:zl}', {co: tr(typWezla(w.type)!.name), cena: cost}), bad: false}
    },
    plan: {
      ...EMPTY,
      cost,
      land: {cost: land.cost, plots: land.buy.length},
      znika: gone.ile,
      say: {text: tr('Cenę ustawisz zaraz po budowie. Ty i znajomi jedziecie za darmo.'), good: true}
    },
    actions: [{t: 'myto', x: hover.x, y: hover.y}]
  }
}
