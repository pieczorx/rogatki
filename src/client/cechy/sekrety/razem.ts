import {tr} from '../../../shared/i18n/tlumacz.ts'
import {PERSON_TALL} from '../../../shared/skala.ts'
import {audio} from '../../audio/audio.ts'
import {itemShape} from '../../render/models/rzeczy.ts'
import {world} from '../../world.ts'
import {dyskoteka, kran} from '../zabawki.ts'
import {gitara} from './dzwieki.ts'
import * as M from './modele.ts'
import {type NowyDzial, plynnie} from './pomoc.ts'

const {sin, cos, PI, max, min, hypot, random, floor} = Math
const TECZA = ['#e2453c', '#ffc83d', '#45a772', '#3f9fc7', '#ef8f9f', '#8c4fc0'] as const
const PRZY_OGNIU = [
  'Znacie coś o kolei?',
  'To jest na trzy akordy. Znam dwa.',
  'Jeszcze jedna i śpimy!',
  'Ta struna zawsze tak miała.'
] as const

export const razem: NowyDzial = s => {
  /** Kto gra przy którym ognisku: ten sam, dopóki siedzi */
  const grajkowie = new Map<number, number>()

  return {
    pokazy: {
      gitara({id, x, y}) {
        const o = world.ozdoby.get(id!)
        const [ox, oy] = [o?.x ?? x, o?.y ?? y]
        const przy = [...world.players.values()].filter(w => w.info.riding === null && hypot(w.x - ox, w.y - oy) < 4)
        const gra =
          przy.find(w => w.info.id === grajkowie.get(id!)) ??
          przy.toSorted((a, b) => hypot(a.x - ox, a.y - oy) - hypot(b.x - ox, b.y - oy))[0]
        if (!gra) return
        grajkowie.set(id!, gra.info.id)
        const mesh = s.postaw('gitara', M.gitara)
        audio.nagranie('gitara', gitara, ox, oy, 0.7)
        const nuty = kran(1.6, () => s.nuty.dodaj(mesh.position.x, mesh.position.y + 0.25, mesh.position.z, 0.3, 0.8))
        const spiewa = floor(random() * PRZY_OGNIU.length)
        const iskry = kran(5, () =>
          s.puffs.add(ox + (random() - 0.5) * 0.3, world.ground(ox, oy) + 0.35, oy + (random() - 0.5) * 0.3, {
            kind: 'iskra',
            color: '#ffb04a',
            size: 0.06,
            vy: 1.3,
            life: 1
          })
        )
        return {
          // Serwer przypomina co osiem sekund, więc gitara nie znika między zwrotkami
          s: 8.6,
          step(dt, wiek) {
            const p = s.view.people.gdzie(gra.info.id)
            mesh.visible = !!p
            if (!p) return
            const h = (p.czubek - p.y) * 0.42
            mesh.position.set(p.x + sin(p.yaw) * 0.15, p.y + h, p.z + cos(p.yaw) * 0.15)
            mesh.rotation.set(0, p.yaw, 0.42 + sin(wiek * 8) * 0.03)
            nuty(dt)
            iskry(dt)
            if (wiek < 3.4) s.mow(`gitara${id}`, tr(PRZY_OGNIU[spiewa]!), p.x, p.czubek + 0.3, p.z)
          },
          end: () => s.zdejmij(mesh)
        }
      },

      serduszka({kto, kto2}) {
        const leca = kran(16, () => {
          for (const [a, b] of [
            [kto!, kto2!],
            [kto2!, kto!]
          ] as const) {
            const [p, q] = [s.view.people.gdzie(a), s.view.people.gdzie(b)]
            const w = world.players.get(a)
            const x = p?.x ?? w?.x
            const z = p?.z ?? w?.y
            if (x === undefined || z === undefined) continue
            const h = p ? p.czubek : world.ground(x, z) + 1
            // Trochę w stronę drugiego pociągu, żeby było wiadomo, do kogo
            const [qx, qz] = [q?.x ?? x, q?.z ?? z]
            const far = hypot(qx - x, qz - z) || 1
            const k = random() * 0.6
            s.serca.dodaj(x + ((qx - x) / far) * k, h + 0.1, z + ((qz - z) / far) * k, 0.25, 0.9 + random() * 0.7)
          }
        })
        audio.at('dzwonek-sklepu', s.self.x, s.self.y, {rate: 1.4, volume: 0.6})
        return {s: 3.5, step: dt => leca(dt)}
      },

      dyskoteka({x, y}) {
        const kula = s.postaw('kula-disco', () => itemShape('kula-disco'))
        const sznur = s.postaw('sznur', M.sznur)
        const gra = audio.disco(x, y)
        const h = world.ground(x, y)
        const DLUGO = 25
        const iskry = kran(26, () => {
          const a = random() * PI * 2
          const r = 0.4 + random() * 2.6
          s.puffs.add(x + cos(a) * r, h + 0.2 + random() * 1.2, y + sin(a) * r, {
            kind: 'iskra',
            color: TECZA[floor(random() * 6)]!,
            size: 0.13,
            vy: 0.5,
            life: 0.6
          })
        })
        let walnela = false
        return {
          s: DLUGO,
          step(dt, wiek) {
            // Spada z nieba na sznurze, zatrzymuje się nad głowami i jeszcze chwilę się buja
            const spadek = plynnie(wiek / 1.1)
            const nad = h + PERSON_TALL + 0.75 + (1 - spadek) * 9 + plynnie((wiek - DLUGO + 1.2) / 1.2) * 9
            const buja = sin(wiek * 3) * 0.12 * max(0, 1 - wiek / 7)
            kula.position.set(x + buja, nad, y)
            kula.rotation.y = wiek * 1.7
            kula.scale.setScalar(1.25)
            sznur.position.set(x + buja, nad + 0.45, y)
            if (!walnela && wiek > 1) {
              walnela = true
              audio.at('fajerwerk', x, y, {volume: 0.5})
              s.puffs.burst(x, nad, y, 40, 2.6, TECZA, {size: 0.09, grow: 1, vy: 1, fall: 4, life: 1.6})
            }
            if (wiek > 0.9) dyskoteka({x, y}, wiek, 2.6)
            if (wiek > 1) iskry(dt)
            if (wiek > 1.2 && wiek < 4) s.mow('dyskoteka', tr('Kto to powiesił?'), x, nad + 0.6, y)
            gra.set({x, y})
          },
          end() {
            gra.stop(600)
            s.zdejmij(kula)
            s.zdejmij(sznur)
          }
        }
      },

      czapki({x, y}) {
        const transparent = s.postaw(`zlot-${tr('ZLOT')}`, () => M.transparent(tr('ZLOT')))
        const h = world.ground(x, y)
        audio.at('oklaski', x, y)
        s.puffs.burst(x, h + 1, y, 50, 2.5, TECZA, {size: 0.09, grow: 1, vy: 4.4, fall: 5, life: 2})
        return {
          s: 14,
          step(_, wiek) {
            const k = min(1, wiek * 3, (14 - wiek) * 3)
            transparent.position.set(x, h + 1.25 + sin(wiek * 1.8) * 0.03, y)
            transparent.rotation.set(0, -s.view.stage.turned, sin(wiek * 2.3) * 0.03)
            transparent.scale.setScalar(max(0.01, k))
          },
          end: () => s.zdejmij(transparent)
        }
      }
    }
  }
}
