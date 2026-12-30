import {Color, InstancedMesh, Matrix4, Quaternion, Vector3} from 'three'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {farFrom} from '../../shared/jazda.ts'
import type {BuildingInfo} from '../../shared/protocol.ts'
import {SMROD, SZAMBIARKA, SZAMBO_CENA, SZAMBO_MS, type Szambo, WAZ, WIADRO} from '../../shared/szambo.ts'
import {audio, type LoopHandle} from '../audio/audio.ts'
import {Dymek} from '../render/dymek.ts'
import {Shape, WORLD} from '../render/kit.ts'
import {floorAt} from '../render/krew.ts'
import {act, type Prompt, serverNow, ui, wheel} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Tyle kałuż i tyle much naraz widać; dalszych i tak nie czuć */
const KALUZE = 24
const MUCHY = 9
const WIDAC = 45
const BZYCZY = 9

/** Co mówi ten, kto akurat przechodzi. Losuje się po dwa naraz, więc lista ma starczyć na kilka minut stania w smrodzie. */
const KOMENTARZE = [
  tr('Ktoś tu gotuje? Nie, błagam, powiedz, że nie.'),
  tr('Oddychać można, tylko po co.'),
  tr('To nie ja. To tamten dom.'),
  tr('Mój nos składa wypowiedzenie.'),
  tr('Pachnie jak obietnice wójta.'),
  tr('A kwiatki będą rosły jak szalone!'),
  tr('Zamknijcie okna. I drzwi. I ulicę.'),
  tr('Czy to objazd, czy ostrzeżenie?'),
  tr('Muchy mówią, że pięć gwiazdek.'),
  tr('Wstrzymuję oddech od rynku.'),
  tr('Kto tu mieszka i komu podpadł?'),
  tr('Agent napisze: zapach natury.')
]

/** Kleks o nierównym brzegu z grudkami, żeby nikt nie pomylił go z deszczówką */
function kaluza(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.55})
  const plama = (x: number, z: number, r: number, n: number, y: number, color: string): void => {
    const brzeg = Array.from({length: n}, (_, i) => {
      const a = (i / n) * Math.PI * 2
      const k = r * (1 + 0.2 * Math.sin(i * 2.7 + x * 5) + 0.09 * Math.cos(i * 5.1))
      return [x + Math.cos(a) * k, y, z + Math.sin(a) * k] as const
    })
    brzeg.forEach((p, i) => void s.tri([x, y, z], brzeg[(i + 1) % n]!, p, color))
  }
  plama(0, 0, 0.5, 13, 0, '#6d5a2c')
  plama(0.06, -0.04, 0.34, 11, 0.004, '#7f6a33')
  plama(0.58, 0.2, 0.13, 7, 0, '#6d5a2c')
  plama(-0.52, 0.3, 0.1, 6, 0, '#6d5a2c')
  plama(-0.2, -0.6, 0.12, 7, 0, '#6d5a2c')
  for (const [x, z, r] of [
    [0.16, 0.12, 0.055],
    [-0.2, -0.08, 0.07],
    [-0.02, 0.24, 0.045],
    [0.27, -0.17, 0.04]
  ] as const)
    s.ico(x, 0.012, z, r, '#54421f', {detail: 0, jag: 0.25, squash: 0.6})
  return s
}

const mucha = (): Shape =>
  new Shape()
    .look({season: 'czysty'})
    .ico(0, 0, 0, 0.5, '#1b1d22', {detail: 0, jag: 0, squash: 0.7})
    .tri([0, 0.2, 0], [-0.5, 0.75, 0.9], [0.4, 0.6, 0.8], '#cfe3ee')
    .tri([0, 0.2, 0], [0.4, 0.6, -0.8], [-0.5, 0.75, -0.9], '#cfe3ee')

const UP = new Vector3(0, 1, 0)

