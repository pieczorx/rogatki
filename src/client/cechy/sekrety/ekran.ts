import {InstancedMesh, Matrix4, type Mesh, Quaternion, Vector3} from 'three'
import {audio} from '../../audio/audio.ts'
import {nextId, party} from '../../party.ts'
import type {Frame} from '../../render/diorama.ts'
import {env} from '../../render/env.ts'
import {type Shape, WORLD} from '../../render/kit.ts'
import {lamps} from '../../render/lamps.ts'
import {poseOf} from '../../render/town.ts'
import {toast, ui} from '../../state.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {world} from '../../world.ts'
import * as M from './modele.ts'
import {los, type NowyDzial, type Pokaz, plynnie} from './pomoc.ts'
import {type Okno, oknaW} from './okna.ts'

const {sin, cos, PI, max, min, hypot, abs, random, floor, tan, sign} = Math

/** Ten sam kod, który znają wszystkie stare konsole */
const KOD = ['gora', 'gora', 'dol', 'dol', 'lewo', 'prawo', 'lewo', 'prawo', 'b', 'a'] as const
type Ruch = (typeof KOD)[number] | 'srodek'
const KLAWISZE: Record<string, Ruch> = {
  ArrowUp: 'gora',
  ArrowDown: 'dol',
  ArrowLeft: 'lewo',
  ArrowRight: 'prawo',
  KeyB: 'b',
  KeyA: 'a'
}
const NA_RUCH_MS = 2500
const PIKSELE_MS = 60_000
/** Tyle punktów ma obraz od góry do dołu */
const WIERSZY = 150

const OBROTOW = 10
/** Przerwa dłuższa niż tyle sekund i liczy się od nowa */
const PAUZA = 1.2

const MONET = 90

