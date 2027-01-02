import {BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, type Scene} from 'three'
import type {AnimalLook} from '../../../shared/characters.ts'
import {signalKey} from '../../../shared/semafory.ts'
import type {Dir} from '../../../shared/geo.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {ScenkaCo} from '../../../shared/sekrety/scenki.ts'
import {floorAt} from '../krew.ts'
import {lamps} from '../lamps.ts'
import {signalSpot} from '../signals.ts'
import {dokad, idzie, type Kadr, od01, plynnie, type Punkt, type Rysuj} from './deski.ts'
import {scena} from './podpowiedzi.ts'

// Obraz easter eggów pogody i pory dnia

const KULA = ['#ff3d2e', '#ffc83d', '#4dff9a', '#45a7ff', '#ff5ad0'] as const

function semafor(k: Kadr): void {
  const {s, t, d} = k
  if (s.ref === undefined) return
  const dir = (s.ref % 8) as Dir
  const [px, py] = [Math.floor(s.x), Math.floor(s.y)]
  const spot = signalSpot(px, py, dir)
  const trafiony = t > 0.5
  if (trafiony && k.k > 1) scena.dyskoteka.add(signalKey(px, py, dir))
  if (t > 0.42 && t < 0.72 && Math.sin(t * 90) > -0.5) k.put('piorun', spot.x, spot.z, spot.y + 0.6, {kat: k.los(1) * 6})
  k.raz('trach', 0.42, () => {
    k.graj('grzmot', spot.x, spot.z)
    d.view.puffs.add(spot.x, spot.y + 0.7, spot.z, {color: '#fffbe0', size: 0.9, grow: 1.7, life: 0.25})
    d.view.puffs.burst(spot.x, spot.y + 0.7, spot.z, 26, 2.4, ['#fff8c8', '#ffd23f', '#9fe0ff'], {
      kind: 'iskra',
      size: 0.07,
      life: 0.9,
      vy: 1.5,
      fall: 5
    })
    if (Math.hypot(spot.x - d.self.x, spot.z - d.self.y) < 12) k.f.stage.shake(0.14)
  })
  if (!trafiony) return
  const kolor = KULA[Math.floor(k.f.now / 180) % KULA.length]!
  const a = k.f.now / 420
  lamps.flash({x: spot.x + Math.cos(a) * 0.7, z: spot.z + Math.sin(a) * 0.7, r: 2.4, color: kolor, power: 2.2 * k.jest})
  lamps.flash({
    x: spot.x - Math.cos(a * 1.3) * 0.9,
    z: spot.z - Math.sin(a * 1.3) * 0.9,
    r: 2,
    color: KULA[(Math.floor(k.f.now / 180) + 2) % KULA.length]!,
    power: 1.8 * k.jest
  })
  k.co('blyski', 0.14, () => {
    const b = Math.random() * 6.28
    d.view.puffs.add(spot.x + Math.cos(b) * 0.1, spot.y + 0.65 + Math.random() * 0.2, spot.z + Math.sin(b) * 0.1, {
      color: kolor,
      size: 0.05,
      grow: 0.9,
      life: 0.9,
      vx: Math.cos(b) * 0.9,
      vz: Math.sin(b) * 0.9,
      vy: 0.6,
      kind: 'iskra'
    })
  })
  k.co('nuty', 1.1, () =>
    d.view.floats.add(spot.x, spot.y + 1.05, spot.z, Math.random() < 0.5 ? '♪' : '♫', 'zarobek', {life: 1.5, rise: 0.8, size: 0.8})
  )
  k.mow('parkiet', 2, spot.x, spot.z, spot.y + 1.35, tr('Parkiet otwarty! Pociągi bez zmian.'), 3.2)
}

