import type {Mesh} from 'three'
import {weatherIn} from '../../../shared/biomy.ts'
import {isHuman} from '../../../shared/characters.ts'
import {weatherNow} from '../../../shared/events.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {audio} from '../../audio/audio.ts'
import type {Frame} from '../../render/diorama.ts'
import {propShape} from '../../render/models/props.ts'
import {poseOf} from '../../render/town.ts'
import {world} from '../../world.ts'
import {cwir, garnek} from './dzwieki.ts'
import * as M from './modele.ts'
import {ktos, los, Ludzik, type NowyDzial} from './pomoc.ts'

const {sin, cos, PI, max, min, hypot, atan2, random, floor, abs} = Math
const ILE_KROW = 3
/** Serwer przypomina o krowach co osiem sekund; bez przypomnienia wracają, skąd przyszły */
const KROWY_MS = 10_500
const PIORKA = ['#ffe27a', '#fff6c8', '#d9b48a'] as const
const WODA = ['#8fd4f0', '#d8f3ff'] as const

const BILETY = ['Mam bilet! Mam!', 'Ulgowy. Z kotem.', 'Proszę sprawdzić. Aż chrupie.', 'Miesięczny! Od stycznia!'] as const
const BRAWA = ['Brawo!', 'Ten traktorek ma styl!', 'Kto to projektował?!'] as const

interface Krowa {
  mesh: Mesh
  x: number
  z: number
  kat: number
  krok: number
}

