import {InstancedMesh, Matrix4, type Mesh, Quaternion, Vector3} from 'three'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {jest} from '../../../shared/sekrety/daty.ts'
import {wzdluzPeronu} from '../../../shared/sekrety/miejsca.ts'
import {Przejazd} from '../../../shared/sekrety/zjawa.ts'
import {audio} from '../../audio/audio.ts'
import type {Frame} from '../../render/diorama.ts'
import {WORLD} from '../../render/kit.ts'
import {levelAt} from '../../render/line.ts'
import {lamps} from '../../render/lamps.ts'
import {RAIL_LEVEL} from '../../render/tracks.ts'
import {WHEEL_Z} from '../../render/vehicles/parts.ts'
import type {Animal} from '../../render/wildlife.ts'
import {Cast as Menazeria} from '../../render/wildlife.ts'
import {BODIES} from '../../render/models/zwierzeta.ts'
import {ui} from '../../state.ts'
import {world} from '../../world.ts'
import {dzwoneczki} from './dzwieki.ts'
import * as M from './modele.ts'
import {ktos, Ludzik, type NowyDzial, wyglad} from './pomoc.ts'
import {czolo, osieOf} from './wagony.ts'

const {sin, cos, PI, max, min, hypot, atan2, random, floor} = Math
const WODA = ['#8fd4f0', '#d8f3ff', '#6cc7f0'] as const
const PACZKOW = 420
/** W takim promieniu od gracza pociągi mają pączki i torty; dalej i tak ich nie widać */
const BLISKO = 24

/** Mówią raz w roku, więc mówią to, co najważniejsze */
const MOWA: Readonly<Record<string, readonly string[]>> = {
  krowa: ['Trawa. Codziennie trawa.', 'Mleko? Trzeba było zapytać.'],
  owca: ['Ten sweter wygląda znajomo.', 'Policzyłeś nas kiedyś do końca?'],
  kaczka: ['Chleb? Poproszę z masłem.', 'Kwa. To znaczy: dobry wieczór.'],
  sarna: ['Pociąg o 22:14 znów miał dwie minuty.', 'Te światła nocą to przesada.'],
  lis: ['Kura? Nie znam żadnej kury.', 'Jestem tu tylko przejazdem.'],
  zajac: ['Nie mam czasu. Nigdy nie mam.', 'Nie chowam pisanek. To inny dział.'],
  dzik: ['Kto zamknął śmietnik? Poważnie pytam.', 'Ładny trawnik. Był.'],
  jez: ['Jabłek nie noszę. To plotka.', 'Obudźcie mnie w kwietniu.'],
  koza: ['Zjadłam obrus. Było smacznie.', 'Płot? Jaki płot?'],
  jelen: ['To nie wieszak. Proszę nic nie wieszać.', 'Zdjęcie poproszę z lewej strony.'],
  bobr: ['Tama będzie na wtorek. Może.', 'Kto podłożył podkład kolejowy? Pyszny.'],
  zaba: ['Książę? Nie, dziękuję. Mam staw.', 'Kum. Przepraszam, nawyk.'],
  wilk: ['Babcia Czerwonego Kapturka piecze lepiej, niż myślisz.', 'Wyję tylko do refrenu.'],
  niedzwiedz: ['Obudziłeś mnie. Jest grudzień.', 'Miód jest mój. Reszta do uzgodnienia.'],
  renifer: ['Dzisiaj mam dyżur. Nie przeszkadzać.', 'Na saniach nie ma pasów. Trzymaj się.'],
  kon: ['Kiedyś to ja byłem lokomotywą.', 'Jeden koń mechaniczny. Do usług.'],
  pingwin: ['Nie, nie jestem kelnerem.', 'Ciepło dziś. Minus dwadzieścia.'],
  lawica: ['Karp? Nie znamy. Nic nie widzieliśmy.', 'Bul. To znaczy: wszystkiego dobrego.'],
  bocian: ['Powinienem być w Afryce. Spóźniłem się na klucz.', 'Dzieci? Ja tylko lubię kominy.']
}
const OGOLNE = ['Wesołych świąt. Masz coś do jedzenia?', 'Mówię raz w roku i już żałuję.', 'Ciii. To tylko do północy.'] as const

