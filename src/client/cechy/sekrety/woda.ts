import {Vector3} from 'three'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import {odSciany} from '../../../shared/sekrety/miejsca.ts'
import {Przejazd} from '../../../shared/sekrety/zjawa.ts'
import {audio} from '../../audio/audio.ts'
import {nextId, party, play} from '../../party.ts'
import {WATER_LEVEL} from '../../render/water.ts'
import {act, type Prompt, toast, ui} from '../../state.ts'
import {world} from '../../world.ts'
import {kran} from '../zabawki.ts'
import * as M from './modele.ts'
import {type NowyDzial, type Pokaz, type Scena, type Dziw} from './pomoc.ts'

const {abs, sin, cos, PI, max, min, random, floor} = Math
const punkt = new Vector3()
const WODA = ['#8fd4f0', '#d8f3ff', '#6cc7f0'] as const
const ZLOTO = ['#ffd34a', '#ffe88a', '#f2b01e'] as const

/** Z takiej odległości widać potwora na zdjęciu; serwer liczy tak samo */
const POTWOR_WIDAC = 15
/** Dalej niż tyle od ściany syrena z lwią głową już nie dopluje */
const LWIORYBKA = 8

export const woda: NowyDzial = s => {
  /** Gdzie teraz pływa potwór; null = śpi na dnie */
  let potwor: {x: number; y: number; widac: boolean} | null = null
  let lwiorybka: {x: number; y: number} | null = null
  let szukaj = 0
  let pstryk = 0

  /** Zdjęcie spoza albumu: wywołuje się tak samo, tylko nie ma na nie miejsca na stronie */
  async function pstryknij(na: {x: number; y: number; size: number}, podpis: string, rozmaz: boolean): Promise<void> {
    if (performance.now() - pstryk < 1500) return
    pstryk = performance.now()
    const picture = play.widok(na)
    audio.play('aparat')
    void act({t: 'pozowanie'})
    party.photo = {id: nextId(), stamp: null, podpis, picture: rozmaz ? await rozmazane(picture) : picture, page: false}
  }

  return {
    update(f) {
      if (f.now < szukaj) return
      szukaj = f.now + 700
      lwiorybka = null
      for (const b of world.buildings.values())
        if (b.type === 'merlion' && !b.budowa && odSciany(b, s.self.x, s.self.y) < LWIORYBKA) lwiorybka = {x: b.x + 1, y: b.y + 1}
    },

    offers() {
      const out: Prompt[] = []
      if (!ui.me || ui.me.auto !== null) return out
      const p = potwor
      if (p?.widac && s.daleko(p.x, p.y) < POTWOR_WIDAC)
        out.push({
          id: 'zdjecie:potwor',
          icon: 'aparat',
          text: tr('Zdjęcie: {co}', {co: tr('to coś w jeziorze')}),
          run: () => void pstryknij({x: p.x, y: p.y, size: 3.4}, tr('Potwór? Wyszedł rozmazany'), true)
        })
      const l = lwiorybka
      if (l && ui.me.riding === null)
        out.push({
          id: 'zdjecie:lwiorybka',
          icon: 'aparat',
          text: tr('Zdjęcie: {co}', {co: tr('Plująca Lwiorybka')}),
          run: () => void pstryknij({x: l.x, y: l.y, size: 5}, tr('Plująca Lwiorybka'), false)
        })
      return out
    },

    pokazy: {
      zyczenie({kto, x, y}) {
        const rybka = s.postaw('zlota-rybka', M.zlotaRybka)
        audio.at('dzwonek-sklepu', x, y, {rate: 1.2})
        audio.at('kasa', x, y, {delay: 900})
        let moneta = false
        return {
          s: 4,
          step(_, wiek) {
            const p = s.view.people.gdzie(kto!)
            const [px, h, pz] = p ? [p.x, p.czubek, p.z] : [x, world.ground(x, y) + 0.7, y]
            // Robi jedno kółko nad głową, zostawia monetę i wraca do wody
            const a = wiek * 2.4
            rybka.position.set(px + cos(a) * 0.42, h + 0.25 + sin(wiek * 5) * 0.06, pz + sin(a) * 0.42)
            rybka.rotation.y = -a - PI / 2
            rybka.scale.setScalar(max(0.01, min(1, wiek * 4, (4 - wiek) * 3)))
            if (random() < 0.5)
              s.puffs.add(rybka.position.x, rybka.position.y, rybka.position.z, {
                kind: 'iskra',
                color: '#ffe88a',
                size: 0.09,
                vy: 0.3,
                life: 0.6
              })
            if (moneta || wiek < 0.9) return
            moneta = true
            s.view.floats.add(px, h + 0.4, pz, tr('+1 zł'), 'zarobek', {life: 2.2, rise: 0.8})
            s.puffs.burst(px, h + 0.3, pz, 10, 0.9, ZLOTO, {size: 0.08, grow: 1, vy: 2, fall: 5, life: 1})
          },
          end: () => s.zdejmij(rybka)
        }
      },

      list({kto, x, y, text}) {
        const kartka = s.postaw('list', M.list)
        const tresc = text ? say(text) : ''
        audio.at('zbierz', x, y)
        if (kto === ui.me?.id && tresc) toast(tresc)
        return {
          s: 8,
          step(_, wiek) {
            const p = s.view.people.gdzie(kto!)
            const [px, h, pz] = p ? [p.x, p.czubek, p.z] : [x, world.ground(x, y) + 0.7, y]
            kartka.position.set(px, h + 0.16 + sin(wiek * 2.2) * 0.02, pz)
            kartka.rotation.y = s.view.stage.turned + sin(wiek) * 0.3
            kartka.scale.setScalar(max(0.01, min(1, wiek * 4, (8 - wiek) * 4)))
            s.mow(`list${kto}`, tresc, px, h + 0.42, pz)
          },
          end: () => s.zdejmij(kartka)
        }
      },

      bilet87({kto, id, x, y}) {
        const bilet = s.postaw('bilet87', M.bilet87)
        audio.at('pieczatka', x, y)
        return {
          s: 7,
          step(_, wiek) {
            const at = s.view.trains.spot(id!, 1.2)
            bilet.visible = at !== null
            if (!at) return
            const h = at.z + s.view.trains.roof(id!)
            bilet.position.set(at.x, h + 0.22 + sin(wiek * 2) * 0.02, at.y)
            bilet.rotation.y = s.view.stage.turned + sin(wiek * 1.4) * 0.4
            bilet.scale.setScalar(1.3 * max(0.01, min(1, wiek * 4, (7 - wiek) * 4)))
            s.mow(
              `bilet${kto}`,
              wiek < 3 ? tr('Bilet z 1987 roku? Niemożliwe.') : tr('Hm. Ważny do odwołania. Nikt nie odwołał.'),
              at.x,
              h + 0.6,
              at.y
            )
          },
          end: () => s.zdejmij(bilet)
        }
      },

      lodowka: e =>
        plynie(s, e, 'lodowka', M.lodowka, (wiek, mesh) => {
          mesh.rotation.x = sin(wiek * 1.7) * 0.09
          mesh.rotation.z = sin(wiek * 1.2 + 1) * 0.07
          if (random() < 0.006) audio.at('kaczka', mesh.position.x, mesh.position.z)
        }),

      potwor(e) {
        const droga = new Przejazd({x: e.x, y: e.y, dirs: e.zjawa!.dirs})
        const [glowa, garby] = [
          s.postaw('potwor-glowa', M.potworGlowa),
          [0, 1, 2].map(i => s.postaw(`potwor-garb${i}`, () => M.potworGarb(i)))
        ]
        const {od, v} = e.zjawa!
        const ODSTEP = 0.62
        const pluska = kran(5, () =>
          s.puffs.add(glowa.position.x, WATER_LEVEL + 0.05, glowa.position.z, {color: '#e8f6ff', size: 0.1, grow: 2, life: 0.9, vy: 0.15})
        )
        return {
          s: Infinity,
          step(dt, _, f) {
            const d = ((f.time - od) / 1000) * v
            if (d > droga.long) return false
            const brzeg = min(1, d * 0.6, (droga.long - d) * 0.6)
            const at = droga.w(d)[0]!
            // Poza ekranem nie ma czego fotografować, a na dnie tym bardziej
            punkt.set(at.x, WATER_LEVEL + 0.4, at.y).project(f.stage.camera)
            potwor = {x: at.x, y: at.y, widac: brzeg > 0.5 && abs(punkt.x) < 0.95 && abs(punkt.y) < 0.9}
            // Cały czas trochę nurkuje, więc nikt nie jest pewien, co widział
            const zanurz = (q: number): number => -0.06 + sin(f.now / 900 + q) * 0.05 - (1 - brzeg) * 1.1
            glowa.position.set(at.x, WATER_LEVEL + zanurz(0), at.y)
            glowa.rotation.y = obroc(glowa.rotation.y, -at.angle, dt)
            glowa.rotation.z = sin(f.now / 1300) * 0.06
            garby.forEach((g, i) => {
              const b = droga.w(max(0, d - ODSTEP * (i + 1)))[0]!
              g.position.set(b.x, WATER_LEVEL + zanurz(-(i + 1) * 0.9) - 0.03, b.y)
              g.rotation.y = obroc(g.rotation.y, -b.angle, dt)
            })
            pluska(dt)
            return true
          },
          end() {
            potwor = null
            for (const m of [glowa, ...garby]) s.zdejmij(m)
          }
        }
      }
    }
  }
}

