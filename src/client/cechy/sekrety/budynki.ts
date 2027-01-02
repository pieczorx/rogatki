import type {Mesh} from 'three'
import {Quaternion, Vector3} from 'three'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {darkAt, hourAt} from '../../../shared/climate.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {BuildingInfo} from '../../../shared/protocol.ts'
import {grupaBarow, odSciany, SZYLDY, szyldNa, wolaZOkna, WOLANIA} from '../../../shared/sekrety/miejsca.ts'
import {Przejazd} from '../../../shared/sekrety/zjawa.ts'
import {audio} from '../../audio/audio.ts'
import {chwiejne} from '../../render/chwiejne.ts'
import type {Frame} from '../../render/diorama.ts'
import {Shape} from '../../render/kit.ts'
import {lamps} from '../../render/lamps.ts'
import {neon, sign, textWidth, wall} from '../../render/models/miasto/klocki.ts'
import {poseOf} from '../../render/town.ts'
import {world} from '../../world.ts'
import {kran} from '../zabawki.ts'
import * as M from './modele.ts'
import {ktos, los, Ludzik, type NowyDzial, plynnie, type Pokaz, type Scena, wyglad} from './pomoc.ts'

const {sin, cos, PI, max, min, hypot, random, atan2} = Math
const UP = new Vector3(0, 1, 0)
const os = new Vector3()
const obrot = new Quaternion()
const KONFETTI = ['#e2453c', '#ffc83d', '#45a772', '#3f9fc7', '#ef8f9f', '#8c4fc0'] as const
const WODA = ['#8fd4f0', '#d8f3ff', '#6cc7f0'] as const

/** Domy stoją, więc ich siatki nie liczą same swojego miejsca */
function rusz(mesh: Mesh): void {
  mesh.updateMatrix()
  mesh.updateMatrixWorld(true)
}

/** Przechyla część budynku o kąt w stronę (dx, dz); zero stawia ją z powrotem tak, jak stoi w świecie */
function przechyl(id: number, dx: number, dz: number, kat: number): void {
  const mesh = chwiejne.get(id)
  if (!mesh) return
  mesh.quaternion.setFromAxisAngle(UP, mesh.userData.turn as number)
  if (kat) mesh.quaternion.premultiply(obrot.setFromAxisAngle(os.set(dz, 0, -dx).normalize(), kat))
  rusz(mesh)
}

/** Punkt z modelu budynku w świecie */
function wSwiecie(b: BuildingInfo, x: number, y: number, z: number): {x: number; y: number; z: number; turn: number} {
  const p = poseOf(b)
  return {x: p.x + x * cos(p.turn) + z * sin(p.turn), y: p.y + y, z: p.z - x * sin(p.turn) + z * cos(p.turn), turn: p.turn}
}

/** Najwyższy punkt modelu, nad którym można coś powiesić */
const wysokie = new WeakMap<Shape, number>()
function dach(s: Shape): number {
  let h = wysokie.get(s)
  if (h === undefined) {
    h = 0
    for (let i = 1; i < s.position.length; i += 3) h = max(h, s.position[i]!)
    wysokie.set(s, h)
  }
  return h
}

/** Budynki, przy których coś się dzieje samo, przeszukane raz na sekundę */
const DZIEJE_SIE: ReadonlySet<string> = new Set(['atomowka', 'escape', 'barmleczny', 'pub', 'syrenka'])