/** Szambiarka: wylewanie, kałuża z muchami i to, co ma do powiedzenia ulica */
export const szambo: NowaCecha = ({scene, view, self}) => {
  const {puffs, people, stage} = view
  const mesh = (shape: Shape, most: number): InstancedMesh => {
    const m = new InstancedMesh(shape.build(), WORLD, most)
    m.setColorAt(0, new Color('#fff'))
    m.frustumCulled = false
    m.receiveShadow = true
    m.count = 0
    m.visible = false
    scene.add(m)
    return m
  }
  const plamy = mesh(kaluza(), KALUZE)
  const muchy = mesh(mucha(), KALUZE * MUCHY)
  const [matrix, turn, at, size] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3()]
  /** Kiedy ekran zobaczył kałużę po raz pierwszy: wtedy dopiero się rozlewa */
  const od = new Map<number, number>()
  const dymki: {dymek: Dymek; key: number; text: string; until: number}[] = []
  let bzyk: LoopHandle | null = null
  let nastepny = 0
  let opary = 0
  let ostatni = ''

  const wszystkie = (): {b: BuildingInfo; s: Szambo; far: number}[] =>
    [...world.szamba]
      .map(id => world.buildings.get(id))
      .flatMap(b => (b?.szambo ? [{b, s: b.szambo, far: Math.hypot(b.szambo.x - self.x, b.szambo.y - self.y)}] : []))
      .sort((m, n) => m.far - n.far)

  /** Najbliższy cudzy dom, do którego sięga wąż */
  const ofiara = (x: number, y: number): BuildingInfo | null => {
    let [best, near] = [null as BuildingInfo | null, WAZ]
    for (const b of world.buildings.values()) {
      if (b.owner === null || b.owner === ui.me?.id || Math.abs(b.x - x) > 9 || Math.abs(b.y - y) > 9) continue
      const far = farFrom(buildingType(b.type), b, x, y)
      if (far < near) [best, near] = [b, far]
    }
    return best
  }

  const gadaj = (now: number, blisko: Szambo | undefined): void => {
    for (let i = dymki.length - 1; i >= 0; i--) {
      const d = dymki[i]!
      const kto = d.until > now ? people.crowd.spacerowicze.find(p => p.key === d.key) : undefined
      if (kto) d.dymek.pokaz(d.text, kto.x, world.ground(kto.x, kto.y) + 0.72, kto.y, now)
      else dymki.splice(i, 1)[0]!.dymek.usun()
    }
    if (!blisko || now < nastepny || dymki.length > 1) return
    nastepny = now + 2500 + Math.random() * 3500
    const obok = people.crowd.spacerowicze.filter(
      p => !p.padl && Math.hypot(p.x - blisko.x, p.y - blisko.y) < SMROD && !dymki.some(d => d.key === p.key)
    )
    const kto = obok[Math.floor(Math.random() * obok.length)]
    if (!kto) return
    const reszta = KOMENTARZE.filter(k => k !== ostatni)
    ostatni = reszta[Math.floor(Math.random() * reszta.length)]!
    dymki.push({dymek: new Dymek(scene), key: kto.key, text: ostatni, until: now + 4200})
    audio.at('mamrot', kto.x, kto.y, {rate: 0.85, volume: 0.6})
  }

  return {
    offers() {
      const {me} = ui
      if (!me || ui.tool) return []
      const out: Prompt[] = []
      if (me.auto !== null) {
        const a = world.autos.get(me.auto)
        if (a?.info.type !== SZAMBIARKA || !wheel.auto?.driver || Math.abs(a.v) > 0.6) return []
        const b = ofiara(a.x, a.y)
        if (b)
          out.push({
            id: `wylej${b.id}`,
            icon: 'woda',
            text: tr('Wylej pod dom: {ile}', {ile: zl(SZAMBO_CENA)}),
            run: () => void act({t: 'wylej-szambo', dom: b.id})
          })
        return out
      }
      const blisko = wszystkie().find(o => o.far < WIADRO)
      if (blisko)
        out.push({
          id: `sprzatnij${blisko.b.id}`,
          icon: 'gotowe',
          text: tr('Posprzątaj'),
          run: () => void act({t: 'sprzataj-szambo', dom: blisko.b.id})
        })
      return out
    },

    update(f) {
      const all = wszystkie()
        .filter(o => o.far < WIDAC)
        .slice(0, KALUZE)
      const teraz = serverNow()
      let [n, m] = [0, 0]
      for (const {b, s} of all) {
        if (!od.has(b.id)) od.set(b.id, f.now)
        const wiek = (f.now - od.get(b.id)!) / 1000
        // Rozlewa się przez dwie sekundy, a pod koniec wysycha
        const rosnie = Math.min(1, wiek / 2)
        const schnie = Math.min(1, Math.max(0, s.until - teraz) / 30_000)
        // Po kilku beczkach jest trochę większa, ale dalej jedna
        const beczek = Math.min(1, (s.until - teraz) / (SZAMBO_MS * 3))
        const r = (0.35 + 0.65 * rosnie * (2 - rosnie)) * (0.4 + 0.6 * schnie) * (0.55 + 0.2 * beczek)
        const h = floorAt(s.x, s.y) + 0.012
        turn.setFromAxisAngle(UP, b.id * 1.7)
        plamy.setMatrixAt(n, matrix.compose(at.set(s.x, h, s.y), turn, size.set(r, 1, r)))
        plamy.setColorAt(n++, BIALY)
        for (let i = 0; i < MUCHY; i++) {
          // Każda mucha krąży po swojej pętli i co chwilę zmienia zdanie
          const t = f.now / 1000 + i * 2.4 + b.id
          const [a, kolo] = [t * (1.7 + (i % 4) * 0.5) * (i % 2 ? 1 : -1), 0.08 + 0.22 * Math.abs(Math.sin(t * 0.31 + i))]
          at.set(s.x + Math.cos(a) * kolo, h + 0.1 + 0.2 * Math.abs(Math.sin(t * 1.3 + i * 1.1)), s.y + Math.sin(a) * kolo)
          turn.setFromAxisAngle(UP, -a - Math.PI / 2)
          muchy.setMatrixAt(m++, matrix.compose(at, turn, size.setScalar(0.022 * rosnie)))
        }
      }
      for (const [mesh, count] of [
        [plamy, n],
        [muchy, m]
      ] as const) {
        mesh.count = count
        mesh.visible = count > 0
        mesh.instanceMatrix.needsUpdate = true
      }
      for (const id of od.keys()) if (!world.szamba.has(id)) od.delete(id)

      opary -= f.dt
      if (opary <= 0 && all.length) {
        opary = 0.45 / Math.min(3, all.length)
        const {s} = all[Math.floor(Math.random() * Math.min(all.length, 6))]!
        const [dx, dz] = [(Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5]
        puffs.add(s.x + dx, floorAt(s.x, s.y) + 0.05, s.y + dz, {
          color: Math.random() < 0.5 ? '#a9b65a' : '#8b9a47',
          size: 0.028,
          grow: 2.4,
          life: 2.6,
          vy: 0.22,
          drift: 0.3
        })
      }

      const blisko = all[0]
      gadaj(f.now, blisko && blisko.far < 14 ? blisko.s : undefined)
      if (blisko && blisko.far < BZYCZY) {
        // Osobnego nagrania much nie ma, a mały silnik elektryczny na wysokich obrotach brzmi dokładnie tak samo natrętnie
        bzyk ??= audio.loop('silnik-elektryczny', {volume: 0, rate: 2.4, x: blisko.s.x, y: blisko.s.y})
        const k = 0.5 + 0.5 * Math.sin(f.now / 230) * Math.sin(f.now / 610)
        bzyk.set({volume: 0.1 + 0.12 * k, rate: 2.2 + 0.35 * k, x: blisko.s.x, y: blisko.s.y})
      } else if (bzyk) {
        bzyk.stop(400)
        bzyk = null
      }
    },

    effect(e) {
      if (e.t !== 'szambo') return
      const h = floorAt(e.x, e.y)
      const pompa = audio.loop('tankowanie', {volume: 0.7, rate: 0.7, x: e.z.x, y: e.z.y})
      setTimeout(() => pompa.stop(300), 2600)
      audio.at('plusk', e.x, e.y, {rate: 0.62, volume: 0.9})
      audio.at('plusk', e.x, e.y, {rate: 0.5, volume: 0.7, delay: 900})
      const [dx, dy] = [e.x - e.z.x, e.y - e.z.y]
      for (let i = 0; i < 26; i++) {
        const k = Math.random()
        puffs.add(e.z.x + dx * (0.35 + k * 0.5), h + 0.32, e.z.y + dy * (0.35 + k * 0.5), {
          color: Math.random() < 0.5 ? '#6d5a2c' : '#83703a',
          size: 0.05 + Math.random() * 0.05,
          grow: 0.8,
          life: 0.9,
          vx: dx * 0.8,
          vz: dy * 0.8,
          vy: 1 + Math.random(),
          fall: 5,
          drift: 0
        })
      }
      if (Math.hypot(e.x - self.x, e.y - self.y) < 4) stage.shake(0.12)
      // Kto stał obok, ten łapie się za nos
      people.crowd.react('krzyk', e.x, e.y)
    }
  }
}

const BIALY = new Color('#ffffff')
