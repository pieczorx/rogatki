import type {Mesh} from 'three'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {Przejazd} from '../../../shared/sekrety/zjawa.ts'
import {audio} from '../../audio/audio.ts'
import {Shape} from '../../render/kit.ts'
import {lamps} from '../../render/lamps.ts'
import {levelAt} from '../../render/line.ts'
import {propShape} from '../../render/models/props.ts'
import {RAIL_LEVEL} from '../../render/tracks.ts'
import {vehicleWhole} from '../../render/vehicles/index.ts'
import {world} from '../../world.ts'
import {kran} from '../zabawki.ts'
import {ufo as buczenie} from './dzwieki.ts'
import * as M from './modele.ts'
import {type Dziw, ktos, Ludzik, type NowyDzial, plynnie, type Pokaz, type Scena} from './pomoc.ts'

const {sin, cos, PI, max, min, random, floor} = Math
const KONFETTI = ['#e2453c', '#ffc83d', '#45a772', '#3f9fc7', '#ef8f9f', '#8c4fc0'] as const
const PUNKTUALNIE = [
  'Co do sekundy! Niech mnie ktoś uszczypnie.',
  'Zegarek się popsuł albo jestem w raju.',
  'Nie mam na co narzekać. Dziwne uczucie.'
] as const

export const rzadkie: NowyDzial = s => ({
  pokazy: {
    zloty: e =>
      pociagZjawa(s, e, {
        czlony: [() => ozloc(vehicleWhole(vehicle('px48'))), () => M.zlotyWagon(0), () => M.zlotyWagon(1)],
        dlugie: [dlugosc('px48'), 1.5, 1.5],
        co: tr('To on? Jednak istnieje?'),
        dzwiek: 'gwizd-parowy',
        swiatlo: '#ffcf4a',
        sypie(x, h, z) {
          s.puffs.add(x + (random() - 0.5) * 0.4, h + 0.2 + random() * 0.6, z + (random() - 0.5) * 0.4, {
            kind: 'iskra',
            color: random() < 0.5 ? '#ffe27a' : '#fff6c8',
            size: 0.13,
            vy: 0.3,
            fall: 1,
            life: 1.1
          })
        }
      }),

    przyszlosc: e =>
      pociagZjawa(s, e, {
        czlony: [() => M.przyszlosc(true), () => M.przyszlosc(false), () => M.przyszlosc(false)],
        dlugie: [1.9, 1.7, 1.7],
        co: tr('Przepraszamy, pomyłka stulecia. Szukamy 2077.'),
        dzwiek: 'trabka-elektryk',
        swiatlo: '#5ee6ff',
        unosi: 0.1,
        sypie(x, h, z) {
          s.puffs.add(x, h + 0.08, z + (random() - 0.5) * 0.3, {
            kind: 'iskra',
            color: random() < 0.5 ? '#5ee6ff' : '#c48bff',
            size: 0.16,
            vy: 0.2,
            life: 0.5
          })
        }
      }),

    /** Talerz przylatuje, zabiera krowę, chwilę się zastanawia i oddaje ją w czapce konduktora */
    ufo({x, y}) {
      const h = world.ground(x, y)
      const [talerz, promien, krowa, czapka] = [
        s.postaw('ufo', M.talerz),
        s.postaw('promien', M.promien),
        s.postaw('krowa0', () => propShape('krowa', 0)),
        s.postaw('czapka-konduktora', M.czapkaKonduktora)
      ]
      krowa.add(czapka)
      czapka.position.set(0.27, 0.49, 0)
      czapka.visible = false
      const WYSOKO = 2.7
      audio.nagranie('ufo', buczenie, x, y, 0.4)
      let muczy = 0
      return {
        s: 21,
        step(dt, wiek) {
          const przylot = plynnie(wiek / 2.6)
          const odlot = plynnie((wiek - 17.5) / 2.4)
          const [kx, kz] = [x + (1 - przylot) * 9 - odlot * 12, y - (1 - przylot) * 6 - odlot * 8]
          const nad = h + WYSOKO + (1 - przylot) * 5 + odlot * 7 + sin(wiek * 2) * 0.06
          talerz.position.set(kx, nad, kz)
          talerz.rotation.set(sin(wiek * 1.7) * 0.07, wiek * 1.4, cos(wiek * 1.3) * 0.07)
          // W górę od 3.5 do 7, przerwa na rozmowę, w dół od 11 do 14.5
          const wgore = plynnie((wiek - 3.5) / 3.5) * (1 - plynnie((wiek - 11) / 3.5))
          const swieci = (wiek > 2.8 && wiek < 7.6) || (wiek > 10.4 && wiek < 15)
          promien.visible = swieci
          promien.position.set(x, h, y)
          promien.scale.set(1 + sin(wiek * 20) * 0.03, WYSOKO - 0.1, 1 + sin(wiek * 20) * 0.03)
          krowa.visible = wgore < 0.97
          krowa.position.set(x, h + wgore * (WYSOKO - 0.3), y)
          krowa.rotation.set(wgore * sin(wiek * 2) * 0.5, wiek * wgore * 1.2 + 0.6, wgore * 0.35)
          krowa.scale.setScalar(max(0.01, min(1, wiek * 1.5, (21 - wiek) * 2) * (1 - wgore * 0.45)))
          if (wgore > 0.97) czapka.visible = true
          const kolor = swieci ? '#9dffb0' : '#8fd0ff'
          lamps.flash({x: kx, z: kz, y: nad - 0.4, r: swieci ? 3 : 1.8, color: kolor, power: swieci ? 2.4 : 1.2, own: true})
          if (swieci && random() < dt * 30) {
            const a = random() * PI * 2
            s.puffs.add(x + cos(a) * 0.5, h + 0.1, y + sin(a) * 0.5, {kind: 'iskra', color: '#c8ffd2', size: 0.1, vy: 1.8, life: 1})
          }
          if (wiek > muczy && ((wiek > 3.4 && wiek < 7) || wiek > 14.6)) {
            muczy = wiek + 2.6
            audio.at('krowa', x, y, {rate: wgore > 0.3 ? 1.35 : 1})
          }
          if (wiek > 7.8 && wiek < 10.6) s.mow('ufo', tr('Bilet do kontroli?'), kx, nad + 0.7, kz)
          else if (wiek > 14.8 && wiek < 19) s.mow('ufo', tr('Muu. Proszę przygotować bilety.'), x, h + 1.05, y)
          return true
        },
        end() {
          for (const m of [talerz, promien, krowa]) s.zdejmij(m)
        }
      }
    },

    punktualny({id, x, y}) {
      const h = world.ground(x, y)
      s.puffs.burst(x, h + 1, y, 36, 2.2, KONFETTI, {size: 0.08, grow: 1, vy: 4, fall: 5, life: 1.8})
      audio.at('oklaski', x, y, {volume: 0.7})
      const ludzie = s.view.people.crowd.blisko(x, y, 5).slice(0, 8)
      ludzie.forEach((o, i) => o.actor.gesture(i % 2 ? 'placze' : 'kibicuje'))
      const sam = ludzie.length ? null : new Ludzik(ktos((id ?? 1) * 3), x + 0.9, y + 0.9, 4)
      const zdanie = tr(PUNKTUALNIE[(id ?? 0) % PUNKTUALNIE.length]!)
      return {
        s: 6,
        step(dt, wiek) {
          if (sam) {
            sam.doing.scale = max(0.02, min(1, wiek * 4, (6 - wiek) * 4))
            sam.patrz(x, y)
            sam.gest(wiek, 4.3, 'placze')
            sam.rysuj(dt, s)
          }
          const d = sam?.doing ?? ludzie[0]!.doing
          s.mow(`punktualny${id}`, zdanie, d.x, d.y + (sam ?? ludzie[0]!).actor.top + 0.3, d.z)
        }
      }
    }
  }
})