export const budynki: NowyDzial = s => {
  let obok: BuildingInfo[] = []
  let szukaj = 0
  const machanie = new Map<number, number>()
  const wOknie = new Map<number, {okno: Mesh; ktos: Ludzik; k: number}>()
  const szyldy = new Map<number, {mesh: Mesh; ktory: number; od: number}>()
  const grzybnia = new Map<number, {mesh: Mesh; x: number; y: number; z: number}[]>()

  const grzyby = (f: Frame): void => {
    const noc = darkAt(hourAt(f.time))
    for (const b of obok) {
      if (b.type !== 'atomowka' || b.budowa) continue
      let grzadka = grzybnia.get(b.id)
      if (!grzadka) {
        grzadka = []
        grzybnia.set(b.id, grzadka)
        const {size} = buildingType(b.type)
        for (let i = 0; i < 40 && grzadka.length < 15; i++) {
          const a = los(b.id, i) * PI * 2
          const r = size * 0.62 + los(b.id, i + 50) * 2.4
          const [x, z] = [b.x + size / 2 + cos(a) * r, b.y + size / 2 + sin(a) * r]
          const [tx, tz] = [Math.floor(x), Math.floor(z)]
          if (odSciany(b, x, z) < 0.2 || world.road(tx, tz) || world.blocked(tx, tz) || world.rail(tx, tz) || world.kind(tx, tz) < 5)
            continue
          const mesh = s.postaw(`grzyb${i % 3}`, () => M.grzyb(i % 3))
          mesh.position.set(x, world.ground(x, z), z)
          mesh.rotation.y = a * 5
          grzadka.push({mesh, x, y: mesh.position.y, z})
        }
      }
      grzadka.forEach(({mesh, x, z}, i) => {
        const skala = (0.8 + los(b.id, i + 90) * 0.7) * max(0.001, plynnie((noc - 0.25) * 2))
        mesh.visible = noc > 0.26
        mesh.scale.setScalar(skala * (1 + sin(f.now / 400 + i * 2) * 0.05))
        if (mesh.visible && i % 2 === 0)
          lamps.flash({x, z, r: 1.3, color: '#7dff6a', power: 0.9 + sin(f.now / 400 + i * 2) * 0.3, own: true})
      })
    }
  }

  const escape = (f: Frame): void => {
    for (const b of obok) {
      if (b.type !== 'escape' || b.budowa) continue
      const wola = wolaZOkna(b, f.time)
      let o = wOknie.get(b.id)
      if (!wola && !o) continue
      const at = wSwiecie(b, 0, 0.46, 0.5)
      if (!o) {
        o = {
          okno: s.postaw('okno-escape', M.okno),
          ktos: new Ludzik(ktos(b.id, {hat: 'brak', glasses: 'babcia', outfit: 'sweter'}), at.x, at.z, b.id, at.turn),
          k: 0
        }
        o.okno.position.set(at.x, at.y, at.z)
        o.okno.rotation.y = at.turn
        wOknie.set(b.id, o)
      }
      o.k = max(0, min(1, o.k + (wola ? f.dt : -f.dt) * 2.5))
      if (!wola && o.k === 0) {
        s.zdejmij(o.okno)
        wOknie.delete(b.id)
        continue
      }
      o.okno.scale.set(1, max(0.02, plynnie(o.k)), 1)
      const d = o.ktos.doing
      // Widać go od pasa w górę: resztę zasłania parapet
      d.x = at.x + sin(at.turn) * 0.02
      d.z = at.z + cos(at.turn) * 0.02
      d.y = at.y - 0.2 - (1 - plynnie(o.k)) * 0.25
      d.scale = 0.85
      if (wola) {
        o.ktos.gest(wola.wiek, 2.6, 'macha')
        s.mow(`escape${b.id}`, tr(WOLANIA[wola.text]!), at.x, at.y + 0.42, at.z)
      } else o.ktos.gest(0, 99, 'macha')
      if (o.k > 0.5) o.ktos.rysuj(f.dt, s)
    }
  }

  const wojna = (f: Frame): void => {
    const wisi = new Set<number>()
    for (const b of obok) {
      if (b.budowa || (b.type !== 'pub' && b.type !== 'barmleczny')) continue
      const grupa = grupaBarow(
        b,
        obok.filter(o => !o.budowa)
      )
      if (grupa.length < 2) continue
      const ktory = szyldNa(grupa.indexOf(b), grupa.length, f.time)
      if (ktory === null) continue
      wisi.add(b.id)
      let z = szyldy.get(b.id)
      if (z?.ktory !== ktory) {
        if (z) s.zdejmij(z.mesh)
        const at = wSwiecie(b, 0, 0, 0.3)
        const mesh = s.postaw(`szyld${ktory}`, () => szyld(tr(SZYLDY[ktory]!), ktory))
        mesh.position.set(at.x, at.y + dach(poseOf(b).shape) - 0.04, at.z)
        mesh.rotation.y = at.turn
        szyldy.set(b.id, (z = {mesh, ktory, od: f.now}))
        audio.at('krok-deski', at.x, at.z, {volume: 0.5})
      }
      // Wjeżdża od dołu i chwilę się kiwa
      const wiek = (f.now - z.od) / 1000
      z.mesh.scale.setScalar(max(0.02, wiek < 0.35 ? sin((wiek / 0.35) * 1.75) * 1.02 : 1))
      z.mesh.rotation.z = sin(wiek * 9) * 0.1 * max(0, 1 - wiek)
    }
    for (const [id, z] of szyldy)
      if (!wisi.has(id)) {
        s.zdejmij(z.mesh)
        szyldy.delete(id)
      }
  }

  const syrenka = (f: Frame): void => {
    for (const b of obok) {
      if (b.type !== 'syrenka' || b.budowa) continue
      const mesh = chwiejne.get(b.id)
      if (!mesh) continue
      let plynie = false
      for (const o of world.statki.values()) if (hypot(o.x - b.x - 1, o.y - b.y - 1) < 9.5) plynie = true
      const k = max(0, min(1, (machanie.get(b.id) ?? 0) + (plynie ? f.dt : -f.dt) * 1.6))
      if (k === 0 && !machanie.has(b.id)) continue
      machanie.set(b.id, k)
      // Ręka z kolana idzie w górę, a potem kiwa się na boki
      const turn = mesh.userData.turn as number
      const kat = plynnie(k) * 2.5 + (k === 1 ? sin(f.now / 170) * 0.32 : 0)
      mesh.quaternion.setFromAxisAngle(UP, turn).premultiply(obrot.setFromAxisAngle(os.set(sin(turn), 0, cos(turn)), kat))
      rusz(mesh)
    }
  }

  return {
    update(f) {
      if (f.now > szukaj) {
        szukaj = f.now + 1000
        obok = []
        for (const b of world.buildings.values()) if (DZIEJE_SIE.has(b.type) && hypot(b.x - s.self.x, b.y - s.self.y) < 26) obok.push(b)
        for (const [id, grzadka] of grzybnia)
          if (!obok.some(b => b.id === id)) {
            for (const g of grzadka) s.zdejmij(g.mesh)
            grzybnia.delete(id)
          }
        for (const [id, o] of wOknie)
          if (!obok.some(b => b.id === id)) {
            s.zdejmij(o.okno)
            wOknie.delete(id)
          }
      }
      grzyby(f)
      escape(f)
      wojna(f)
      syrenka(f)
    },

    pokazy: {
      wieza({id, x, y, kto}) {
        const p = world.players.get(kto!)
        const [dx, dz] = p ? [x - p.x, y - p.y] : [1, 0]
        const long = hypot(dx, dz) || 1
        const w = world.ground(x, y)
        audio.at('most', x, y, {rate: 0.7})
        let krzyk = false
        return {
          s: 7,
          step(_, wiek) {
            // Rusza powoli, zatrzymuje się w ostatniej chwili, a potem udaje, że zawsze tak stała
            const w1 = plynnie(wiek / 1.3)
            const kiwa = wiek > 1.3 ? sin((wiek - 1.3) * 7) * 0.05 * max(0, 1 - (wiek - 1.3) / 1.6) : 0
            const wraca = 1 - plynnie((wiek - 4.4) / 2.4)
            przechyl(id!, dx / long, dz / long, (w1 * 0.24 + kiwa) * wraca)
            if (random() < 0.12 && wiek < 1.6)
              s.puffs.add(x + (random() - 0.5) * 1.6, w + 0.1, y + (random() - 0.5) * 1.6, {
                color: '#d8cdb4',
                size: 0.1,
                grow: 1.6,
                vy: 0.4,
                life: 1.2
              })
            if (krzyk || wiek < 1 || !p) return
            krzyk = true
            s.view.floats.say(p.x, w + 0.8, p.y, tr('To nie ja!'))
          },
          end: () => przechyl(id!, 0, 0, 0)
        }
      },

      poklon({id, kto}) {
        const b = world.buildings.get(id!)
        if (!b) return
        const {turn} = poseOf(b)
        const at = wSwiecie(b, 0, 1.6, 1.3)
        return {
          s: 5,
          step(_, wiek) {
            const k = plynnie(wiek / 1.1) * (1 - plynnie((wiek - 3) / 1.4))
            przechyl(id!, sin(turn), cos(turn), k * 0.34)
            if (wiek > 1 && wiek < 4.6) s.mow(`poklon${id}`, tr('Moje uszanowanie dla kolegi.'), at.x, at.y + 0.5, at.z)
            if (wiek > 1.1 && kto !== undefined && !this.ukłon) {
              this.ukłon = true
              world.emit('effect', {t: 'gest', player: kto, gesture: 'salutuje'})
            }
          },
          end: () => przechyl(id!, 0, 0, 0)
        } as Pokaz & {ukłon?: boolean}
      },

      lwiorybka({id, kto}) {
        const b = world.buildings.get(id!)
        if (!b) return
        const usta = wSwiecie(b, 0, 1.08, 0.12)
        let mokro = 0
        audio.at('plusk', usta.x, usta.z, {rate: 0.8})
        const LOT = 0.75
        const lej = kran(90, () => {
          const p = world.players.get(kto!)
          const [cx, cz] = p ? [p.x, p.y] : [usta.x + sin(usta.turn) * 4, usta.z + cos(usta.turn) * 4]
          const cy = world.ground(cx, cz) + 0.35
          const r = (): number => (random() - 0.5) * 0.35
          s.puffs.add(usta.x, usta.y, usta.z, {
            color: WODA[Math.floor(random() * 3)]!,
            size: 0.15,
            grow: 1.3,
            vx: (cx - usta.x + r()) / LOT,
            vz: (cz - usta.z + r()) / LOT,
            vy: (cy - usta.y) / LOT + 3 * LOT,
            fall: 6,
            life: LOT,
            drift: 0
          })
        })
        return {
          s: 3.4,
          step(dt, wiek) {
            if (wiek < 2.4) lej(dt)
            const p = world.players.get(kto!)
            if (!p || wiek < LOT || wiek < mokro) return
            mokro = wiek + 0.22
            const h = world.ground(p.x, p.y)
            s.puffs.burst(p.x, h + 0.4, p.y, 12, 1.5, WODA, {size: 0.11, grow: 1.2, vy: 1.8, fall: 6, life: 0.6})
            if (wiek < 1) {
              s.view.floats.add(p.x, h + 0.8, p.y, tr('CHLUST!'), 'krzyk', {life: 1.4, rise: 0.6})
              audio.at('plusk', p.x, p.y)
            }
          }
        }
      },

      prawko({kto, id}) {
        const karta = s.postaw('prawko', M.prawko)
        const gdzie = (): {x: number; y: number; h: number} | null => {
          const a = world.autos.get(id!)
          if (a) return {x: a.x, y: a.y, h: world.ground(a.x, a.y, a.z) + 0.78}
          const p = world.players.get(kto!)
          return p ? {x: p.x, y: p.y, h: world.ground(p.x, p.y) + 0.85} : null
        }
        const at = gdzie()
        if (at) {
          audio.at('awans', at.x, at.y)
          s.view.floats.add(at.x, at.h + 0.5, at.y, tr('ZDANE!'), 'zarobek', {size: 1.3, life: 2.6, rise: 0.8})
          s.puffs.burst(at.x, at.h, at.y, 40, 2.2, KONFETTI, {size: 0.1, grow: 1, vy: 4, fall: 5, life: 1.8})
        }
        return {
          // Równo minuta, tak jak mówi egzaminator
          s: 60,
          step(_, wiek, f) {
            const a = gdzie()
            karta.visible = a !== null
            if (!a) return
            karta.position.set(a.x, a.h + sin(wiek * 2) * 0.03, a.y)
            karta.rotation.y = -f.stage.turned + sin(wiek * 1.3) * 0.5
            // Ostatnie sekundy mruga, bo zaraz straci ważność
            const mruga = wiek > 54 && sin(wiek * 12) < 0
            karta.scale.setScalar(max(0.01, min(1, wiek * 3, (60 - wiek) * 3) * (mruga ? 0.8 : 1)))
          },
          end: () => s.zdejmij(karta)
        }
      },

      szkielet: ({zjawa, x, y}) => spacerKosci(s, new Przejazd({x, y, dirs: zjawa!.dirs}), zjawa!.od, zjawa!.v),

      klauni({x, y}) {
        const ILU = 12
        const cyrk = [...world.buildings.values()]
          .filter(b => b.type === 'cyrk')
          .toSorted((a, b) => odSciany(a, x, y) - odSciany(b, x, y))[0]
        const wejscie = cyrk ? wSwiecie(cyrk, 0, 0, 1.05) : {x: x + 3, z: y}
        const klauni = Array.from({length: ILU}, (_, i) => {
          const k = new Ludzik(
            wyglad(
              (['szop', 'zaba', 'lis', 'chomik', 'borsuk', 'jez'] as const)[i % 6]!,
              (['smiglo', 'cylinder', 'korona', 'smiglo', 'kogut', 'slomkowy'] as const)[i % 6]!,
              (['muszka', 'pszczola', 'pizama'] as const)[i % 3]!,
              (['gwiazdy', 'serca', 'brak', 'kino'] as const)[i % 4]!,
              i % 6
            ),
            x,
            y,
            i + 3
          )
          k.doing.scale = 0.8 + (i % 3) * 0.1
          return k
        })
        let wyszlo = 0
        return {
          s: 17,
          step(dt, wiek) {
            klauni.forEach((k, i) => {
              const od = i * 0.42
              if (wiek < od) return
              if (i >= wyszlo) {
                wyszlo = i + 1
                // Każdy następny pudłuje na trąbce trochę wyżej
                audio.at('klakson', x, y, {rate: 1.1 + i * 0.07, volume: 0.5})
                s.puffs.burst(x, world.ground(x, y) + 0.3, y, 6, 1.1, KONFETTI, {size: 0.1, grow: 1, vy: 2, fall: 4, life: 0.9})
                s.view.floats.add(x, world.ground(x, y) + 0.9, y, `${i + 1}`, 'krzyk', {life: 0.7, rise: 0.5})
              }
              // Najpierw rząd przed autem, na koniec gęsiego do cyrku
              const a = atan2(wejscie.z - y, wejscie.x - x) + PI / 2
              const [rx, rz] = [
                x + cos(a) * (i - (ILU - 1) / 2) * 0.34 - cos(a - PI / 2) * -0.9,
                y + sin(a) * (i - (ILU - 1) / 2) * 0.34 - sin(a - PI / 2) * -0.9
              ]
              const wraca = wiek > 11 + i * 0.25
              const stoi = wraca ? k.idz(dt, wejscie.x, wejscie.z, 1.9) : k.idz(dt, rx, rz, 2.2)
              if (wraca && stoi) return
              if (stoi) {
                k.patrz(s.self.x, s.self.y)
                k.gest(wiek, 3, i % 3 === 1 ? 'tanczy' : i % 3 ? 'salutuje' : 'macha')
              }
              k.rysuj(dt, s)
            })
          }
        }
      }
    }
  }
}

