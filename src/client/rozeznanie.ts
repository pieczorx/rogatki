import {tr} from '../shared/i18n/tlumacz.ts'
import {tileKey} from '../shared/geo.ts'
import {MARUDERZY} from '../shared/kolejka.ts'
import {type Rozeznanie, windTo} from '../shared/miasta.ts'
import type {Layer} from '../shared/rail.ts'
import {villageName} from '../shared/names.ts'
import {actions} from './state.ts'
import {world} from './world.ts'

/** Zna to tylko serwer, bo on wie, kto gdzie mieszka i które tory się łączą. Odpowiedź żyje tyle, żeby kursor nie pytał dwa razy. */
const FRESH_MS = 8000
const known = new Map<string, {at: number; r: Rozeznanie}>()
const listeners = new Set<() => void>()
/** Pytanie w drodze i to, które czeka za nim: kursor mija po drodze kilkanaście pól, a liczy się ostatnie */
let asking = false
let next: {key: string; layer: Layer; x: number; y: number; type: string} | null = null

export const onSurvey = (run: () => void): void => void listeners.add(run)

async function ask(): Promise<void> {
  if (asking || !next) return
  asking = true
  const {key, ...where} = next
  next = null
  const result = await actions.act({t: 'rozeznanie', ...where})
  asking = false
  if (result.ok && result.rozeznanie) {
    if (known.size > 200) known.clear()
    known.set(key, {at: performance.now(), r: result.rozeznanie})
    for (const run of listeners) run()
  }
  void ask()
}

/** Kogo obsłuży przystanek tego rodzaju na tym polu; null, dopóki serwer nie odpowie */
export function surveyAt(layer: Layer, x: number, y: number, type = ''): Rozeznanie | null {
  const key = `${layer}${type}${tileKey(x, y)}`
  const old = known.get(key)
  if (!old || performance.now() - old.at > FRESH_MS) {
    next = {key, layer, x, y, type}
    void ask()
  }
  return old?.r ?? null
}

/** Nazwa na nową osadę, której nie ma jeszcze na żadnej tablicy */
export function newName(): string {
  const taken = new Set([...world.towns.values()].map(t => t.name))
  let name = villageName(Math.random)
  for (let i = 0; i < 20 && taken.has(name); i++) name = villageName(Math.random)
  return name
}

export interface Sad {
  text: string
  good: boolean
}

/** Jedno zdanie: ilu ludzi, dokąd by jechali i czy w ogóle jest po co */
export function verdict(r: Rozeznanie, x: number, y: number): Sad {
  const {to} = r
  const where = to && {cel: to.name, far: to.far, dokad: windTo(to.x - x, to.y - y), cena: to.fare}
  if (r.verdict === 'towar') return {good: true, text: tr('Sam towar: ludzie tu nie wsiadają ani nie wysiadają.')}
  if (r.verdict === 'pusto')
    return {
      good: false,
      text: where
        ? tr('Tu nikt nie mieszka. Najbliżej jest {cel}, {far} {far|pole|pola|pól} {dokad}.', where)
        : tr('Tu nikt nie mieszka, więc nikt nie wsiądzie.')
    }
  if (r.verdict === 'blisko') return {good: false, text: tr('Za blisko poprzedniego: każdy dojdzie pieszo.')}
  const n = r.people + r.workers
  const who = n
    ? tr('Obsłuży {n} {n|osobę|osoby|osób}{skad}.', {n, skad: r.from ? ` (${r.from})` : ''})
    : tr('Przyjadą tu goście, choć nikt nie mieszka.')
  const choice = r.wybor ? ` ${tr('{n} {n|z nich ma|z nich mają|z nich ma} obok też inny środek transportu.', {n: r.wybor})}` : ''
  if (!where) return {good: false, text: `${who} ${tr('Tylko nie ma ich dokąd zawieźć.')}`}
  const go =
    r.verdict === 'dobrze'
      ? tr('Wybiorą się do: {cel}, {far} {far|pole|pola|pól} {dokad}, po {cena:zl}.', where)
      : tr('Najbliżej czeka {cel}, {far} {far|pole|pola|pól} {dokad}, bilet {cena:zl}.', where)
  return {good: true, text: `${who}${choice} ${go}`}
}

/** Co nie pozwala kolejce urosnąć: za mało ludzi w okolicy albo za mały peron. `miejsce` to oba perony razem. */
export function granica(r: Rozeznanie, miejsce: number, czeka: number): string | null {
  if (r.verdict === 'towar' || r.verdict === 'pusto') return null
  const n = r.kolejka
  if (n > miejsce) return tr('Chętnych jest {n}, a zmieści się {z}. Większy przystanek wpuści resztę.', {n, z: miejsce})
  if (czeka > n + MARUDERZY)
    return tr('Tylu ludzi już tu nie mieszka: zostanie najwyżej {n} {n|osoba|osoby|osób}, a reszta powoli idzie do domu.', {n})
  return tr('Naraz czeka tu najwyżej {n} {n|osoba|osoby|osób}, bo tylu jest chętnych w okolicy. Więcej da nowy dom, a nie większy peron.', {
    n
  })
}

/** Co poprawić na stacji, która już stoi; null, gdy wszystko gra */
export function advice(r: Rozeznanie, x: number, y: number): string | null {
  const {to} = r
  if (r.verdict === 'pusto') return tr('Postaw obok domy albo przenieś przystanek bliżej ludzi.')
  if (r.verdict === 'blisko') return tr('Następny przystanek postaw co najmniej kilkanaście pól dalej.')
  if (r.verdict === 'sam')
    return to
      ? to.stop
        ? tr('Dociągnij tor do przystanku {cel}: {far} {far|pole|pola|pól} {dokad}.', {
            cel: to.name,
            far: to.far,
            dokad: windTo(to.x - x, to.y - y)
          })
        : tr('Postaw drugi przystanek tam, gdzie {cel}: {far} {far|pole|pola|pól} {dokad}.', {
            cel: to.name,
            far: to.far,
            dokad: windTo(to.x - x, to.y - y)
          })
      : null
  return to && to.far < 30 ? tr('Na dłuższej trasie ten sam człowiek zapłaci kilka razy więcej.') : null
}