const dlugosc = (id: string): number => vehicle(id).look.length * vehicle(id).look.sections

interface Widmo {
  czlony: (() => Shape)[]
  dlugie: readonly number[]
  /** Co krzyczy ktoś z okna, gdy mija gracza */
  co: string
  dzwiek: 'gwizd-parowy' | 'trabka-elektryk'
  swiatlo: string
  /** O tyle unosi się nad szynami */
  unosi?: number
  sypie: (x: number, h: number, z: number) => void
}

/** Pociąg, którego nie ma w rozkładzie: jedzie po torach, ale nikogo nie zatrzyma i nikt go nie zatrzyma */
function pociagZjawa(s: Scena, e: Dziw, o: Widmo): Pokaz {
  const droga = new Przejazd({x: e.x, y: e.y, dirs: e.zjawa!.dirs})
  const {od, v} = e.zjawa!
  const siatki: Mesh[] = o.czlony.map((zrob, i) => s.postaw(`${e.co}${i}`, zrob))
  const srodki = o.dlugie.map((d, i) => o.dlugie.slice(0, i).reduce((a, b) => a + b, 0) + d / 2 + i * 0.06)
  const sypie = kran(34, () => {
    const m = siatki[floor(random() * siatki.length)]!
    if (m.visible) o.sypie(m.position.x, m.position.y, m.position.z)
  })
  let zatrabil = false
  let blisko = Infinity
  return {
    s: Infinity,
    step(dt, wiek, f) {
      const d = ((f.time - od) / 1000) * v
      const ogon = srodki.at(-1)! + 1
      if (d > droga.long + ogon) return false
      siatki.forEach((m, i) => {
        const tu = d - srodki[i]!
        m.visible = tu > 0.3 && tu < droga.long - 0.1
        if (!m.visible) return
        const p = droga.w(tu)[0]!
        m.position.set(p.x, levelAt(p.x, p.y, p.angle) + RAIL_LEVEL + (o.unosi ?? 0) + (o.unosi ? sin(wiek * 3 + i) * 0.015 : 0), p.y)
        m.rotation.y = -p.angle
        // Wyjeżdża z powietrza i w powietrzu znika
        m.scale.setScalar(max(0.01, min(1, (tu - 0.3) * 0.7, (droga.long - 0.1 - tu) * 0.7)))
      })
      const [lok] = siatki
      if (lok!.visible) {
        const {x, y, z} = lok!.position
        lamps.flash({
          x: x + cos(-lok!.rotation.y) * 1.3,
          z: z - sin(lok!.rotation.y) * 1.3,
          y: y + 0.5,
          r: 2.6,
          color: o.swiatlo,
          power: 2,
          own: true
        })
        blisko = s.daleko(x, z)
        if (!zatrabil && blisko < 12) {
          zatrabil = true
          audio.at(o.dzwiek, x, z, {rate: o.unosi ? 1.7 : 1.1})
        }
        if (zatrabil) s.mow(`${e.co}${e.id}`, o.co, x, y + 1.35, z)
      }
      sypie(dt)
      return true
    },
    end() {
      for (const m of siatki) s.zdejmij(m)
    }
  }
}

/** Ta sama bryła, ale w złocie: zostaje światło i cień, a znika każdy inny kolor */
function ozloc(src: Shape): Shape {
  const {color, fx} = src
  for (let i = 0; i < color.length; i += 3) {
    // Kolory są liniowe, więc ciemne części bez pierwiastka zlałyby się w jedną plamę
    const jasno = Math.sqrt(color[i]! * 0.3 + color[i + 1]! * 0.55 + color[i + 2]! * 0.15)
    color[i] = min(1, 0.5 + jasno * 0.55)
    color[i + 1] = 0.22 + jasno * 0.5
    color[i + 2] = 0.01 + jasno * 0.14
  }
  // Połysk siedzi w drugiej liczbie, tak jak zapisuje go `look({gloss})`
  for (let i = 1; i < fx.length; i += 4) fx[i] = 235
  return src
}
