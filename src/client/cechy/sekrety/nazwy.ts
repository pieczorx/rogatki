import {type Mesh, Vector3} from 'three'
import type {Dir} from '../../../shared/geo.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import {filarNa} from '../../../shared/sekrety/miejsca.ts'
import {dziwnaNazwa} from '../../../shared/sekrety/nazwy.ts'
import {goryNear} from '../../../shared/zegluga.ts'
import {audio} from '../../audio/audio.ts'
import type {Frame} from '../../render/diorama.ts'
import {morze} from '../../morze.ts'
import {statekModel} from '../../render/statki/index.ts'
import {uniki} from '../../render/statki.ts'
import {WATER_LEVEL} from '../../render/water.ts'
import {type Boat, world} from '../../world.ts'
import {orkiestra, rozrusznik} from './dzwieki.ts'
import * as M from './modele.ts'
import {ktos, Ludzik, type NowyDzial, plynnie} from './pomoc.ts'
import {czolo} from './wagony.ts'

const {sin, cos, PI, max, min, hypot, random, floor, abs} = Math
const KONFETTI = ['#e2453c', '#ffc83d', '#45a772', '#3f9fc7', '#ef8f9f', '#8c4fc0'] as const
const CEGLA = ['#b5573c', '#d9a58c', '#8f4630'] as const
const SPALINY = ['#6a6a70', '#8c8c92', '#4e4e54'] as const

/** Co tyle sekund przed „Titanikiem” pojawia się kostka lodu, a przez tyle z nich trwa panika */
const LOD_CO = 34
const PANIKA = 9
const KAPELA = 4

interface Statek {
  kapela: Ludzik[]
  instrumenty: Mesh[]
  lod: Mesh
  /** Gdzie na pokładzie jest dość miejsca dla czterech muzyków */
  poklad: {u: number; h: number}
  gra: number
  krzyk: boolean
}