export const ekran: NowyDzial = s => {
  const {stage} = s.view
  const kanwa = stage.renderer.domElement

  // --- Kod z konsol ---

  let wpisane = 0
  let kiedy = 0
  let pikseleDo = 0

  function ruch(r: Ruch): void {
    const now = performance.now()
    if (now - kiedy > NA_RUCH_MS) wpisane = 0
    kiedy = now
    const chce = KOD[wpisane]!
    // Na telefonie nie ma B ani A, więc zamiast nich są dwa stuknięcia
    if (r === chce || (r === 'srodek' && (chce === 'b' || chce === 'a'))) wpisane++
    else wpisane = r === 'gora' ? (wpisane === 2 ? 2 : 1) : 0
    if (wpisane < KOD.length) return
    wpisane = 0
    if (pikseleDo > now) {
      pikseleDo = now
      return
    }
    pikseleDo = now + PIKSELE_MS
    audio.play('awans', {rate: 1.5})
    toast(tr('Rok 1987. Na minutę.'), 'dobrze')
    s.odkryj('piksele')
  }

  window.addEventListener(
    'keydown',
    e => {
      if (e.repeat || ui.phase !== 'gra' || ui.chatOpen || e.target instanceof HTMLInputElement) return
      const r = KLAWISZE[e.code]
      // Ostatnie dwie litery kodu otwierałyby budowę torów na środku żartu
      if (wpisane >= 8 && r === KOD[wpisane] && performance.now() - kiedy < NA_RUCH_MS) e.stopImmediatePropagation()
      if (r) ruch(r)
      else wpisane = 0
    },
    {capture: true}
  )

  const palce = new Map<number, {x: number; y: number; t: number}>()
  window.addEventListener('pointerdown', e => palce.set(e.pointerId, {x: e.clientX, y: e.clientY, t: performance.now()}), {capture: true})
  window.addEventListener(
    'pointerup',
    e => {
      const od = palce.get(e.pointerId)
      palce.delete(e.pointerId)
      if (!od || ui.phase !== 'gra' || performance.now() - od.t > 600) return
      const [dx, dy] = [e.clientX - od.x, e.clientY - od.y]
      const dotyk = e.pointerType === 'touch'
      if (hypot(dx, dy) < 12) {
        if (e.target === kanwa) ksiezyc(e.clientX, e.clientY)
        if (dotyk) ruch('srodek')
      } else if (dotyk && hypot(dx, dy) > 34) ruch(abs(dx) > abs(dy) ? (dx > 0 ? 'prawo' : 'lewo') : dy > 0 ? 'dol' : 'gora')
    },
    {capture: true}
  )
  window.addEventListener('pointercancel', e => palce.delete(e.pointerId))

  let pikseluje = false
  function piksele(f: Frame): void {
    const chce = f.now < pikseleDo
    if (chce) {
      const ile = WIERSZY / max(1, window.innerHeight)
      // Ustawienia grafiki potrafią zmienić gęstość w trakcie, więc pilnuje się jej co klatkę
      if (abs(stage.renderer.getPixelRatio() - ile) > 1e-6) {
        stage.renderer.setPixelRatio(ile)
        stage.resize()
      }
    }
    if (chce === pikseluje) return
    pikseluje = chce
    kanwa.style.imageRendering = chce ? 'pixelated' : ''
    if (!chce) stage.setQuality(stage.high)
  }

  // --- Karuzela ---

  let kat = stage.turned
  let suma = 0
  let spokoj = 0
  let kreciSie = 0
  const gwiazdki: Mesh[] = []
  function karuzela(f: Frame): void {
    const teraz = stage.turned
    const o = ((((teraz - kat) % (PI * 2)) + PI * 3) % (PI * 2)) - PI
    kat = teraz
    // Szarpanie w dwie strony to nie obroty: liczy się tylko kręcenie w jedną
    if (abs(o) > 0.004) {
      spokoj = 0
      suma = sign(o) === sign(suma) || !suma ? suma + o : o
    } else if ((spokoj += f.dt) > PAUZA) suma = 0
    if (abs(suma) > OBROTOW * PI * 2) {
      suma = 0
      kreciSie = 7
      audio.play('mamrot', {rate: 0.8})
      s.odkryj('karuzela')
    }
    if (!kreciSie && !gwiazdki.length) return
    kreciSie = max(0, kreciSie - f.dt)
    const sila = min(1, kreciSie / 3)
    s.view.people.chwieje = sin(f.now / 240) * 0.34 * sila
    while (gwiazdki.length < 5) gwiazdki.push(s.postaw('gwiazdka', M.gwiazdka))
    const p = ui.me && s.view.people.gdzie(ui.me.id)
    gwiazdki.forEach((g, i) => {
      const a = f.now / 320 + (i / 5) * PI * 2
      g.visible = !!p && sila > 0
      if (!p) return
      g.position.set(p.x + cos(a) * 0.3, p.czubek + 0.12 + sin(a * 2) * 0.03, p.z + sin(a) * 0.3)
      g.rotation.y = a * 2
      g.scale.setScalar(max(0.01, sila))
    })
    if (p && kreciSie > 4.5) s.mow('karuzela', tr('Zatrzymajcie karuzelę. Wysiadam.'), p.x, p.czubek + 0.35, p.z)
    if (kreciSie) return
    for (const g of gwiazdki.splice(0)) s.zdejmij(g)
  }

  // --- Firanka ---

  let patrzy = 0
  let sprawdz = 0
  let cel: {id: number; okno: Okno} | null = null
  const zaslonil = new Map<string, number>()
  const punkt = new Vector3()
  const kamera = new Vector3()
  const normalna = new Vector3()
  const doKamery = new Vector3()
  const niebo = new Vector3()

  /** Okno, na które kamera patrzy z bliska: na środku ekranu i przodem do niej */
  function szukajOkna(): typeof cel {
    const {camera} = stage
    camera.getWorldPosition(kamera)
    let best: typeof cel = null
    let blisko = 0.5
    for (const b of world.buildings.values()) {
      if (b.budowa || hypot(b.x - kamera.x, b.y - kamera.z) > 9) continue
      const p = poseOf(b)
      for (const o of oknaW(p.shape)) {
        wSwiecie(p, o, punkt)
        const turn = p.turn + o.turn
        const far = punkt.distanceTo(kamera)
        const przodem = normalna.set(sin(turn), 0, cos(turn)).dot(doKamery.copy(kamera).sub(punkt).normalize())
        if (far > 6 || przodem < 0.25) continue
        // Szyba w drzwiach jest za mała, żeby było kogo zobaczyć
        if (min(o.w, o.h) < 0.11) continue
        niebo.copy(punkt).project(camera)
        // Im bardziej okno patrzy w kamerę, tym dalej od środka ekranu może być
        const od = hypot(niebo.x * camera.aspect * 0.7, niebo.y) - przodem * 0.25
        if (niebo.z > 1 || od > blisko || zaslania(p, punkt, kamera)) continue
        blisko = od
        best = {id: b.id, okno: o}
      }
    }
    return best
  }

  function firanka(f: Frame): void {
    if (f.now < sprawdz) return
    sprawdz = f.now + 300
    // Z góry trzeba najechać do samego końca, a w widoku z oczu podejść pod dom
    if (!(ui.eyes || stage.distance < 6.2) || s.trwa('firanka')) {
      patrzy = 0
      return
    }
    const okno = szukajOkna()
    const klucz = okno ? `${okno.id}:${okno.okno.x.toFixed(2)},${okno.okno.y.toFixed(2)}` : ''
    patrzy = okno && cel && okno.id === cel.id && okno.okno === cel.okno ? patrzy + 0.3 : 0
    cel = okno
    if (!okno || patrzy < 1.1 || f.now < (zaslonil.get(klucz) ?? 0)) return
    patrzy = 0
    zaslonil.set(klucz, f.now + 90_000)
    s.graj('firanka', zaslon(okno.id, okno.okno))
    s.odkryj('firanka')
  }

  function zaslon(id: number, o: Okno): Pokaz {
    const b = world.buildings.get(id)!
    const p = poseOf(b)
    const turn = p.turn + o.turn
    wSwiecie(p, o, punkt)
    const wneka = s.postaw('okno-wneka', M.wneka)
    const ktos = s.postaw(`popiersie${id % 3}`, () => M.popiersie(id % 3))
    const reka = s.postaw(`reka${id % 3}`, () => M.reka(id % 3))
    const zaslony = [s.postaw('zaslona', M.zaslona), s.postaw('zaslona', M.zaslona)]
    wneka.add(ktos, reka, ...zaslony)
    wneka.position.copy(punkt).addScaledVector(normalna.set(sin(turn), 0, cos(turn)), 0.006)
    wneka.rotation.y = turn
    wneka.scale.set(o.w, o.h, 1)
    // W środku wszystko ma wymiary okna, więc człowieka trzeba rozprostować z powrotem
    const k = min(o.w, o.h) * 1.3
    for (const m of [ktos, reka]) m.scale.set(k / o.w, k / o.h, k)
    const swiatlo = {
      x: punkt.x + sin(turn) * 0.35,
      z: punkt.z + cos(turn) * 0.35,
      y: punkt.y,
      r: 0.9,
      color: '#ffe0a0',
      power: 1.2,
      own: true
    }
    let ciach = false
    return {
      s: 12,
      step(_, wiek) {
        // Wygląda, macha i ciach. Potem nic się nie stało.
        const wyszedl = plynnie(wiek / 0.5) * (1 - plynnie((wiek - 2.8) / 0.3))
        const zaciaga = plynnie((wiek - 2.9) / 0.45)
        const odslania = plynnie((wiek - 10.6) / 1.2)
        const dol = -0.5 + (1 - wyszedl) * -0.5
        // Wychyla się trochę za framugę, inaczej szprosy zasłoniłyby mu oczy
        ktos.position.set(-0.06, dol, 0.012 * wyszedl)
        reka.position.set((0.17 * k) / o.w, dol + (0.2 * k) / o.h, 0.02 + 0.012 * wyszedl)
        reka.rotation.z = -0.35 + sin(wiek * 11) * 0.45
        ktos.visible = reka.visible = wyszedl > 0.05
        zaslony.forEach((z, i) => {
          const bok = i ? 1 : -1
          const szeroko = max(0.06, 0.12 + (zaciaga - odslania) * 0.4)
          z.scale.set(szeroko, 1, 1)
          z.position.set(bok * (0.5 - szeroko / 2), 0, 0.01)
        })
        lamps.flash(swiatlo)
        if (wiek > 0.4 && wiek < 3.2)
          s.mow('firanka', tr('Dzień dobry! Do widzenia!'), wneka.position.x, wneka.position.y + o.h / 2 + 0.22, wneka.position.z)
        if (ciach || wiek < 3) return
        ciach = true
        audio.at('rzut', wneka.position.x, wneka.position.z, {rate: 1.5, volume: 0.6})
      },
      end: () => s.zdejmij(wneka)
    }
  }

  // --- Księżyc ---

  let pukniec = 0
  let puknietoO = 0
  let mina = 0
  function ksiezyc(px: number, py: number): void {
    if (env.night.value < 0.6 || stage.dome.clouds.value > 0.85) return
    const {camera} = stage
    niebo.copy(env.sun.value).multiplyScalar(300).add(camera.getWorldPosition(kamera)).project(camera)
    if (niebo.z > 1) return
    const r = kanwa.getBoundingClientRect()
    const [x, y] = [r.left + ((niebo.x + 1) / 2) * r.width, r.top + ((1 - niebo.y) / 2) * r.height]
    // Promień tarczy na ekranie, z zapasem na gruby palec
    const promien = max(26, ((0.036 * r.height) / 2 / tan((camera.fov * PI) / 360)) * 1.7)
    if (hypot(px - x, py - y) > promien) return
    const now = performance.now()
    pukniec = now - puknietoO > 2500 ? 1 : pukniec + 1
    puknietoO = now
    audio.play('ui-klik', {rate: 0.8 + pukniec * 0.15})
    if (pukniec < 5) return
    pukniec = 0
    mina = 4.5
    audio.play('dzwonek-sklepu', {rate: 0.7})
    s.odkryj('ksiezyc')
  }

  // --- Równe kwoty ---

  function monety(): Pokaz {
    const mesh = new InstancedMesh(s.ksztalt('moneta', M.moneta), WORLD, MONET)
    mesh.frustumCulled = false
    s.scene.add(mesh)
    const [m, q, at, duze] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3()]
    const os = new Vector3(1, 0.3, 0.2).normalize()
    const plasko = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), PI / 2)
    const brzdek = [0.9, 1.3, 1.7, 2.2, 2.8, 3.5]
    return {
      s: 9,
      step(_, wiek) {
        let n = 0
        for (let i = 0; i < MONET; i++) {
          const t = wiek - los(i, 1) * 4
          if (t < 0) continue
          const a = los(i, 2) * PI * 2
          const r = 0.3 + los(i, 3) * 2.6
          const [x, z] = [s.self.x + cos(a) * r, s.self.y + sin(a) * r]
          const h = world.ground(x, z) + 0.05
          // Spada, raz podskakuje i leży
          const spada = 4.6 - 3.4 * t * t
          const skok = t > 1.163 ? max(0, sin(min(PI, (t - 1.163) * 8))) * 0.22 : 0
          const lezy = t > 1.56
          if (lezy) q.copy(plasko)
          else q.setFromAxisAngle(os, t * 9 + i)
          m.compose(at.set(x, h + max(0, spada) + skok, z), q, duze.setScalar(1.5 * max(0.01, min(1, (9 - wiek) * 1.5))))
          mesh.setMatrixAt(n++, m)
        }
        mesh.count = n
        mesh.instanceMatrix.needsUpdate = true
        if (brzdek[0] !== undefined && wiek > brzdek[0])
          audio.at('kasa', s.self.x, s.self.y, {rate: 1 + brzdek.shift()! * 0.12, volume: 0.6})
      },
      end() {
        s.scene.remove(mesh)
        mesh.dispose()
      }
    }
  }

  return {
    update(f) {
      piksele(f)
      karuzela(f)
      firanka(f)
      if (mina) {
        mina = max(0, mina - f.dt)
        const od = 4.5 - mina
        const mruga = od > 1.2 && od < 1.7 ? 1 : od > 2.2 && od < 2.5 ? 1 : 0
        stage.dome.mina.value = min(1, od * 3, mina * 2) * (1 + mruga)
      }
    },

    pokazy: {
      liczby() {
        party.brawo = nextId()
        audio.play('oklaski')
      },
      siodemki() {
        party.brawo = nextId()
        audio.play('awans')
        for (let i = 0; i < 24; i++)
          s.puffs.add(
            s.self.x + (random() - 0.5) * 2,
            world.ground(s.self.x, s.self.y) + 2 + random() * 2,
            s.self.y + (random() - 0.5) * 2,
            {
              kind: 'iskra',
              color: ['#ffd34a', '#fff0a0'][floor(random() * 2)]!,
              size: 0.16,
              vy: -1,
              life: 1.2
            }
          )
        return monety()
      }
    }
  }
}