export const rzeczy: NowyDzial = s => {
  const stada = new Map<number, {do: number; krowy: Krowa[]; muczy: number}>()
  const bileciki = new Map<number, {do: number; id: number; kartki: Mesh[]}>()
  const kapie = new Map<number, number>()

  function krowy(f: Frame): void {
    for (const [kto, st] of stada) {
      const p = world.players.get(kto)
      const ida = !!p && f.now < st.do
      let sa = false
      st.krowy.forEach((k, i) => {
        // Gęsiego za wiankiem: pierwsza najbliżej, każda następna krok dalej
        const a = p ? atan2(k.z - p.y, k.x - p.x) : 0
        const blisko = 1.15 + i * 0.55
        const [cx, cz] =
          ida && p
            ? [p.x + cos(a + (i - 1) * 0.35) * blisko, p.y + sin(a + (i - 1) * 0.35) * blisko]
            : [k.x + cos(k.kat) * 4, k.z + sin(k.kat) * 4]
        const [dx, dz] = [cx - k.x, cz - k.z]
        const far = hypot(dx, dz)
        const v = far < 0.12 ? 0 : min(ida ? 2.1 : 1.1, far * 1.6)
        if (v) {
          const [nx, nz] = [k.x + (dx / far) * v * f.dt, k.z + (dz / far) * v * f.dt]
          // Przez ścianę i przez wodę krowa nie przejdzie, nawet za chabrami
          if (!world.blocked(floor(nx), floor(nz)) && !world.swims(nx, nz)) {
            k.x = nx
            k.z = nz
          }
          k.krok += v * f.dt
        }
        const patrzy = v ? atan2(dz, dx) : p ? atan2(p.y - k.z, p.x - k.x) : k.kat
        const gap = ((((patrzy - k.kat) % (PI * 2)) + PI * 3) % (PI * 2)) - PI
        k.kat += gap * min(1, f.dt * 4)
        const skala = max(0, min(1, k.mesh.scale.x + (ida ? f.dt : -f.dt * 0.6) * 1.5))
        k.mesh.scale.setScalar(max(0.01, skala))
        if (skala > 0.02) sa = true
        k.mesh.position.set(k.x, world.ground(k.x, k.z) + abs(sin(k.krok * 7)) * 0.035, k.z)
        k.mesh.rotation.set(sin(k.krok * 7) * 0.05, -k.kat, 0)
      })
      if (ida && f.now > st.muczy) {
        st.muczy = f.now + 3500 + random() * 4000
        const k = st.krowy[floor(random() * st.krowy.length)]!
        audio.at('krowa', k.x, k.z, {volume: 0.7})
        s.serca.dodaj(k.x, world.ground(k.x, k.z) + 0.6, k.z, 0.15, 0.8)
      }
      if (sa || ida) continue
      for (const k of st.krowy) s.zdejmij(k.mesh)
      stada.delete(kto)
    }
  }

  /** Wszyscy na peronie wyciągają bilety, gdy konduktor przechodzi */
  function pokazBilety(f: Frame): void {
    for (const [kto, b] of bileciki) {
      const p = world.players.get(kto)
      const ludzie = p && f.now < b.do ? s.view.people.crowd.blisko(p.x, p.y, 4.5).slice(0, 7) : []
      while (b.kartki.length < ludzie.length) b.kartki.push(s.postaw('bilecik', M.bilecik))
      b.kartki.forEach((m, i) => {
        const o = ludzie[i]
        m.visible = o !== undefined
        if (!o || !p) return
        const {doing: d, actor} = o
        const yaw = atan2(p.x - d.x, p.y - d.z)
        m.position.set(d.x + sin(yaw) * 0.14, d.y + actor.top + 0.08 + sin(f.now / 260 + i * 2) * 0.03, d.z + cos(yaw) * 0.14)
        m.rotation.set(0, yaw, sin(f.now / 200 + i) * 0.2)
        if (i < 2)
          s.mow(`bilecik${kto}:${i}`, tr(BILETY[(b.id + i * 2 + floor(b.do / 7000)) % BILETY.length]!), d.x, d.y + actor.top + 0.35, d.z)
      })
      if (ludzie.length || f.now < b.do) continue
      for (const m of b.kartki) s.zdejmij(m)
      bileciki.delete(kto)
    }
  }

  /** Deszcz w garnek babci: dzwoni temu, kto ma go na głowie */
  function kapieWGarnek(f: Frame): void {
    for (const w of world.players.values()) {
      const {look, id} = w.info
      if (!isHuman(look) || look.wear.glowa !== 'hat:garnek' || w.info.riding !== null || w.info.auto != null || s.daleko(w.x, w.y) > 14)
        continue
      if (weatherIn(world.biome(floor(w.x), floor(w.y)), weatherNow(f.time)).rain < 0.25 || f.now < (kapie.get(id) ?? 0)) continue
      kapie.set(id, f.now + 220 + random() * 620)
      const p = s.view.people.gdzie(id)
      if (!p) continue
      audio.nagranie('garnek', garnek, p.x, p.z, 0.25 + random() * 0.3)
      s.puffs.burst(p.x, p.czubek - 0.02, p.z, 3, 0.7, WODA, {size: 0.045, grow: 1, vy: 1.2, fall: 5, life: 0.35})
      if (random() < 0.22)
        s.view.floats.add(p.x + (random() - 0.5) * 0.3, p.czubek + 0.15, p.z, tr('Dzyń!'), 'krzyk', {size: 0.7, life: 0.9, rise: 0.4})
    }
  }

  return {
    update(f) {
      krowy(f)
      pokazBilety(f)
      kapieWGarnek(f)
    },

    pokazy: {
      semafor({id, x, y}) {
        const p = s.view.trains.spot(id!, 0.3)
        audio.at('hamulec', p?.x ?? x, p?.y ?? y, {volume: 0.7})
        return {
          s: 5,
          step(dt, wiek) {
            const at = s.view.trains.spot(id!, 0.35)
            if (!at) return
            if (wiek < 1.6 && random() < dt * 22)
              s.puffs.add(at.x + (random() - 0.5) * 0.4, at.z + 0.05, at.y + (random() - 0.5) * 0.4, {
                kind: 'iskra',
                color: '#ffd27a',
                size: 0.08,
                vy: 0.9,
                fall: 4,
                life: 0.4
              })
            s.mow(
              `semafor${id}`,
              wiek < 2.3 ? tr('Czerwone?!') : tr('A, to czapka. Jadę dalej.'),
              at.x,
              at.z + s.view.trains.roof(id!) + 0.3,
              at.y
            )
          }
        }
      },

      krowy({kto}) {
        const p = world.players.get(kto!)
        if (!p) return
        const now = performance.now()
        const st = stada.get(kto!)
        if (st) {
          st.do = now + KROWY_MS
          return
        }
        const od = random() * PI * 2
        stada.set(kto!, {
          do: now + KROWY_MS,
          muczy: now + 1200,
          krowy: Array.from({length: ILE_KROW}, (_, i) => {
            const a = od + (i - 1) * 0.5
            const mesh = s.postaw(`krowa${i}`, () => propShape('krowa', i))
            mesh.scale.setScalar(0.01)
            return {mesh, x: p.x + cos(a) * (5.5 + i), z: p.y + sin(a) * (5.5 + i), kat: a + PI, krok: i}
          })
        })
      },

      bileciki({kto, id}) {
        const b = bileciki.get(kto!)
        if (b) b.do = performance.now() + 7600
        else bileciki.set(kto!, {do: performance.now() + 7600, id: id ?? 0, kartki: []})
      },

      szczeka({kto, id, x, y}) {
        const b = world.buildings.get(id!)
        const p0 = world.players.get(kto!)
        if (!b || !p0) return
        const {turn} = poseOf(b)
        // Wychodzi tą stroną domu, od której stoi gracz
        const [dx, dz] = [p0.x - x, p0.y - y]
        const far = hypot(dx, dz) || 1
        const wyjdz = min(far - 0.5, 0.75)
        const babcia = new Ludzik(
          ktos(id!, {hat: 'brak', glasses: 'babcia', outfit: 'sweter'}),
          x + (dx / far) * wyjdz,
          y + (dz / far) * wyjdz,
          id!,
          turn
        )
        const zeby = s.postaw('szczeka', M.szczeka)
        const dom = {x: babcia.doing.x, z: babcia.doing.z}
        audio.at('drzwi-otworz', x, y)
        let ma = false
        return {
          s: 14,
          step(dt, wiek) {
            const p = world.players.get(kto!)
            const d = babcia.doing
            d.scale = 0.92 * max(0.02, min(1, wiek * 3, (14 - wiek) * 3))
            const idzie = p && wiek < 8
            const [cx, cz] = idzie ? [p.x, p.y] : [dom.x, dom.z]
            const zostalo = hypot(cx - d.x, cz - d.z)
            if (idzie && zostalo < 0.6) {
              d.speed = 0
              babcia.patrz(cx, cz)
              if (!ma) {
                ma = true
                audio.at('smiech', d.x, d.z)
                babcia.actor.gesture('smieje')
              }
            } else if (zostalo > 0.05) babcia.idz(dt, cx, cz, 1.15)
            else if (!idzie) return false
            babcia.rysuj(dt, s)
            zeby.visible = !!p
            // Szczęka czeka przy graczu, a potem idzie do domu nad głową właścicielki i kłapie z radości
            const nad = ma ? {x: d.x, y: babcia.czubek + 0.12, z: d.z} : p ? {x: p.x, y: world.ground(p.x, p.y) + 1, z: p.y} : d
            zeby.position.set(nad.x, nad.y, nad.z)
            zeby.rotation.y = -s.view.stage.turned
            zeby.scale.set(1, 1 + abs(sin(wiek * 11)) * 0.35, 1)
            if (ma) s.mow(`szczeka${kto}`, wiek < 8 ? tr('O, moja!') : tr('Wreszcie zjem sucharka.'), d.x, babcia.czubek + 0.4, d.z)
            return true
          },
          end() {
            s.zdejmij(zeby)
            audio.at('drzwi-zamknij', dom.x, dom.z)
          }
        }
      },

      piskle({kto, x, y}) {
        const ptak = s.postaw('piskle', M.piskle)
        audio.at('szczatki', x, y, {rate: 1.6, volume: 0.3})
        let cwierka = 0.6
        let sypie = true
        return {
          s: 30,
          step(_, wiek) {
            const p = s.view.people.gdzie(kto!)
            ptak.visible = !!p
            if (!p) return
            if (sypie) {
              sypie = false
              s.puffs.burst(p.x, p.czubek, p.z, 12, 1, PIORKA, {size: 0.06, grow: 1, vy: 1.6, fall: 4, life: 0.9})
            }
            const skok = max(0, sin(wiek * 5)) * 0.03
            // Na koniec odlatuje w świat
            const leci = max(0, wiek - 27)
            ptak.position.set(p.x + leci * leci * 0.5, p.czubek - 0.05 + skok + leci * 0.9, p.z)
            ptak.rotation.y = -PI / 2 + p.yaw + sin(wiek * 1.3) * 0.6
            ptak.scale.setScalar(max(0.01, min(1, wiek * 2, (30 - wiek) * 1.2)))
            if (wiek > 1 && wiek < 4.5) s.mow(`piskle${kto}`, tr('Ćwir! Mama?'), p.x, p.czubek + 0.3, p.z)
            if (wiek < cwierka) return
            cwierka = wiek + 1.6 + random() * 3.5
            audio.nagranie('cwir', cwir, p.x, p.z, 0.3)
          },
          end: () => s.zdejmij(ptak)
        }
      },

      dywan({kto, x, y, id}) {
        const b = world.buildings.get(id!)
        const przy = b ? poseOf(b) : {x, z: y, turn: 0}
        const widzowie = Array.from({length: 7}, (_, i) => {
          const bok = i % 2 ? 1 : -1
          const [u, v] = [0.55 + los(id ?? 1, i) * 0.25, 0.75 + floor(i / 2) * 0.34]
          const c = new Ludzik(
            ktos((id ?? 1) * 11 + i, {glasses: i % 3 ? 'brak' : 'sloneczne', outfit: i % 2 ? 'garnitur' : 'muszka'}),
            przy.x + bok * u * cos(przy.turn) + v * sin(przy.turn),
            przy.z - bok * u * sin(przy.turn) + v * cos(przy.turn),
            i + 1,
            przy.turn - bok * (PI / 2)
          )
          return c
        })
        audio.at('oklaski', x, y)
        let blysk = 0.4
        return {
          s: 8,
          step(dt, wiek) {
            const p = world.players.get(kto!)
            widzowie.forEach((w, i) => {
              w.doing.scale = max(0.02, min(1, wiek * 3 - i * 0.15, (8 - wiek) * 3))
              if (p) w.patrz(p.x, p.y)
              w.gest(wiek, 3.6, 'kibicuje')
              w.rysuj(dt, s)
              if (i === floor(wiek / 2.7) * 2)
                s.mow('dywan', tr(BRAWA[floor(wiek / 2.7) % BRAWA.length]!), w.doing.x, w.czubek + 0.25, w.doing.z)
            })
            if (wiek < blysk || wiek > 7) return
            blysk = wiek + 0.35 + random() * 0.5
            const w = widzowie[floor(random() * widzowie.length)]!
            s.puffs.add(w.doing.x, w.czubek - 0.1, w.doing.z, {kind: 'iskra', color: '#ffffff', size: 0.4, grow: 0.3, life: 0.16})
            audio.at('aparat', w.doing.x, w.doing.z, {volume: 0.35})
          }
        }
      }
    }
  }
}