export const nazwy: NowyDzial = s => {
  const usmiechy = new Map<number, Mesh>()
  const filary = new Map<number, Mesh>()
  const statki = new Map<number, Statek>()
  const at = new Vector3()
  let szukaj = 0
  let pociagi: number[] = []

  function usmiech(): void {
    for (const id of pociagi) {
      const czlon = s.view.trains.czlony(id)[0]
      let m = usmiechy.get(id)
      if (!czlon?.visible || !czlon.model.baked) {
        if (m) m.visible = false
        continue
      }
      if (!m) usmiechy.set(id, (m = s.postaw('usmiech', M.usmiech)))
      const nos = czolo(czlon.model.baked)
      m.visible = true
      m.matrixAutoUpdate = false
      m.matrix
        .makeScale(nos.skala, nos.skala, nos.skala)
        .setPosition(nos.x + 0.012, nos.y, 0)
        .premultiply(czlon.matrix)
      m.matrixWorldNeedsUpdate = true
    }
    for (const [id, m] of usmiechy)
      if (!pociagi.includes(id)) {
        s.zdejmij(m)
        usmiechy.delete(id)
      }
  }

  function titanic(f: Frame): void {
    for (const b of world.statki.values()) {
      const jest = dziwnaNazwa(b.info.name) === 'titanic' && !b.info.hauled && b.info.sunk === undefined && s.daleko(b.x, b.y) < 32
      let t = statki.get(b.info.id)
      if (!jest) continue
      if (!t) {
        t = {
          kapela: Array.from(
            {length: KAPELA},
            (_, i) =>
              new Ludzik(ktos(b.info.id * 5 + i, {hat: 'cylinder', outfit: 'garnitur', glasses: i ? 'brak' : 'monokl'}), b.x, b.y, i + 2)
          ),
          instrumenty: Array.from({length: KAPELA}, (_, i) => s.postaw(`instrument${i % 2}`, () => M.skrzypce(i % 2 === 0))),
          lod: s.postaw('kostka-lodu', M.kostkaLodu),
          poklad: miejsceNaPokladzie(b),
          gra: 0,
          krzyk: false
        }
        statki.set(b.info.id, t)
      }
      plyn(b, t, f)
    }
    for (const [id, t] of statki) {
      const b = world.statki.get(id)
      if (b && dziwnaNazwa(b.info.name) === 'titanic' && !b.info.hauled && b.info.sunk === undefined && s.daleko(b.x, b.y) < 34) continue
      for (const m of [...t.instrumenty, t.lod]) s.zdejmij(m)
      statki.delete(id)
      uniki.delete(id)
    }
  }

  function plyn(b: Boat, t: Statek, f: Frame): void {
    const faza = (f.time / 1000 + b.info.id * 7) % LOD_CO
    const gora = goryNear(morze, b.x, b.y, 14, f.time)[0]
    const panika = gora ? 1 : faza < PANIKA ? sin((faza / PANIKA) * PI) : 0
    const [c, n] = [cos(b.angle), sin(b.angle)]
    // Ucieka w stronę przeciwną do lodu: wychyla się i wraca, a kurs cały czas ma ten sam
    const strona = gora ? -Math.sign(-(gora.x - b.x) * n + (gora.y - b.y) * c || 1) : -1
    uniki.set(b.info.id, {
      bok: strona * panika * 0.45 + sin(f.now / 190) * panika * 0.05,
      kat: strona * panika * 0.2 + sin(f.now / 230) * panika * 0.05
    })

    const przod = t.poklad.u
    const matrix = s.view.flota.poklad(b.info.id)
    if (matrix)
      t.kapela.forEach((k, i) => {
        at.set(przod - 0.27 + i * 0.18, t.poklad.h, i % 2 ? 0.1 : -0.1).applyMatrix4(matrix)
        const d = k.doing
        d.x = at.x
        d.y = at.y
        d.z = at.z
        d.scale = 0.62
        d.yaw = -b.angle + (i % 2 ? PI : 0) + sin(f.now / 400 + i) * 0.15
        k.rysuj(f.dt, s)
        const m = t.instrumenty[i]!
        m.visible = true
        m.position.set(d.x + sin(d.yaw) * 0.1, d.y + k.actor.top * 0.5, d.z + cos(d.yaw) * 0.1)
        m.rotation.set(0, d.yaw, sin(f.now / 160 + i * 1.7) * 0.18)
      })
    else for (const m of t.instrumenty) m.visible = false
    if (f.now > t.gra) {
      t.gra = f.now + 9200
      audio.nagranie('orkiestra', orkiestra, b.x, b.y, 0.4)
    }
    if (random() < f.dt * 2.2) s.nuty.dodaj(at.x, at.y + 0.5, at.z, 0.3, 0.7)

    const {lod} = t
    lod.visible = !gora && panika > 0
    if (lod.visible) {
      // Kostka mija statek od dziobu do rufy
      const u = (0.5 - faza / PANIKA) * 7
      lod.position.set(b.x + c * u - n * 1.25, WATER_LEVEL + sin(f.now / 500) * 0.02, b.y + n * u + c * 1.25)
      lod.rotation.y = f.now / 2200
      lod.scale.setScalar(max(0.01, plynnie(panika * 3)))
    }
    if (panika > 0.25) {
      s.mow(
        `titanic${b.info.id}`,
        faza < PANIKA * 0.62 || gora ? tr('LÓD! LÓD NA KURSIE!') : tr('Fałszywy alarm. To z lemoniady.'),
        b.x,
        WATER_LEVEL + 1.9,
        b.y
      )
      if (!t.krzyk) audio.at('trabka-tir', b.x, b.y, {rate: 0.6, volume: 0.6})
      t.krzyk = true
    } else {
      t.krzyk = false
      if (faza > PANIKA + 4 && faza < PANIKA + 8)
        s.mow(`titanic${b.info.id}`, tr('Panowie, gramy do końca rejsu.'), at.x, at.y + 0.75, at.z)
    }
  }

  return {
    update(f) {
      if (f.now > szukaj) {
        szukaj = f.now + 900
        pociagi = s.view.trains.near(s.self.x, s.self.y, 30).filter(id => dziwnaNazwa(world.trains.get(id)?.name ?? '') === 'ciuchcia')
        for (const st of world.stations.values()) {
          const jest = dziwnaNazwa(st.name) === 'filar' && s.daleko(st.x, st.y) < 40
          const m = filary.get(st.id)
          if (jest && !m) {
            const gdzie = filarNa(st)
            const filar = s.postaw('filar', M.filar)
            filar.position.set(gdzie.x, world.ground(gdzie.x, gdzie.y), gdzie.y)
            filar.rotation.y = obrotOsi(st.axis)
            filary.set(st.id, filar)
          } else if (!jest && m) {
            s.zdejmij(m)
            filary.delete(st.id)
          }
        }
        for (const [id, m] of filary)
          if (!world.stations.has(id)) {
            s.zdejmij(m)
            filary.delete(id)
          }
      }
      usmiech()
      titanic(f)
    },

    pokazy: {
      opozniony({x, y, text}) {
        audio.at('oklaski', x, y, {volume: 0.7})
        const h = world.ground(x, y)
        s.puffs.burst(x, h + 0.9, y, 30, 2, KONFETTI, {size: 0.08, grow: 1, vy: 4, fall: 5, life: 1.7})
        const ludzie = s.view.people.crowd.blisko(x, y, 5).slice(0, 8)
        ludzie.forEach((o, i) => o.actor.gesture(i % 3 === 0 ? 'placze' : 'kibicuje'))
        // Na pustym peronie dziwi się jeden, który przyszedł tu tylko posiedzieć
        const sam = ludzie.length ? null : new Ludzik(ktos(floor(x) * 31 + floor(y)), x + 0.9, y + 0.9, 4)
        const kto = ludzie[0]
        return {
          s: 7,
          step(dt, wiek) {
            if (sam) {
              sam.doing.scale = max(0.02, min(1, wiek * 4, (7 - wiek) * 4))
              sam.patrz(x, y)
              sam.gest(wiek, 4.3, 'placze')
              sam.rysuj(dt, s)
            }
            const d = sam?.doing ?? kto!.doing
            s.mow('opozniony', text ? say(text) : '', d.x, d.y + (sam ?? kto!).actor.top + 0.3, d.z)
          }
        }
      },

      maluch({id, x, y}) {
        audio.nagranie('rozrusznik', rozrusznik, x, y, 0.55)
        return {
          s: 3.6,
          step(dt, wiek) {
            const a = world.autos.get(id!)
            const p = a ? null : s.view.trains.spot(id!, (s.view.trains.consist(id!)?.length ?? 1) * 0.9)
            const [px, pz, h, kat] = a
              ? [a.x - cos(a.angle) * 0.4, a.y - sin(a.angle) * 0.4, world.ground(a.x, a.y, a.z) + 0.1, a.angle]
              : p
                ? [p.x, p.y, p.z + 0.25, p.angle]
                : [x, y, world.ground(x, y) + 0.2, 0]
            const kicha = wiek > 2.3 && wiek < 2.9
            if (random() < dt * (kicha ? 40 : 9))
              s.puffs.add(px, h, pz, {
                color: SPALINY[floor(random() * 3)]!,
                size: kicha ? 0.16 : 0.09,
                grow: 2.4,
                vx: -cos(kat) * (kicha ? 1.2 : 0.4),
                vz: -sin(kat) * (kicha ? 1.2 : 0.4),
                vy: 0.3,
                life: 1.1
              })
            if (wiek < 2.3) s.mow(`maluch${id}`, tr('No dalej, mały…'), px, h + 0.75, pz)
            else if (wiek < 3.5) s.mow(`maluch${id}`, tr('Jest! Jedziemy, póki działa!'), px, h + 0.75, pz)
          }
        }
      },

      filar({x, y, kto}) {
        const h = world.ground(x, y)
        audio.at('tunel', x, y, {rate: 1.3, volume: 0.8})
        s.puffs.burst(x, h + 0.5, y, 26, 1.5, CEGLA, {size: 0.07, grow: 1, vy: 1.8, fall: 4, life: 0.9})
        for (let i = 0; i < 18; i++)
          s.puffs.add(x + (random() - 0.5) * 0.5, h + random(), y + (random() - 0.5) * 0.5, {
            kind: 'iskra',
            color: '#bfe6ff',
            size: 0.1,
            vy: 0.8,
            life: 0.7
          })
        const filar = [...filary.values()].find(m => hypot(m.position.x - x, m.position.z - y) < 0.4)
        return {
          s: 2.6,
          step(_, wiek) {
            // Cegły falują jak zasłona, przez którą ktoś właśnie przeszedł
            const fala = max(0, 1 - wiek / 1.4)
            filar?.scale.set(1 + sin(wiek * 26) * 0.14 * fala, 1, 1 - sin(wiek * 26) * 0.14 * fala)
            const p = s.view.people.gdzie(kto!)
            if (p && wiek > 0.3) s.mow(`filar${kto}`, tr('Przeszło! Peron ten sam, ale klimat inny.'), p.x, p.czubek + 0.3, p.z)
          },
          end: () => filar?.scale.setScalar(1)
        }
      }
    }
  }
}