export const daty: NowyDzial = s => {
  const paczki = new InstancedMesh(
    s.ksztalt('paczek-kolo', () => M.paczek(1)),
    WORLD,
    PACZKOW
  )
  paczki.frustumCulled = false
  paczki.count = 0
  paczki.visible = false
  s.scene.add(paczki)
  const torty = new Map<number, Mesh>()
  const koty = new Map<number, {mesh: Mesh; ogon: Mesh}>()
  const menazeria = new Menazeria(s.scene)
  const m = new Matrix4()
  const [at, rozmiar] = [new Vector3(), new Vector3()]
  const q = new Quaternion()
  const [W_BOK, W_PRZOD] = [new Vector3(1, 0, 0), new Vector3(0, 0, 1)]
  const lukremDoNas = new Quaternion().setFromAxisAngle(W_BOK, PI / 2)
  const lukremOdNas = new Quaternion().setFromAxisAngle(W_BOK, -PI / 2)
  let szukaj = 0
  let pociagi: number[] = []
  let gadaja: {kto: Animal; co: string; klucz: string}[] = []
  let gadajaDo = 0

  // --- Tłusty czwartek ---
  function lukier(): void {
    let ile = 0
    for (const id of pociagi) {
      const road = s.view.trains.car(id)?.road ?? 0
      for (const c of s.view.trains.czlony(id)) {
        if (!c.visible || !c.model.baked || c.far > 26) continue
        for (const o of osieOf(c.model.baked))
          for (const bok of [-1, 1]) {
            if (ile >= PACZKOW) break
            // Lukrem na zewnątrz, trochę większy od koła, żeby je schował
            q.setFromAxisAngle(W_PRZOD, -road / o.r).multiply(bok > 0 ? lukremDoNas : lukremOdNas)
            m.compose(at.set(o.x, o.r, bok * (WHEEL_Z - o.r * 0.1)), q, rozmiar.setScalar(o.r * 1.16)).premultiply(c.matrix)
            paczki.setMatrixAt(ile++, m)
          }
      }
    }
    paczki.count = ile
    paczki.visible = ile > 0
    paczki.instanceMatrix.needsUpdate = true
  }

  // --- Urodziny gry ---
  function tort(f: Frame): void {
    for (const id of pociagi) {
      const c = s.view.trains.czlony(id)[0]
      let t = torty.get(id)
      if (!c?.visible || !c.model.baked) {
        if (t) t.visible = false
        continue
      }
      if (!t) {
        torty.set(id, (t = s.postaw('tort', M.tort)))
        t.matrixAutoUpdate = false
      }
      t.visible = true
      t.matrix.makeTranslation(0, czolo(c.model.baked).dach - 0.01, 0).premultiply(c.matrix)
      t.matrixWorldNeedsUpdate = true
      const e = t.matrix.elements
      lamps.flash({x: e[12]!, z: e[14]!, y: e[13]! + 0.3, r: 1.4, color: '#ffcf7a', power: 0.7 + sin(f.now / 90 + id) * 0.15, own: true})
    }
  }

  // --- Piątek trzynastego ---
  function kot(f: Frame): void {
    for (const [id, k] of koty) {
      const st = world.stations.get(id)
      if (!st) continue
      // Tam i z powrotem po peronie, a na końcach siada i patrzy
      const faza = ((f.time / 1000 + id * 3.7) % 24) / 24
      const u = faza < 0.38 ? -1 + (faza / 0.38) * 2 : faza < 0.5 ? 1 : faza < 0.88 ? 1 - ((faza - 0.5) / 0.38) * 2 : -1
      const [a, b] = [wzdluzPeronu(st, u, 0.17), wzdluzPeronu(st, u + 0.01, 0.17)]
      const idzie = faza < 0.38 || (faza >= 0.5 && faza < 0.88)
      const wtyl = faza >= 0.5
      const kat = atan2(b.y - a.y, b.x - a.x) + (wtyl ? PI : 0)
      const krok = f.now / 110
      k.mesh.position.set(a.x, world.ground(a.x, a.y) + (idzie ? Math.abs(sin(krok)) * 0.012 : -0.01), a.y)
      const cel = idzie ? -kat : atan2(s.self.x - a.x, s.self.y - a.y) - PI / 2
      const o = ((((cel - k.mesh.rotation.y) % (PI * 2)) + PI * 3) % (PI * 2)) - PI
      k.mesh.rotation.y += o * min(1, f.dt * 5)
      k.mesh.rotation.z = idzie ? 0 : 0.22
      k.ogon.rotation.x = sin(f.now / 420) * 0.4
      if (!idzie && faza < 0.5 && s.daleko(a.x, a.y) < 5)
        s.mow(`kot${id}`, tr('Miau. Pech ma dziś wolne.'), a.x, k.mesh.position.y + 0.55, a.y)
    }
  }

  // --- Wigilia ---
  function wigilia(f: Frame): void {
    if (f.now > gadajaDo) {
      gadajaDo = f.now + 5200
      const {x, y} = s.self
      gadaja = s.view.wildlife
        .near(x, y, 7)
        .toSorted((a, b) => hypot(a.x - x, a.y - y) - hypot(b.x - x, b.y - y))
        .filter((a, i, all) => all.findIndex(o => hypot(o.x - a.x, o.y - a.y) < 1.4) === i)
        .slice(0, 2)
        .map((kto, i) => {
          const lista = MOWA[kto.kind] ?? OGOLNE
          const ktory = floor(random() * (lista.length + 1))
          return {kto, co: tr(lista[ktory] ?? OGOLNE[floor(random() * OGOLNE.length)]!), klucz: `wigilia${i}`}
        })
      if (gadaja.length) s.odkryj('wigilia')
    }
    if (f.now > gadajaDo - 900) return
    for (const g of gadaja) s.mow(g.klucz, g.co, g.kto.x, world.ground(g.kto.x, g.kto.y) + 0.75, g.kto.y)
  }

  return {
    update(f) {
      if (f.now > szukaj) {
        szukaj = f.now + 800
        const [lukrowane, urodziny, pech] = [jest('paczki', f.time), jest('urodziny', f.time), jest('trzynasty', f.time)]
        pociagi =
          lukrowane || urodziny ? s.view.trains.near(s.self.x, s.self.y, BLISKO).filter(id => world.trains.get(id)?.layer === 'rail') : []
        for (const [id, t] of torty)
          if (!urodziny || !pociagi.includes(id)) {
            s.zdejmij(t)
            torty.delete(id)
          }
        for (const st of world.stations.values()) {
          const ma = pech && s.daleko(st.x, st.y) < 26 && st.layer !== 'woda'
          const k = koty.get(st.id)
          if (ma && !k) {
            const mesh = s.postaw('kot', M.kot)
            mesh.scale.setScalar(0.62)
            const ogon = s.postaw('kot-ogon', M.kotOgon)
            ogon.position.set(-0.12, 0.13, 0)
            mesh.add(ogon)
            koty.set(st.id, {mesh, ogon})
          } else if (!ma && k) {
            s.zdejmij(k.mesh)
            koty.delete(st.id)
          }
        }
        for (const [id, k] of koty)
          if (!world.stations.has(id)) {
            s.zdejmij(k.mesh)
            koty.delete(id)
          }
      }
      menazeria.begin()
      if (jest('paczki', f.time)) lukier()
      else if (paczki.visible) paczki.visible = false
      if (jest('urodziny', f.time)) tort(f)
      if (koty.size) kot(f)
      if (jest('wigilia', f.time)) wigilia(f)
      else gadaja = []
    },

    /** Woda rzucona przez gracza: leci łukiem i chlusta */
    effect(e) {
      if (e.t !== 'rzut' || e.what !== 'woda') return
      const h0 = world.ground(e.x, e.y) + 0.45
      const h1 = world.ground(e.tx, e.ty) + (e.hit === null ? 0.05 : 0.45)
      const LOT = 0.7
      for (let i = 0; i < 46; i++) {
        const [dx, dz] = [(random() - 0.5) * 0.5, (random() - 0.5) * 0.5]
        const t = LOT * (0.85 + random() * 0.3)
        s.puffs.add(e.x, h0, e.y, {
          color: WODA[floor(random() * 3)]!,
          size: 0.13,
          grow: 1.2,
          vx: (e.tx - e.x + dx) / t,
          vz: (e.ty - e.y + dz) / t,
          vy: (h1 - h0) / t + 3 * t,
          fall: 6,
          life: t,
          drift: 0
        })
      }
      audio.at('rzut', e.x, e.y)
      setTimeout(() => chlust(e.tx, e.ty, e.hit ?? null), LOT * 1000)
    },

    pokazy: {
      /** Ktoś z wiadrem podbiega, chlusta i ucieka */
      dyngus({kto, x, y}) {
        const a = random() * PI * 2
        const lobuz = new Ludzik(ktos(floor(random() * 900), {hat: 'bejsbolowka', outfit: 'pizama'}), x + cos(a) * 5, y + sin(a) * 5, 5)
        const wiadro = s.postaw('wiadro', M.wiadro)
        let chlusnal = 0
        return {
          s: 9,
          step(dt, wiek) {
            const p = world.players.get(kto!)
            const d = lobuz.doing
            d.scale = 0.9 * max(0.02, min(1, wiek * 4, (9 - wiek) * 4))
            if (!chlusnal && p) {
              const blisko = hypot(p.x - d.x, p.y - d.z)
              if (blisko > 0.95) lobuz.idz(dt, p.x, p.y, 3.4)
              if (blisko < 1.05 || wiek > 5) {
                chlusnal = wiek || 0.01
                lobuz.actor.toss()
                d.speed = 0
                audio.at('rzut', d.x, d.z)
                for (let i = 0; i < 26; i++)
                  s.puffs.add(d.x, d.y + 0.5, d.z, {
                    color: WODA[floor(random() * 3)]!,
                    size: 0.14,
                    grow: 1.3,
                    vx: (p.x - d.x) * 2.6 + (random() - 0.5) * 0.9,
                    vz: (p.y - d.z) * 2.6 + (random() - 0.5) * 0.9,
                    vy: 1.1 + random() * 0.6,
                    fall: 6,
                    life: 0.42,
                    drift: 0
                  })
                setTimeout(() => chlust(p.x, p.y, kto!), 330)
              }
            } else if (chlusnal && wiek > chlusnal + 1.5) lobuz.idz(dt, d.x + cos(a) * 3, d.z + sin(a) * 3, 3.6)
            lobuz.rysuj(dt, s)
            wiadro.position.set(d.x + sin(lobuz.actor.yaw) * 0.13, d.y + 0.12, d.z + cos(lobuz.actor.yaw) * 0.13)
            wiadro.rotation.set(chlusnal && wiek < chlusnal + 0.8 ? 1.5 : 0.1, lobuz.actor.yaw, 0)
            wiadro.scale.setScalar(d.scale * 0.75)
            if (chlusnal && wiek < chlusnal + 2.6) s.mow(`dyngus${kto}`, tr('Mokrego poniedziałku!'), d.x, lobuz.czubek + 0.3, d.z)
          },
          end: () => s.zdejmij(wiadro)
        }
      },

      mikolajki(e) {
        const droga = new Przejazd({x: e.x, y: e.y, dirs: e.zjawa!.dirs})
        const {od, v} = e.zjawa!
        const mesh = s.postaw('sanie', M.sanie)
        const mikolaj = new Ludzik(wyglad('borsuk', 'mikolaj', 'ponczo', 'babcia', 2), e.x, e.y, 7)
        const b = BODIES.renifer
        let dzwoni = 0
        let hej = false
        return {
          s: Infinity,
          step(dt, wiek, f) {
            const dist = ((f.time - od) / 1000) * v
            if (dist > droga.long) return false
            const [przod, srodek, tyl] = droga.w(dist, 3, 0.85)
            const brzeg = max(0.01, min(1, dist * 0.8, (droga.long - dist) * 0.8))
            const p = tyl ?? srodek ?? przod!
            const h = levelAt(p.x, p.y, p.angle) + RAIL_LEVEL
            mesh.position.set(p.x, h + sin(wiek * 7) * 0.012, p.y)
            mesh.rotation.set(0, -p.angle, sin(wiek * 5) * 0.02)
            mesh.scale.setScalar(brzeg)
            const [c, d] = [cos(p.angle), sin(p.angle)]
            const o = mikolaj.doing
            Object.assign(o, {
              x: p.x - c * 0.05,
              y: h + 0.16,
              z: p.y - d * 0.05,
              yaw: PI / 2 - p.angle,
              seat: 'siedzi',
              scale: 0.95 * brzeg
            })
            mikolaj.gest(wiek, 5, 'macha')
            mikolaj.rysuj(dt, s)
            // Dwa renifery w parze, po jednym nad każdą szyną
            const r = przod!
            const hr = levelAt(r.x, r.y, r.angle) + RAIL_LEVEL - 0.03
            const beat = wiek * 13
            for (const bok of [-1, 1]) {
              const faza = beat + bok
              menazeria
                .at(
                  r.x - sin(r.angle) * bok * 0.17,
                  hr + Math.abs(sin(faza * 0.5)) * 0.07,
                  r.y + cos(r.angle) * bok * 0.17,
                  -r.angle,
                  0.85 * brzeg,
                  sin(faza) * 0.07
                )
                .part('renifer')
                .part('reniferGlowa', b.neck[0], b.neck[1], 0, 0, sin(faza) * 0.08)
              for (let i = 0; i < 4; i++)
                menazeria.part(
                  'reniferNoga',
                  i < 2 ? b.long * 0.62 : -b.long * 0.62,
                  b.legs,
                  (i % 2 ? 1 : -1) * b.wide * 0.6,
                  0,
                  sin(faza + (i === 0 || i === 3 ? 0 : 3.14)) * 0.75
                )
            }
            menazeria.end()
            lamps.flash({
              x: r.x + cos(r.angle) * 0.5,
              z: r.y + sin(r.angle) * 0.5,
              y: hr + 0.5,
              r: 1.6,
              color: '#ff5a4a',
              power: 1.2,
              own: true
            })
            if (random() < dt * 26)
              s.puffs.add(p.x - c * 0.5, h + 0.1, p.y - d * 0.5, {
                kind: 'platek',
                color: '#ffffff',
                size: 0.09,
                vy: 0.6,
                vx: (random() - 0.5) * 0.8,
                vz: (random() - 0.5) * 0.8,
                fall: 1.2,
                life: 1.4
              })
            if (wiek > dzwoni) {
              dzwoni = wiek + 1.95
              audio.nagranie('dzwoneczki', dzwoneczki, p.x, p.y, 0.35)
            }
            if (!hej && s.daleko(p.x, p.y) < 7) hej = true
            if (hej) s.mow(`sanie${e.id}`, tr('Przepraszam, skracam sobie drogę!'), p.x, h + 1.2, p.y)
            return true
          },
          end() {
            s.zdejmij(mesh)
            menazeria.begin()
            menazeria.end()
          }
        }
      }
    }
  }

  function chlust(x: number, y: number, kto: number | null): void {
    const h = world.ground(x, y)
    s.puffs.burst(x, h + (kto === null ? 0.1 : 0.45), y, 30, 1.7, WODA, {size: 0.13, grow: 1.2, vy: 2.2, fall: 6, life: 0.7})
    audio.at('plusk', x, y)
    if (kto === null) return
    s.view.floats.add(x, h + 0.95, y, tr('CHLUP!'), 'krzyk', {life: 1.4, rise: 0.6})
    if (kto === ui.me?.id) s.view.stage.shake(0.35)
  }
}
