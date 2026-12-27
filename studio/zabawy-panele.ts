// Panele i nakładki zabaw bez serwera: ?panel=zlecenia|album|garaz|kalendarz|prezent  &strona=ryby  ?wedka=czeka|bierze|hol|wynik|pusto
//   ?kolo=1  ?megafon=1  ?zdjecie=1  ?plama=pomidor  ?wyscig=1  &pora=0-4 (faza roku)
import {createApp, h} from 'vue'
import {DAY_MS} from '../src/shared/climate.ts'
import {EVENTS, planFor} from '../src/shared/events.ts'
import {startPull} from '../src/shared/fish.ts'
import {FLAVORS, fill, FORAGE, GROUPS, type Order} from '../src/shared/orders.ts'
import type {Me} from '../src/shared/protocol.ts'
import {party} from '../src/client/party.ts'
import {actions, type Panel, ui} from '../src/client/state.ts'
import {PANELE_ZABAW} from '../src/client/ui/panele/zabawy.ts'
import {uklad} from '../src/client/ui/uklad.ts'
import Zabawa from '../src/client/ui/Zabawa.vue'
import Zadania from '../src/client/ui/Zadania.vue'
import {world} from '../src/client/world.ts'
import '@fontsource-variable/sofia-sans'
import '@fontsource-variable/sofia-sans-extra-condensed'
import '../src/client/style.css'

const q = new URLSearchParams(location.search)
const doba = 8 * 7000 + Number(q.get('pora') ?? 2.3) * 2
ui.clockShift = doba * DAY_MS - Date.now()
const teraz = doba * DAY_MS
world.reset(1)
world.putStation({
  id: 5,
  name: 'Zakręcie Dolne',
  layer: 'rail',
  x: 0,
  y: 0,
  axis: 2,
  side: 0,
  level: 1,
  owner: 1,
  town: null,
  waiting: [],
  cargo: {}
})
world.putStation({
  id: 6,
  name: 'Bylejaków',
  layer: 'rail',
  x: 24,
  y: 9,
  axis: 2,
  side: 0,
  level: 1,
  owner: 1,
  town: null,
  waiting: [],
  cargo: {}
})
world.putPlayers([{id: 2, name: 'Pani Halina', look: {} as never, level: 3, x: 1, y: 1, riding: null}])

const zlec = (kind: Order['kind'], f: {title: string; task: string; joke: string}, need: number, reszta: Partial<Order> = {}): Order => ({
  id: kind,
  kind,
  title: fill(f.title, need, 'Kozia Wólka'),
  task: fill(f.task, need, 'Kozia Wólka'),
  joke: f.joke,
  need,
  done: 0,
  reward: 40 * need + 120,
  time: 12 * 60_000,
  until: 0,
  ...reszta
})
const oferta = [
  zlec('goscie', GROUPS[0]!, 24),
  zlec('ryby', FLAVORS.ryby, 3),
  zlec('tesciowa', FLAVORS.tesciowa, 1),
  zlec('zbior', FORAGE.zguby, 2, {id: 'zguby', group: 'zguby'})
]
ui.me = {
  id: 1,
  money: 1240,
  xp: 300,
  level: 4,
  x: 0.5,
  y: 0.5,
  riding: null,
  goal: 8,
  stats: {ryby: 14, grzyby: 25, znaleziska: 66, zdjecia: 13, trafienia: 9, gesty: 40, uratowani: 20},
  gear: 'hulajnoga',
  gears: ['hulajnoga'],
  pocket: {borowik: 3, walizka: 1, szczeka: 1, bursztyn: 2, kanapka: 1, krokus: 5},
  taken: {epoch: 0, keys: []},
  album: ['drezyna', 'parowoz', 'elektryk', 'krowa', 'bocian', 'kamienica', 'wschod', 'mgla', 'most', 'rogatka', 'festyn'],
  pages: [],
  fish: {plotka: 24, okon: 31, karp: 77, but: 43, zlota: 12, szczupak: 96},
  orders: [
    zlec('zbior', FORAGE.grzyby, 4, {id: 'g', group: 'grzyby', done: 2, until: teraz + 400_000}),
    zlec('goscie', GROUPS[2]!, 30, {id: 'm', done: 19, until: teraz + 55_000})
  ],
  title: 'grzyby',
  titles: ['grzyby', 'szlabany']
} satisfies Me
ui.phase = 'gra'
const plan = planFor(Math.floor(doba))
party.event = {...plan, from: teraz - 60_000, until: teraz + 200_000, x: 3, y: 4, town: null, place: 'Zakręcie Dolne'}
actions.act = async a => ({ok: true, ...(a.t === 'zlecenia' ? {orders: oferta} : {})})

const rod = q.get('wedka')
if (rod) {
  const now = {...startPull(), tension: Number(q.get('napiecie') ?? 0.55), far: 0.6}
  party.rod = {
    state: rod === 'pusto' ? 'wynik' : (rod as 'czeka'),
    x: 0,
    y: 0,
    ice: false,
    since: performance.now(),
    pull: rod === 'hol' ? {seed: 1, fight: 0.5, now} : null,
    catch:
      rod === 'wynik'
        ? {fish: (q.get('ryba') ?? 'szczupak') as 'szczupak', size: 96, price: 81, best: true, record: q.has('rekord')}
        : null,
    lost: rod === 'pusto' ? 'zerwana' : null
  }
}
if (q.get('wyscig')) {
  const p = {id: 5, name: 'Bylejaków', x: 0, y: 0}
  party.race = {
    id: 1,
    from: p,
    to: p,
    start: teraz - 21_000,
    until: teraz + 1e6,
    runners: [
      {id: 1, name: 'Zwrotniczy', time: null},
      {id: 2, name: 'Pani Halina', time: 19_420}
    ],
    record: {name: 'Kasownik', time: 17_300}
  }
}

const kind = q.get('panel') as keyof typeof PANELE_ZABAW | null
const {kind: _, ...dane} = (kind === 'zlecenia' ? {kind, station: 5} : kind === 'prezent' ? {kind, player: 2} : {kind}) as Panel &
  Record<string, unknown>
createApp({
  render: () =>
    h(
      'div',
      {
        class: ['interfejs', {ciasno: uklad.ciasno, lezy: uklad.lezy}],
        style: 'position:absolute;inset:0;overflow:hidden;background:linear-gradient(#9fc766,#7f9f47)'
      },
      [
        h('div', {class: 'ja', style: 'position:absolute;top:12px;left:12px;width:316px'}, [h(Zadania)]),
        h(Zabawa),
        kind ? h(PANELE_ZABAW[kind], dane as never) : null
      ]
    )
}).mount('#app')

const KROPKA =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3"><path fill="#8fd0ea" d="M0 0h4v2H0z"/><path fill="#7aa84a" d="M0 2h4v1H0z"/></svg>'
  )
setTimeout(() => {
  if (q.get('kolo')) party.wheel = true
  if (q.get('megafon')) party.megafon = {id: 1, text: EVENTS.zlot.soon.replace('{miejsce}', 'Zakręcie Dolne')}
  if (q.get('zdjecie')) party.photo = {id: 1, stamp: 'bocian', picture: KROPKA, page: false}
  if (q.get('plama')) party.splat = {id: 1, what: q.get('plama') as 'pomidor'}
  const zakladka = q.get('strona')
  if (zakladka) for (const b of document.querySelectorAll<HTMLElement>('[role=tab]')) if (b.textContent?.includes(zakladka)) b.click()
  Object.assign(window, {gotowe: true})
}, 400)