const obrotOsi = (axis: Dir): number => (-axis * PI) / 4

/** Pusty kawałek pokładu na rufie: najniższe płaskie miejsce, nad którym nic nie sterczy, liczone z samej bryły */
const poklady = new Map<string, {u: number; h: number}>()
function miejsceNaPokladzie(b: Boat): {u: number; h: number} {
  const klucz = b.info.type
  let p = poklady.get(klucz)
  if (p) return p
  const {position} = statekModel(b.info.type, b.info.color)
  const wysoko = (u: number, v: number): number => {
    let h = 0
    for (let i = 0; i < position.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = position.slice(i, i + 9) as [
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number
      ]
      const pole = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
      if (abs(pole) < 1e-7) continue
      const s1 = ((u - ax) * (cz - az) - (cx - ax) * (v - az)) / pole
      const s2 = ((bx - ax) * (v - az) - (u - ax) * (bz - az)) / pole
      if (s1 >= -0.01 && s2 >= -0.01 && s1 + s2 <= 1.01) h = max(h, ay + (by - ay) * s1 + (cy - ay) * s2)
    }
    return h
  }
  let long = 0
  for (let i = 0; i < position.length; i += 3) long = max(long, abs(position[i]!))
  let best = {u: 0, h: 0.3, zle: Infinity}
  for (let u = -long * 0.85; u <= long * 0.85; u += long / 14) {
    const proby = [-0.25, 0, 0.25].flatMap(du => [-0.1, 0.1].map(v => wysoko(u + du, v)))
    const [dol, gora] = [min(...proby), max(...proby)]
    const zle = (gora - dol) * 4 + gora + (dol < 0.05 ? 9 : 0) + abs(u) * 0.05
    if (zle < best.zle) best = {u, h: gora, zle}
  }
  p = {u: best.u, h: best.h}
  poklady.set(klucz, p)
  return p
}
