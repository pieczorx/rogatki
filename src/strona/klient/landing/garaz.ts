import {Color, Group, Mesh, Scene} from 'three'
import {Batch, settle} from '../../../client/render/batch.ts'
import {Actor, type Doing} from '../../../client/render/chars/actor.ts'
import {Cast} from '../../../client/render/chars/cast.ts'
import {Shape, WORLD} from '../../../client/render/kit.ts'
import {driver} from '../../../client/render/models/track.ts'
import {Puffs} from '../../../client/render/puffs.ts'
import {Sky} from '../../../client/render/sky.ts'
import {Fleet} from '../../../client/render/vehicles/fleet.ts'
import {DEFAULT_HUMAN} from '../../../shared/ludzie.ts'
import {EKSPONATY, type Eksponat} from './eksponaty.ts'
import {Auto, bryla, gladko, linia, los, mix, Pociag, tor, type Trasa} from './klocki.ts'
import {DZIEN, type Nastroj} from './plan.ts'
import type {Budowa, Scena} from './rezyser.ts'
import {stroj} from './stroje.ts'

const {sin, cos, max, PI} = Math

export const garaz: Budowa = function* (pion) {
  const scene = new Scene()
  new Sky(scene)
  const fleet = new Fleet(scene)
  const puffs = new Puffs(scene)
  const cast = new Cast(scene)

  // Podłoga i ściana w jednym kolorze: biała bryła barwiona materiałem
  const podlogaKolor = new Color()
  const farba = WORLD.clone()
  farba.onBeforeCompile = WORLD.onBeforeCompile
  farba.customProgramCacheKey = WORLD.customProgramCacheKey
  farba.color = podlogaKolor
  const podloga = new Mesh(
    new Shape().look({season: 'czysty', gloss: 0}).quad([-60, 0, 60], [60, 0, 60], [60, 0, -60], [-60, 0, -60], '#ffffff').build(),
    farba
  )
  podloga.receiveShadow = true
  scene.add(podloga)

  const eksponaty = EKSPONATY.map((e: Eksponat, nr) => {
    const grupa = new Group()
    scene.add(grupa)
    if (e.sklad) {
      const pociag = new Pociag(e.sklad, nr + 5)
      const polowa = pociag.dlugosc / 2
      const things = new Batch()
      const line = linia([
        [-polowa - 0.45, 0],
        [0, 0],
        [polowa + 0.45, 0]
      ])
      tor(things, line, true, 0.12)
      for (const g of things.pieces()) {
        const m = settle(new Mesh(g, WORLD))
        m.castShadow = m.receiveShadow = true
        grupa.add(m)
      }
      const szlak: Trasa = s => ({x: s, y: grupa.position.y, z: 0, kat: 0})
      return {e, grupa, pociag, polowa, szlak, auto: null, glowa: null}
    }
    const s = new Shape().look({season: 'czysty'})
    s.cylinder(0, 0, 0, 0.5, 0.035, '#6b6d79', {sides: 40, top: '#767884'})
    for (let i = -1; i <= 1; i++) s.box(i * 0.22, 0.035, 0.27, 0.12, 0.002, 0.014, '#f4f0e4')
    grupa.add(bryla(s))
    if (e.jazda) return {e, grupa, pociag: null, polowa: 0, szlak: null, auto: null, glowa: null}
    const auto = new Auto(scene, e.id, e.auto!)
    let glowa: Mesh | null = null
    if (e.id === 'maluch') {
      glowa = bryla(driver(1))
      glowa.position.set(-0.02, 0.2, 0)
      glowa.scale.setScalar(0.92)
      auto.mesh.add(glowa)
    }
    return {e, grupa, pociag: null, polowa: 0, szlak: null, auto, glowa}
  })
  yield

  const zaloga = [0, 1].map(i => {
    const a = new Actor(
      i
        ? {animal: 'zaba', fur: 0, hat: 'cylinder', glasses: 'sloneczne', outfit: 'brak'}
        : {animal: 'dzik', fur: 0, hat: 'kask', glasses: 'brak', outfit: 'kamizelka'},
      4 + i
    )
    a.yaw = i ? -PI / 2 : PI / 2
    return a
  })
  /** Na wszystkim, co się pedałuje albo dosiada, siedzi postać gościa w stroju z przymierzalni */
  const jezdziec = new Actor(DEFAULT_HUMAN, 3)
  let ubrany = ''
  yield

  let teraz = 0
  /** Sekundy od postawienia modelu na obrotnicy */
  let od = 9
  const [barwa, cel] = [new Color(EKSPONATY[0]!.tlo), new Color()]
  let daleko: number = EKSPONATY[0]!.daleko
  let wysoko: number = EKSPONATY[0]!.cel
  let kat: number = EKSPONATY[0]!.kat
  let kurz = true

  const klatka: Scena['klatka'] = s => {
    const {t, dt, p} = s
    const nr = max(
      0,
      EKSPONATY.findIndex(e => e.id === s.wybor)
    )
    if (nr !== teraz) {
      teraz = nr
      od = dt ? 0 : 9
      kurz = false
    }
    od += dt
    const {e} = eksponaty[teraz]!
    const k = dt ? 1 - Math.exp(-dt * 7) : 1
    barwa.lerp(cel.set(e.tlo), k)
    daleko = mix(daleko, e.daleko, k)
    wysoko = mix(wysoko, e.cel, k)
    kat = mix(kat, e.kat, k)

    // Spada, przysiada i odbija się raz, jak klocek postawiony na stole
    const spadek = od < 0.32 ? 1.5 * (1 - (od / 0.32) ** 2) : od < 0.56 ? 0.16 * sin(((od - 0.32) / 0.24) * PI) : 0
    if (!kurz && od > 0.32) {
      kurz = true
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * PI * 2
        const r = 0.42 + e.daleko * 0.07
        puffs.add(cos(a) * r, 0.05, sin(a) * r * 0.7, {
          color: '#fff7ea',
          size: 0.09,
          grow: 2.4,
          life: 0.7,
          vx: cos(a) * 1.1,
          vy: 0.35,
          vz: sin(a) * 1.1
        })
      }
    }

    fleet.begin()
    cast.begin()
    eksponaty.forEach((x, i) => {
      const jest = i === teraz
      x.grupa.visible = jest
      x.grupa.position.y = spadek
      if (x.auto) x.auto.mesh.visible = jest
      if (!jest) return
      if (x.pociag) {
        const jedzie = t * 1.5
        // Stoi w miejscu, a koła się kręcą: trasa cofa się razem z nim
        const s0 = x.polowa
        x.pociag.rysuj(fleet, d => x.szlak!(d - jedzie), s0 + jedzie, {czas: t, pelny: 0.8})
        if (dt && od > 0.6) x.pociag.dymi(puffs, dt, -1.4, 0.13)
        if (x.e.id === 'drezyna')
          zaloga.forEach((a, n) => {
            const d: Doing = {
              x: s0 - (n ? 0.12 : 0.78),
              y: 0.315 + spadek,
              z: 0,
              speed: 0,
              yaw: n ? -PI / 2 : PI / 2,
              half: n === 1,
              seat: 'pompuje',
              haul: 3
            }
            a.update(dt, d)
            a.draw(cast, d)
          })
      } else if (x.e.jazda) {
        const klucz = `${s.gosc.stroj}${s.gosc.los}`
        if (klucz !== ubrany) {
          ubrany = klucz
          jezdziec.dress({...DEFAULT_HUMAN, wear: stroj(s.gosc.stroj, s.gosc.los).wear})
        }
        const d: Doing = {x: 0, y: 0.036 + spadek, z: 0, yaw: PI / 2, speed: 1.8, gear: x.e.id as Doing['gear'], scale: 1.6}
        jezdziec.yaw = PI / 2
        jezdziec.update(dt, d)
        jezdziec.draw(cast, d)
      } else if (x.auto) {
        const wart = 38
        x.auto.ustaw(0, 0.037 + spadek + max(0, sin(t * wart)) * 0.0022, 0, 0, -t * 1.6, sin(t * wart * 0.7) * 0.004)
        if (x.glowa) x.glowa.rotation.y = sin(t * 1.1) * 0.7
        if (dt && los(Math.floor(t * 30), 2) < 0.4)
          puffs.add(-0.26, 0.07 + spadek, 0.05, {color: '#efe9e0', size: 0.03, grow: 3, life: 0.7, vx: -0.4, vy: 0.12, vz: 0})
      }
    })
    fleet.end()
    cast.end(dt)
    puffs.update(dt)

    podlogaKolor.copy(barwa)
    const hex = `#${barwa.getHexString()}`
    const obrot = kat + (pion && daleko > 6 ? 10 : 0) + s.obrot + sin(t * 0.35) * 5 + s.mx * 7 + (gladko(0, 1, p) - 0.5) * 34
    const a = (obrot * PI) / 180
    const w = ((16 - s.my * 3) * PI) / 180
    const d = daleko * (pion ? 1.72 : 1)
    // Model stoi po prawej, bo po lewej jest o nim zdanie; na telefonie stoi pośrodku
    const bok = pion ? 0 : -d * 0.125
    const [px, pz] = [cos(a) * bok, -sin(a) * bok]
    const nastroj: Nastroj = {
      ...DZIEN,
      azymut: obrot - 58,
      wysokosc: 46,
      slonce: '#fff4e2',
      moc: 3.1,
      niebo: '#ffffff',
      ziemia: hex,
      tlo: 2.3,
      gora: hex,
      dol: hex,
      kontrast: 0.08,
      winieta: 0.06,
      nasycenie: 1,
      blask: 0.16
    }
    return {
      ujecie: {
        oko: [px + sin(a) * cos(w) * d, wysoko + sin(w) * d, pz + cos(a) * cos(w) * d],
        cel: [px, wysoko, pz],
        kat: 27,
        ostrosc: d,
        przed: d * 0.5,
        za: d * 0.7,
        rozmycie: 0.55,
        mgla: [d + 3, d + 13],
        cien: [0, 0, 0, max(1.6, daleko * 0.75)]
      },
      nastroj
    }
  }
  return {scene, rozbieg: 1.5, klatka}
}