/** Tablica na dachu: każda następna jest większa i bardziej się świeci */
function szyld(text: string, ktory: number): Shape {
  const t = new Shape()
  const wielki = text.toUpperCase()
  const slowa = wielki.split(' ')
  const pol = Math.ceil(slowa.length / 2)
  const wiersze = [slowa.slice(0, pol).join(' '), slowa.slice(pol).join(' ')]
  const wide = 0.92 + ktory * 0.12
  // Napis ma się zmieścić na tablicy także po angielsku
  const h = min(0.13 + ktory * 0.02, (wide - 0.1) / max(...wiersze.map(textWidth)))
  const barwa = ['#f4ead0', '#1d3557', '#3a1a5e'][ktory]!
  const litery = ['#a8321f', '#ffd34a', '#7dfcff'][ktory]!
  for (const x of [-0.3, 0.3]) t.box(x, 0, 0, 0.03, 0.14, 0.03, '#5a4a3a')
  for (const strona of [0, PI]) {
    const w = wall(0, 0.02 * cos(strona), strona)
    wiersze.forEach((wiersz, i) =>
      sign(t, w, wiersz, 0, 0.14 + (1 - i) * h * 1.45 + h * 0.75, h, barwa, litery, {
        wide,
        neon: 0.5 + ktory * 0.25
      })
    )
  }
  if (ktory === 2)
    neon(t, q => {
      for (let i = 0; i < 9; i++) q.ico(-0.55 + i * 0.137, 0.14 + h * 3.3 + sin(i * 1.7) * 0.03, 0, 0.022, i % 2 ? '#ffd34a' : '#ff7ab8')
    })
  return t
}