const DZIECI: readonly AnimalLook[] = [
  {animal: 'jez', fur: 1, hat: 'uszanka', glasses: 'brak', outfit: 'szalik'},
  {animal: 'lis', fur: 0, hat: 'mikolaj', glasses: 'brak', outfit: 'sweter'},
  {animal: 'zaba', fur: 3, hat: 'uszanka', glasses: 'brak', outfit: 'szalik'}
]
/** Kiedy kula ląduje na miejscu, jak wysoko leży jej spód i jaka jest duża */
const KULE = [
  {od: 0.5, do: 6, r: 0.16, h: 0},
  {od: 6.5, do: 11.5, r: 0.12, h: 0.26},
  {od: 12, do: 16, r: 0.09, h: 0.44}
] as const
const GOTOWY = 19
function balwan(k: Kadr): void {
  const {s, t, d, f} = k
  const h = floorAt(s.x, s.y)
  // Topnieje razem ze śniegiem dookoła, więc zostaje akurat tyle, ile trzeba
  const mroz = plynnie(0.04, 0.4, f.stage.year.snow)
  const stoi = t > GOTOWY + 1 ? mroz : 1
  const [c, n] = [Math.cos(s.kat), Math.sin(s.kat)]
  for (const [i, q] of KULE.entries()) {
    if (t < q.od) continue
    const u = od01((t - q.od) / (q.do - q.od))
    const a = s.kat + 2 + i * 1.7
    const far = u < 0.8 ? (1 - u / 0.8) * 1.5 + 0.42 : 0.42 * (1 - plynnie(0.8, 1, u))
    const [x, y] = [s.x + Math.cos(a) * far, s.y + Math.sin(a) * far]
    const r = q.r * (0.3 + 0.7 * od01(u / 0.8)) * (0.35 + 0.65 * stoi)
    const up = plynnie(0.8, 1, u) * q.h * stoi
    if (stoi > 0.03)
      k.put('sniegowa', x, y, h + up + Math.sin(plynnie(0.8, 1, u) * Math.PI) * 0.1, {
        kat: a,
        pochyl: u < 0.8 ? u * 14 : 0,
        skala: r,
        wysoko: 0.3 + 0.7 * stoi
      })
  }
  const ubrany = plynnie(16.5, 17.2, t)
  if (ubrany > 0 && stoi > 0.55) k.put('dodatki', s.x, s.y, h, {kat: s.kat, skala: ubrany, wysoko: stoi})
  const czapka = plynnie(17.6, 18.4, t)
  const spadla = 1 - plynnie(0.3, 0.55, stoi)
  if (czapka > 0 && mroz > 0.03)
    k.put('czapka', s.x + n * 0.16 * spadla, s.y - c * 0.16 * spadla, h + (0.585 + (1 - czapka) * 0.5) * (1 - spadla) * stoi + 0.01, {
      kat: s.kat,
      przechyl: 0.12 + spadla * 0.3,
      skala: 1.02
    })
  // Marchewka zostaje najdłużej
  const nos = plynnie(17, 17.6, t)
  if (nos > 0) {
    const lezy = 1 - plynnie(0.3, 0.6, stoi)
    k.put('marchewka', s.x + c * (0.085 + lezy * 0.06), s.y + n * (0.085 + lezy * 0.06), h + 0.515 * stoi * (1 - lezy) + 0.02, {
      kat: s.kat + lezy * 0.9,
      skala: nos * k.jest * (1 + lezy * 0.5)
    })
  }
  if (t > 30) return
  DZIECI.forEach((look, i) => {
    const q = KULE[i]!
    const u = od01((t - q.od) / (q.do - q.od))
    const a = s.kat + 2 + i * 1.7
    const pcha = t > q.od && u < 0.8
    const far = pcha ? (1 - u / 0.8) * 1.5 + 0.42 + 0.24 : t < q.od ? 2.16 : 0.72
    const [x, y] = [s.x + Math.cos(a) * far, s.y + Math.sin(a) * far]
    const odchodzi = plynnie(25, 28, t)
    const skala = 0.66 * plynnie(0, 0.5, t) * (1 - plynnie(27, 28, t))
    if (skala < 0.02) return
    const poszly = {x: x + Math.cos(a) * odchodzi * 2.4, y: y + Math.sin(a) * odchodzi * 2.4}
    k.osoba(i, look, poszly.x, poszly.y, {
      kat: odchodzi > 0 ? a : a + Math.PI,
      szybko: pcha ? 0.4 : odchodzi > 0 && odchodzi < 1 ? 0.9 : 0,
      scale: skala,
      gest: t > GOTOWY && odchodzi === 0 ? 'kibicuje' : null
    })
  })
  k.raz('skrzyp', 1, () => k.graj('krok-snieg', s.x, s.y))
  k.co('toczy', 0.9, () => void (t < 15 && k.graj('krok-snieg', s.x, s.y, {volume: 0.6, rate: 0.8})))
  k.raz('smiech', GOTOWY, () => {
    k.graj('smiech', s.x, s.y, {rate: 1.25})
    d.view.puffs.burst(s.x, h + 0.5, s.y, 12, 1, ['#ffffff', '#eaf2fb'], {kind: 'platek', size: 0.05, life: 1.4})
  })
  k.mow('bilety', GOTOWY + 0.3, s.x, s.y, h + 1, tr('Bileciki do kontroli! Brrr.'), 3.4)
}

// --- Tęcza ---