/** Czy między oknem a kamerą stoi kawałek tego samego domu: dach, komin albo markiza */
function zaslania(p: {shape: Shape; x: number; y: number; z: number; turn: number}, okno: Vector3, kamera: Vector3): boolean {
  const [c, d] = [cos(p.turn), sin(p.turn)]
  const wDomu = (v: Vector3): [number, number, number] => [(v.x - p.x) * c - (v.z - p.z) * d, v.y - p.y, (v.x - p.x) * d + (v.z - p.z) * c]
  const [ox, oy, oz] = wDomu(okno)
  const [kx, ky, kz] = wDomu(kamera)
  const [dx, dy, dz] = [kx - ox, ky - oy, kz - oz]
  const a = p.shape.position
  for (let i = 0; i < a.length; i += 9) {
    const [e1x, e1y, e1z] = [a[i + 3]! - a[i]!, a[i + 4]! - a[i + 1]!, a[i + 5]! - a[i + 2]!]
    const [e2x, e2y, e2z] = [a[i + 6]! - a[i]!, a[i + 7]! - a[i + 1]!, a[i + 8]! - a[i + 2]!]
    const [px, py, pz] = [dy * e2z - dz * e2y, dz * e2x - dx * e2z, dx * e2y - dy * e2x]
    const det = e1x * px + e1y * py + e1z * pz
    if (abs(det) < 1e-9) continue
    const [tx, ty, tz] = [ox - a[i]!, oy - a[i + 1]!, oz - a[i + 2]!]
    const u = (tx * px + ty * py + tz * pz) / det
    if (u < 0 || u > 1) continue
    const [qx, qy, qz] = [ty * e1z - tz * e1y, tz * e1x - tx * e1z, tx * e1y - ty * e1x]
    const v = (dx * qx + dy * qy + dz * qz) / det
    if (v < 0 || u + v > 1) continue
    // Framuga i szprosy tuż przy szybie się nie liczą
    const t = (e2x * qx + e2y * qy + e2z * qz) / det
    if (t > 0.03 && t < 1) return true
  }
  return false
}

function wSwiecie(p: {x: number; y: number; z: number; turn: number}, o: {x: number; y: number; z: number}, out: Vector3): Vector3 {
  return out.set(p.x + o.x * cos(p.turn) + o.z * sin(p.turn), p.y + o.y, p.z - o.x * sin(p.turn) + o.z * cos(p.turn))
}