/** Dinozaur bez mięsa: nogi na zmianę, ogon i szczęka same z siebie */
function spacerKosci(s: Scena, jazda: Przejazd, od: number, v: number): Pokaz {
  const [tulow, lewa, prawa, ogon, szczeka] = [
    s.postaw('kosci-tulow', M.kosciTulow),
    s.postaw('kosci-noga', M.kosciNoga),
    s.postaw('kosci-noga', M.kosciNoga),
    s.postaw('kosci-ogon', M.kosciOgon),
    s.postaw('kosci-szczeka', M.kosciSzczeka)
  ]
  tulow.add(lewa, prawa, ogon, szczeka)
  lewa.position.set(0, M.BIODRO, 0.15)
  prawa.position.set(0, M.BIODRO, -0.15)
  ogon.position.set(-0.22, M.BIODRO + 0.1, 0)
  szczeka.position.set(0.66, M.BIODRO + 0.5, 0)
  let krok = 0
  return {
    s: Infinity,
    step(_, _wiek, f) {
      const droga = ((f.time - od) / 1000) * v
      if (droga > jazda.long) return false
      const at = jazda.w(droga)[0]!
      const h = world.ground(at.x, at.y)
      const brzeg = min(1, droga * 1.5, (jazda.long - droga) * 1.5)
      tulow.position.set(at.x, h + Math.abs(sin(droga * 4)) * 0.03, at.y)
      // Na zakręcie obraca się płynnie, bo kości nie lubią szarpania
      const cel = -at.angle
      const roznica = ((((cel - tulow.rotation.y) % (PI * 2)) + PI * 3) % (PI * 2)) - PI
      tulow.rotation.y += roznica * min(1, f.dt * 4)
      tulow.scale.setScalar(max(0.01, brzeg))
      const faza = droga * 4
      lewa.rotation.z = sin(faza) * 0.5
      prawa.rotation.z = -sin(faza) * 0.5
      ogon.rotation.y = sin(faza * 0.5) * 0.35
      szczeka.rotation.z = -Math.abs(sin(f.now / 700)) * 0.35
      if (Math.floor(faza / PI) !== krok) {
        krok = Math.floor(faza / PI)
        audio.at('krok-deski', at.x, at.y, {rate: 0.7})
      }
      return true
    },
    end: () => s.zdejmij(tulow)
  }
}