const PASY = ['#ff4b3e', '#ff9b2f', '#ffe14a', '#54d06a', '#3f9df0', '#9a62e0'] as const
const PROMIEN = 7.5
let teczy: Mesh<BufferGeometry, MeshBasicMaterial> | null = null
/** Łuk zaczyna się w środku układu i biegnie w stronę +X */
function tecza(): Mesh<BufferGeometry, MeshBasicMaterial> {
  const [pos, col, idx] = [[] as number[], [] as number[], [] as number[]]
  const N = 48
  const c = new Color()
  for (const [i, kolor] of PASY.entries()) {
    c.set(kolor)
    const [r1, r2] = [PROMIEN - i * 0.17, PROMIEN - (i + 1) * 0.17]
    const start = pos.length / 3
    for (let j = 0; j <= N; j++) {
      const a = (j / N) * Math.PI
      for (const r of [r1, r2]) {
        pos.push(PROMIEN - 0.5 - Math.cos(a) * r, Math.sin(a) * r, 0)
        col.push(c.r, c.g, c.b)
      }
      if (j < N) idx.push(start + j * 2, start + j * 2 + 1, start + j * 2 + 2, start + j * 2 + 1, start + j * 2 + 3, start + j * 2 + 2)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3))
  g.setIndex(idx)
  const mesh = new Mesh(g, new MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false}))
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  return mesh
}
/** Jedna tęcza na niebie wystarczy, więc siatka jest jedna; cecha gasi ją, gdy nikt jej w tej klatce nie użył */
export function zgasTecze(scene: Scene): void {
  if (!teczy) scene.add((teczy = tecza()))
  teczy.visible = false
}

function koniecTeczy(k: Kadr): void {
  const {s, t, d} = k
  const h = floorAt(s.x, s.y)
  if (teczy) {
    teczy.visible = true
    teczy.position.set(s.x, h + 0.1, s.y)
    teczy.rotation.y = -s.kat
    teczy.material.opacity = 0.5 * plynnie(0, 4, t) * plynnie(0, 4, k.k)
  }
  k.put('garnek', s.x, s.y, h + 0.03, {skala: 1.25 * k.jest})
  const wziete = s.etap === 1
  const leci = wziete ? plynnie(0, 1, k.e) : 0
  if (leci < 1)
    k.put('moneta', s.x, s.y, h + 0.25 + leci * 0.9, {
      kat: t * 2.4,
      przechyl: Math.PI / 2,
      skala: 1.9 * k.jest * (1 - plynnie(0.7, 1, leci))
    })
  if (!wziete)
    k.co(
      'mruga',
      0.35,
      () =>
        void d.view.puffs.add(s.x + (Math.random() - 0.5) * 0.25, h + 0.3, s.y + (Math.random() - 0.5) * 0.25, {
          color: '#ffe98a',
          size: 0.035,
          grow: 0.8,
          life: 0.9,
          vy: 0.5,
          kind: 'iskra'
        })
    )
  k.raz(
    'zloty',
    0.05,
    () => {
      k.graj('kasa', s.x, s.y)
      d.view.puffs.burst(s.x, h + 0.35, s.y, 22, 1.3, PASY, {size: 0.05, grow: 0.9, life: 1.3, vy: 1.6, fall: 2.5, kind: 'iskra'})
    },
    wziete ? k.e : -1
  )
  k.mow('szczodrze', 0.9, s.x, s.y, h + 0.95, tr('Jeden złoty. Skarbówka była tu wcześniej.'), 3.4, wziete ? k.e : -1)
}

