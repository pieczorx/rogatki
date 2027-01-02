import {Euler, InstancedMesh, Matrix4, type Mesh, Quaternion, Vector3} from 'three'
import {weatherIn} from '../../../shared/biomy.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {weatherNow} from '../../../shared/events.ts'
import {roadType} from '../../../shared/drogi.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {odSciany} from '../../../shared/sekrety/miejsca.ts'
import {audio} from '../../audio/audio.ts'
import type {Frame} from '../../render/diorama.ts'
import {env} from '../../render/env.ts'
import {WORLD} from '../../render/kit.ts'
import {lamps} from '../../render/lamps.ts'
import type {Gosc} from '../../render/ladowarki.ts'
import {poseOf} from '../../render/town.ts'
import type {Traffic} from '../../render/traffic.ts'
import {type ParkedAuto, world} from '../../world.ts'
import {kran} from '../zabawki.ts'
import * as M from './modele.ts'
import {oknaW, wSwiecie} from './okna.ts'
import {ktos, los, Ludzik, mojaCzapka, type NowyDzial} from './pomoc.ts'

const {sin, cos, max, min, hypot, abs, random, floor, ceil} = Math
const PIANA = ['#ffffff', '#eef4f8', '#e2f0fb'] as const
const SNIEG = ['#ffffff', '#e4effa'] as const

type Auto = Traffic['cars'][number]

const RONDO = ['Który to był zjazd?', 'To chyba ten… Nie.', 'O, znowu ten pomnik.', 'Jeszcze jedno kółko.'] as const
const SKARGI = ['Która jest godzina?!', 'Szósta! W środku nocy!', 'Panie, ciszej z tym szkłem!', 'I tak miałem wstawać.'] as const
/** Tyle okien naraz wystarczy na całą ulicę bloków */
const OKIEN = 400
const [macierz, punkt, obrot, rozmiar, os] = [new Matrix4(), new Vector3(), new Quaternion(), new Vector3(), new Euler()]
const KOLUMNA = ['Jedź pan!', 'Ja tu mam prom o ósmej!', 'Przynajmniej widoki ładne.'] as const