const obroc = (jest: number, cel: number, dt: number): number => {
  const roznica = ((((cel - jest) % (PI * 2)) + PI * 3) % (PI * 2)) - PI
  return jest + roznica * min(1, dt * 3)
}

/** Coś, co płynie z prądem według drogi z serwera */
function plynie(
  s: Scena,
  e: Dziw,
  klucz: string,
  model: () => ReturnType<typeof M.lodowka>,
  rusz: (wiek: number, mesh: ReturnType<Scena['postaw']>) => void
): Pokaz {
  const droga = new Przejazd({x: e.x, y: e.y, dirs: e.zjawa!.dirs})
  const {od, v} = e.zjawa!
  const mesh = s.postaw(klucz, model)
  const fala = kran(4, () =>
    s.puffs.add(mesh.position.x, WATER_LEVEL + 0.04, mesh.position.z, {
      color: WODA[floor(random() * 3)]!,
      size: 0.08,
      grow: 2,
      life: 0.8,
      vy: 0.1
    })
  )
  return {
    s: Infinity,
    step(dt, wiek, f) {
      const d = ((f.time - od) / 1000) * v
      if (d > droga.long) return false
      const at = droga.w(d)[0]!
      const brzeg = min(1, d * 1.2, (droga.long - d) * 1.2)
      mesh.position.set(at.x, WATER_LEVEL - 0.05 + sin(wiek * 1.5) * 0.02 - (1 - brzeg) * 0.5, at.y)
      // Obraca się powoli, jak to lodówka
      mesh.rotation.y = -at.angle + sin(wiek * 0.35) * 0.7
      rusz(wiek, mesh)
      fala(dt)
      return true
    },
    end: () => s.zdejmij(mesh)
  }
}

/** Każde zdjęcie potwora wygląda tak samo: nieostre, ciemnawe i trochę poruszone */
async function rozmazane(picture: string): Promise<string> {
  const img = new Image()
  img.src = picture
  try {
    await img.decode()
  } catch {
    return picture
  }
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const ctx = canvas.getContext('2d')!
  const [w, h] = [img.width, img.height]
  // Poruszone: ten sam kadr kilka razy, za każdym razem trochę obok. Bez `filter`, bo nie każdy telefon go ma.
  const mala = document.createElement('canvas')
  mala.width = max(1, floor(w / 14))
  mala.height = max(1, floor(h / 14))
  mala.getContext('2d')!.drawImage(img, 0, 0, mala.width, mala.height)
  ctx.imageSmoothingEnabled = true
  for (let i = 0; i < 7; i++) {
    ctx.globalAlpha = 1 / (i + 1)
    ctx.drawImage(mala, (i - 3) * w * 0.012 - w * 0.03, (i - 3) * h * 0.006 - h * 0.03, w * 1.06, h * 1.06)
  }
  ctx.globalAlpha = 0.18
  ctx.fillStyle = '#20301f'
  ctx.fillRect(0, 0, w, h)
  return canvas.toDataURL('image/jpeg', 0.7)
}