const KONDUKTOR: AnimalLook = {animal: 'dzik', fur: 2, hat: 'konduktor', glasses: 'brak', outfit: 'mundur'}
function jajko(k: Kadr): void {
  const {s, t, d} = k
  // Scenka stoi obok toru, a `kat` pokazuje na szyny
  const [c, n] = [Math.cos(s.kat), Math.sin(s.kat)]
  const [jx, jy] = [s.x + c * 0.4, s.y + n * 0.4]
  const hs = floorAt(s.x + c * 0.52, s.y + n * 0.52) + 0.062
  const [ox, oy] = [s.x + c * 0.02, s.y + n * 0.02]
  const spadlo = plynnie(1.4, 1.9, t)
  const je = plynnie(36, 37, t)
  k.osoba(0, KONDUKTOR, ox, oy, {kat: s.kat, scale: k.jest, gest: je > 0 ? 'kibicuje' : null, activity: je > 0 ? null : 'zbiera'})
  if (spadlo > 0 && je < 1) {
    const podrzut = Math.max(0, Math.sin(((t % 9) - 7.6) * 3.2)) * (t % 9 > 7.6 && t % 9 < 8.58 && t > 8 ? 1 : 0)
    k.put('jajko', jx, jy, hs + (1 - spadlo) * 0.25 + podrzut * 0.4, {przechyl: podrzut ? (t % 9) * 6 : 0, skala: 1.25 * k.jest * (1 - je)})
  }
  k.put('solniczka', s.x - n * 0.2, s.y + c * 0.2, floorAt(s.x - n * 0.2, s.y + c * 0.2), {skala: 1.3 * k.jest})
  if (t > 2 && je === 0) {
    k.co(
      'para',
      0.22,
      () =>
        void d.view.puffs.add(jx + (Math.random() - 0.5) * 0.06, hs + 0.02, jy + (Math.random() - 0.5) * 0.06, {
          color: '#ffffff',
          size: 0.032,
          grow: 2.2,
          life: 1,
          vy: 0.35,
          drift: 0.15
        })
    )
    k.co('skwierczy', 2.4, () => k.graj('sniezka', jx, jy, {volume: 0.35, rate: 1.9}))
  }
  k.mow('patelnia', 2.2, s.x, s.y, floorAt(s.x, s.y) + 0.8, tr('Teflon to przy tym nic.'), 3)
  k.mow('sol', 11, s.x, s.y, floorAt(s.x, s.y) + 0.8, tr('Szyna nagrzana zgodnie z regulaminem.'), 3.2)
  k.mow('smacznego', 36.4, s.x, s.y, floorAt(s.x, s.y) + 0.8, tr('Śniadanie podano na torze drugim.'), 3)
}

const LATARNIK: AnimalLook = {animal: 'borsuk', fur: 3, hat: 'kaszkiet', glasses: 'monokl', outfit: 'kapok'}
function latarnik(k: Kadr): void {
  const {s, t, k: zostalo} = k
  const [a, b] = (s.tor ?? [
    [s.x, s.y],
    [s.x, s.y]
  ]) as readonly [Punkt, Punkt]
  const far = Math.hypot(b[0] - a[0], b[1] - a[1])
  const wraca = zostalo < far / 0.7 + 0.5
  const q = wraca ? idzie(b, a, far / 0.7 + 0.5 - zostalo, 0.7) : idzie(a, b, t, 0.7)
  const doszedl = far / 0.7
  const patrzy = q.szybko ? 0 : Math.sin(t * 0.9) * 0.9
  const kto = k.osoba(0, LATARNIK, q.x, q.y, {kat: q.szybko ? q.kat : dokad(...a, ...b) + patrzy, szybko: q.szybko, scale: k.jest})
  const [hx, hh, hy] = kto?.hand ?? [q.x, floorAt(q.x, q.y) + 0.2, q.y]
  // Wisi na dłoni: uchwyt jest na górze latarni, a jej środek na dole
  k.put('latarka', hx, hy, Math.max(floorAt(hx, hy) + 0.01, hh - 0.13) + Math.sin(t * 5) * 0.005, {
    kat: q.kat,
    przechyl: Math.sin(t * 2.4) * 0.12,
    skala: 0.46 * k.jest
  })
  lamps.flash({x: hx, z: hy, r: 3.2, color: '#ffd98a', power: 2.2 * k.jest})
  k.mow('morze', doszedl + 0.4, q.x, q.y, floorAt(q.x, q.y) + 0.85, tr('Przepraszam, którędy do morza?'), 3.2)
  k.mow('latarnia', doszedl + 8, q.x, q.y, floorAt(q.x, q.y) + 0.85, tr('Latarnię widać stamtąd. Podobno.'), 3.2)
  k.mow('dalej', doszedl + 16, q.x, q.y, floorAt(q.x, q.y) + 0.85, tr('Pójdę za mewą. To chyba gołąb.'), 3.2)
}