export const drogi: NowyDzial = s => {
  const zagubieni = new Map<Auto, {kolka: number; mowi: string; do: number}>()
  const naBacznosc = new Map<Auto, {kto: Ludzik; wiek: number}>()
  const wanny = new Map<number, {kaczka: Mesh; gora: Mesh; piana: (dt: number) => void}>()
  const orszak: (Gosc & {za: number})[] = []
  /** Ślad meleksa: po nim jedzie kolumna */
  const slad: {x: number; y: number; h: number}[] = []
  let wlecze: number | null = null
  let szybko = 0
  let trabi = 0
  let marudzi = {od: 0, ktory: 0}
  let swiatla = 0
  s.view.traffic.orszak = orszak

  // --- Kierowca, który nie umie zjechać z ronda ---
  function rondo(f: Frame): void {
    for (const c of s.view.traffic.cars) {
      let z = zagubieni.get(c)
      if (!c.krazy && !z) continue
      if (!z) zagubieni.set(c, (z = {kolka: 0, mowi: '', do: 0}))
      if (c.krazy && c.kolka > z.kolka) {
        z.kolka = c.kolka
        z.mowi = tr(RONDO[(c.kolka - 1) % RONDO.length]!)
        z.do = f.now + 3200
      }
      if (!c.krazy) {
        if (z.kolka) {
          z.mowi = tr('Jest! Mój zjazd!')
          z.do = f.now + 3200
          z.kolka = 0
          audio.at('klakson', c.px, c.pz, {rate: 1.2})
          if (s.daleko(c.px, c.pz) < 13) s.odkryj('rondo')
        } else if (f.now > z.do) zagubieni.delete(c)
      }
      if (f.now < z.do) s.mow(`rondo${c.variant}`, z.mowi, c.px, world.ground(c.px, c.pz, c.z) + 0.55, c.pz)
    }
    if (zagubieni.size > 12) for (const c of zagubieni.keys()) if (!s.view.traffic.cars.includes(c)) zagubieni.delete(c)
  }

  // --- Przed strażą na naBacznosc ---
  function salut(f: Frame): void {
    for (const c of s.view.traffic.cars) {
      const b = naBacznosc.get(c)
      if (c.salut && c.v < 0.05 && !b && naBacznosc.size < 14 && s.daleko(c.px, c.pz) < 24) {
        // Wysiada na chodnik, po prawej stronie auta
        const [x, z] = [c.px - sin(c.angle) * 0.3, c.pz + cos(c.angle) * 0.3]
        const kto = new Ludzik(ktos(c.variant * 7 + naBacznosc.size), x, z, c.variant + 2, -c.angle)
        kto.actor.gesture('salutuje')
        naBacznosc.set(c, {kto, wiek: 0})
      }
    }
    for (const [c, b] of naBacznosc) {
      b.wiek += f.dt
      const koniec = !c.salut && b.wiek > 1.2
      b.kto.doing.scale = max(0.02, (b.kto.doing.scale ?? 1) + (koniec ? -f.dt * 4 : 0))
      if (koniec && b.kto.doing.scale < 0.1) {
        naBacznosc.delete(c)
        continue
      }
      for (const a of world.autos.values())
        if (a.info.siren && a.info.type === 'strazak' && hypot(a.x - c.px, a.y - c.pz) < 9) b.kto.patrz(a.x, a.y)
      b.kto.gest(b.wiek, 2.2, 'salutuje')
      b.kto.rysuj(f.dt, s)
    }
  }

  // --- Wanna w deszczu ---
  function kapiel(f: Frame): void {
    for (const a of world.autos.values()) {
      if (a.info.type !== 'wanna') continue
      const pada = weatherIn(world.biome(floor(a.x), floor(a.y)), weatherNow(f.time)).rain > 0.25
      let w = wanny.get(a.info.id)
      if (!pada || s.daleko(a.x, a.y) > 30) {
        if (w) s.zdejmij(w.kaczka, w.gora)
        wanny.delete(a.info.id)
        continue
      }
      if (!w) {
        const kaczka = s.postaw('kaczuszka', M.kaczuszka)
        const gora = s.postaw('gora-piany', M.goraPiany)
        gora.scale.setScalar(0.1)
        w = {
          kaczka,
          gora,
          piana: kran(9, () =>
            s.puffs.add(a.x + (random() - 0.5) * 0.45, world.ground(a.x, a.y, a.z) + 0.24, a.y + (random() - 0.5) * 0.28, {
              color: PIANA[floor(random() * 3)]!,
              size: 0.07 + random() * 0.05,
              grow: 1.5,
              vy: 0.18,
              vx: (random() - 0.5) * 0.3,
              vz: (random() - 0.5) * 0.3,
              life: 1.3
            })
          )
        }
        wanny.set(a.info.id, w)
      }
      w.piana(f.dt)
      const [c, n] = [cos(a.angle), sin(a.angle)]
      const fala = sin(f.now / 420) * 0.02
      const h = world.ground(a.x, a.y, a.z)
      w.gora.position.set(a.x, h + 0.17, a.y)
      w.gora.rotation.y = -a.angle
      // Piany przybywa, dopóki pada
      w.gora.scale.setScalar(min(1, w.gora.scale.x + f.dt * 0.25))
      w.kaczka.position.set(a.x - c * 0.1, h + 0.17 + w.gora.scale.x * 0.1 + fala, a.y - n * 0.1)
      w.kaczka.rotation.set(sin(f.now / 610) * 0.12, -a.angle + sin(f.now / 900) * 0.5, fala * 4)
    }
    for (const [id, w] of wanny)
      if (!world.autos.has(id)) {
        s.zdejmij(w.kaczka, w.gora)
        wanny.delete(id)
      }
  }

  // --- Kolumna za meleksem ---
  const ODSTEP = 0.95
  const ILE = 6
  function meleks(f: Frame): void {
    let a: ParkedAuto | undefined
    for (const o of world.autos.values()) {
      if (o.info.type !== 'meleks' || s.daleko(o.x, o.y) > 30 || (a && o.info.id !== wlecze)) continue
      a = o
    }
    const naSzybkiej = !!a && ((a.z ?? 0) > 0.3 || roadType(world.surface(floor(a.x), floor(a.y))).limit >= 9) && abs(a.v) > 0.8
    szybko = max(0, min(6, szybko + (naSzybkiej ? f.dt : -f.dt * 2)))
    if (a && a.info.id !== wlecze) {
      wlecze = a.info.id
      slad.length = 0
    }
    if (a) {
      const last = slad[0]
      if (!last || hypot(last.x - a.x, last.y - a.y) > 0.08) {
        slad.unshift({x: a.x, y: a.y, h: world.ground(a.x, a.y, a.z)})
        if (slad.length > 110) slad.pop()
      }
    }
    if (!szybko && !orszak.length) return
    for (let i = orszak.length; i < ILE && szybko > 2; i++)
      orszak.push({
        variant: [3, 9, 14, 1, 11, 25][i]!,
        px: 0,
        py: 0,
        pz: 0,
        angle: 0,
        pitch: 0,
        show: 0,
        v: 0,
        braking: false,
        miga: 0,
        za: 0.8 + i * ODSTEP
      })
    for (let i = orszak.length - 1; i >= 0; i--) {
      const g = orszak[i]!
      const at = poSladzie(slad, g.za)
      const jest = at !== null && szybko > 1.2 && a !== undefined
      g.show = max(0, min(1, g.show + (jest ? f.dt : -f.dt) * 1.6))
      if (at) {
        g.px = at.x
        g.pz = at.y
        g.py = at.h + 0.02
        g.angle = at.angle
      }
      g.v = abs(a?.v ?? 0)
      g.braking = sin(f.now / 700 + i * 2) > 0.3
      if (g.show === 0 && !jest) orszak.splice(i, 1)
    }
    if (!orszak.length || szybko < 3) return
    const i = floor(random() * orszak.length)
    if (f.now > trabi) {
      trabi = f.now + 500 + random() * 1100
      audio.at('klakson', orszak[i]!.px, orszak[i]!.pz, {rate: [0.8, 1, 1.25][i % 3]!, volume: 0.6})
    }
    if (f.now > marudzi.od + 3600) marudzi = {od: f.now, ktory: marudzi.ktory + 1}
    const g = orszak[(marudzi.ktory * 2) % orszak.length]!
    if (f.now < marudzi.od + 2400 && g.show > 0.9) s.mow('kolumna', tr(KOLUMNA[marudzi.ktory % KOLUMNA.length]!), g.px, g.py + 0.6, g.pz)
  }

  // --- Pachołek na głowie ---
  function pacholek(): void {
    if (mojaCzapka() !== 'hat:pacholek') return
    for (const c of s.view.traffic.cars) if (abs(c.omija) > 0.12 && hypot(c.px - s.self.x, c.pz - s.self.y) < 1.5) s.odkryj('pacholek')
  }

  return {
    update(f) {
      rondo(f)
      salut(f)
      kapiel(f)
      meleks(f)
      pacholek()
      // Kto zapalił światło o szóstej, ten już nie zaśnie
      if (f.now < swiatla) env.late.value = 0
    },

    pokazy: {
      cukiernia({id, x, y}) {
        const paczek = s.postaw('paczek', M.paczek)
        audio.at('hamulec', x, y)
        return {
          s: 5,
          step(_, wiek) {
            const a = world.autos.get(id!)
            paczek.visible = !!a
            if (!a) return
            const h = world.ground(a.x, a.y, a.z)
            paczek.position.set(a.x, h + 0.62 + sin(wiek * 3) * 0.03, a.y)
            paczek.rotation.y = wiek * 1.5
            paczek.scale.setScalar(max(0.01, min(1, wiek * 4, (5 - wiek) * 4)) * 1.5)
            s.mow(`cukiernia${id}`, wiek < 3.4 ? tr('Chwila przerwy. Cukiernia.') : tr('Gdzie on był…?'), a.x, h + 0.95, a.y)
          },
          end: () => s.zdejmij(paczek)
        }
      },

      nalesnik({x, y, id}) {
        const a = world.autos.get(id!)
        const [c, n] = a ? [cos(a.angle), sin(a.angle)] : [1, 0]
        const [px, pz] = [x + c * 0.62, y + n * 0.62]
        const h = world.ground(px, pz)
        const placek = s.postaw('nalesnik', M.nalesnik)
        placek.position.set(px, h + 0.02, pz)
        placek.rotation.y = random() * 6
        audio.at('sniezka', x, y)
        s.puffs.burst(px, h + 0.15, pz, 14, 1.3, SNIEG, {size: 0.1, grow: 1.4, vy: 1.4, fall: 3, life: 0.8})
        return {
          s: 9,
          step(_, wiek) {
            const k = min(1, wiek * 5)
            placek.scale.set(0.3 + k * 0.7 + sin(min(1, wiek) * 9) * 0.06, 1.8 - k * 0.8, 0.3 + k * 0.7)
            if (wiek > 8) placek.scale.multiplyScalar(max(0.01, 9 - wiek))
            if (wiek > 0.3 && wiek < 4) s.mow(`nalesnik${id}`, tr('Jeden naleśnik. Dżem osobno.'), x, h + 0.95, y)
          },
          end: () => s.zdejmij(placek)
        }
      },

      pobudka({x, y}) {
        swiatla = performance.now() + 20_000
        audio.at('zburz', x, y, {volume: 0.6})
        const domy = [...world.buildings.values()]
          .filter(b => !b.budowa && !!buildingType(b.type).housing && odSciany(b, x, y) < 7)
          .toSorted((a, b) => odSciany(a, x, y) - odSciany(b, x, y))
          .slice(0, 10)
          .map((b, i) => {
            const p = poseOf(b)
            const size = odSciany(b, x, y)
            return {p, x: p.x + sin(p.turn) * 0.7, z: p.z + cos(p.turn) * 0.7, h: p.y, od: 0.3 + size * 0.35 + los(b.id, 3) * 0.6, i}
          })
        // Każde okno zapala się osobno, bo każdego budzi coś innego
        const okna = domy
          .flatMap(d => oknaW(d.p.shape).map((o, i) => ({d, o, od: d.od + los(i, d.i + 7) * 2.4})))
          .toSorted((a, b) => a.od - b.od)
          .slice(0, OKIEN)
        const szyby = new InstancedMesh(s.ksztalt('szyba', M.szyba), WORLD, OKIEN)
        szyby.frustumCulled = false
        okna.forEach(({d, o}, i) => {
          const turn = d.p.turn + o.turn
          macierz.compose(wSwiecie(d.p, o, punkt), obrot.setFromEuler(os.set(0, turn, 0)), rozmiar.set(o.w, o.h, 1))
          szyby.setMatrixAt(i, macierz)
        })
        szyby.count = 0
        s.scene.add(szyby)
        return {
          s: 20,
          step(_, wiek) {
            szyby.count = wiek < 17 ? okna.filter(o => wiek > o.od).length : ceil((okna.length * (20 - wiek)) / 3)
            for (const d of domy) {
              if (wiek < d.od) continue
              const migot = wiek < d.od + 0.3 && sin(wiek * 60) < 0 ? 0.3 : 1
              lamps.flash({x: d.x, z: d.z, r: 1.9, color: '#ffd98a', power: 1.5 * migot * min(1, 20 - wiek), y: d.h + 0.5, own: true})
              if (d.i < 4 && wiek > d.od + 0.6 && wiek < d.od + 4.2) s.mow(`pobudka${d.i}`, tr(SKARGI[d.i]!), d.x, d.h + 1.05, d.z)
            }
          },
          end() {
            s.scene.remove(szyby)
            szyby.dispose()
          }
        }
      }
    }
  }
}

/** Punkt na śladzie oddalony o `za` pól od jego początku, razem z kierunkiem jazdy */
function poSladzie(
  slad: readonly {x: number; y: number; h: number}[],
  za: number
): {x: number; y: number; h: number; angle: number} | null {
  let zostalo = za
  for (let i = 1; i < slad.length; i++) {
    const [a, b] = [slad[i - 1]!, slad[i]!]
    const long = hypot(a.x - b.x, a.y - b.y)
    if (zostalo > long) {
      zostalo -= long
      continue
    }
    const t = long ? zostalo / long : 0
    return {x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, h: a.h + (b.h - a.h) * t, angle: Math.atan2(a.y - b.y, a.x - b.x)}
  }
  return null
}