const CIEN = new Color('#39415a')
function wilk(k: Kadr): void {
  const {s, t, d} = k
  const h = floorAt(s.x, s.y)
  const zdradzony = s.etap === 1
  const u = zdradzony ? plynnie(0, 0.5, k.e) : 0
  // Plama księżycowego światła
  lamps.flash({x: s.x, z: s.y, r: 2.6, color: '#cfdcff', power: (0.7 + u * 0.9) * k.jest})
  // Wyje co dziewięć sekund, z nosem do księżyca
  const wyje = plynnie(0.5, 1, t % 9) * (1 - plynnie(3.4, 4, t % 9))
  if (u < 1) k.zwierz('wilk', s.x, s.y, h, {kat: s.kat, skala: 1.5 * (1 - u) * k.jest, glowa: wyje * 0.95, pochyl: wyje * 0.1, kolor: CIEN})
  if (u > 0) {
    const skacze = Math.abs(Math.sin(t * 9)) * 0.05 * (Math.sin(t * 1.3) > 0 ? 1 : 0)
    k.put('york', s.x, s.y, h + skacze, {kat: s.kat + Math.sin(t * 0.8) * 0.5, pochyl: wyje * 0.35, skala: 1.55 * u * k.jest})
  }
  const nr = Math.floor(t / 9)
  k.raz(`auu${nr}`, nr * 9 + 0.6, () => {
    // Nagrania wilka gra nie ma, a gwizd parowozu zwolniony o połowę wyje nie gorzej
    k.graj('gwizd-parowy', s.x, s.y, {rate: zdradzony ? 1.5 : 0.52, volume: zdradzony ? 0.25 : 0.55})
    d.view.floats.say(s.x, h + (zdradzony ? 0.55 : 1.05), s.y, zdradzony ? tr('Auu! Hau.') : tr('AUUUUUU!'), 2.8)
  })
  k.raz(
    'puf',
    0,
    () => d.view.puffs.burst(s.x, h + 0.25, s.y, 16, 1, ['#dfe6f5', '#aab4cc'], {size: 0.14, life: 0.8}),
    zdradzony ? k.e : -1
  )
  k.mow('kokardka', 0.7, s.x, s.y, h + 0.65, tr('Hau. Kokardka jest do pełni.'), 3.2, zdradzony ? k.e : -1)
}

const LOTNIK: readonly AnimalLook[] = [
  {animal: 'chomik', fur: 3, hat: 'brak', glasses: 'babcia', outfit: 'muszka'},
  {animal: 'jez', fur: 2, hat: 'brak', glasses: 'brak', outfit: 'garnitur'},
  {animal: 'zaba', fur: 0, hat: 'brak', glasses: 'monokl', outfit: 'szalik'}
]
const START = 2
const LOT_S = 8.5
function parasol(k: Kadr): void {
  const {s, t} = k
  const [a, b] = (s.tor ?? [
    [s.x, s.y],
    [s.x, s.y]
  ]) as readonly [Punkt, Punkt]
  const u = plynnie(START, START + LOT_S, t)
  const w = Math.sin(u * Math.PI) * 2.1
  const leci = u > 0 && u < 1
  const buja = leci ? Math.sin(t * 2.6) : 0
  const [x, y] = [a[0] + (b[0] - a[0]) * u - Math.sin(s.kat) * buja * 0.3, a[1] + (b[1] - a[1]) * u + Math.cos(s.kat) * buja * 0.3]
  const h = floorAt(a[0], a[1]) * (1 - u) + floorAt(b[0], b[1]) * u + w
  const look = LOTNIK[s.los % LOTNIK.length]!
  k.osoba(0, look, x, y, {
    h,
    kat: s.kat,
    scale: k.jest,
    roll: buja * 0.22,
    gest: leci || t < START ? 'kibicuje' : t > START + LOT_S + 1 && t < START + LOT_S + 3.5 ? 'smieje' : null
  })
  k.put('parasol', x + Math.cos(s.kat) * 0.03, y + Math.sin(s.kat) * 0.03, h + 0.36 * k.jest, {
    przechyl: buja * 0.25 + (t < START ? Math.sin(t * 14) * 0.15 : 0),
    pochyl: leci ? -0.12 : 0,
    skala: 1.15 * k.jest
  })
  k.raz('hop', START, () => k.graj('rzut', x, y, {rate: 0.7}))
  k.mow('ojej', START - 0.6, x, y, h + 0.95, tr('O. O nie. O!'), 2)
  k.raz('widok', START + 3.4, () => k.d.view.floats.add(x, h + 0.95, y, tr('Widać stąd mój dom!'), 'krzyk', {life: 2.8, rise: 0.25}))
  k.mow('miekko', START + LOT_S + 0.4, b[0], b[1], floorAt(b[0], b[1]) + 0.95, tr('Taniej niż pociągiem.'), 3)
}

export const POGODA = {
  'semafor-dyskoteka': semafor,
  'balwan-konduktor': balwan,
  'koniec-teczy': koniecTeczy,
  'jajko-na-szynie': jajko,
  'latarnik-we-mgle': latarnik,
  // Zegary cofają się same w signs.ts, więc na scenie nie ma nic do zagrania
  'trzecia-trzydziesci-trzy': () => {},
  'wilk-czy-york': wilk,
  'odlot-z-parasolem': parasol
} satisfies Partial<Record<ScenkaCo, Rysuj>>
