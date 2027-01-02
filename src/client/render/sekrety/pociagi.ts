import {autoType} from '../../../shared/catalog/auta.ts'
import type {AnimalLook} from '../../../shared/characters.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {ScenkaCo} from '../../../shared/sekrety/scenki.ts'
import {world} from '../../world.ts'
import {podKolem, sizeOf} from '../auta/flota.ts'
import {lamps} from '../lamps.ts'
import {floorAt} from '../krew.ts'
import {type Kadr, peron, plynnie, type Rysuj, wGleb, dokad} from './deski.ts'
import {KOLA, type Rekwizyt} from './modele.ts'
import {OBROT_MS, scena, zakret} from './podpowiedzi.ts'

// Obraz easter eggów pociągów i aut

const KURZ = ['#efe9dc', '#d9d0bd', '#c3b9a4'] as const

/** Auto gracza, z którym to się dzieje, o ile nadal stoi tam, gdzie wylądowało */
const autoTu = (k: Kadr): boolean => {
  const a = k.s.auto === undefined ? undefined : world.autos.get(k.s.auto)
  return a !== undefined && Math.hypot(a.x - k.s.x, a.y - k.s.y) < 0.6
}
/** Scenka z prawdziwym autem kończy się, gdy ktoś nim odjedzie; z tła nikt go nie zabierze */
const gra = (k: Kadr): boolean => k.s.auto === undefined || autoTu(k)
const katAuta = (k: Kadr): number => (k.s.auto === undefined ? k.s.kat + 0.5 : (world.autos.get(k.s.auto)?.angle ?? k.s.kat))
const naKolach = (k: Kadr): number => podKolem(k.s.x, k.s.y, katAuta(k), 0)

/** Wgniecenie na czole pociągu: tam, gdzie ten spotkał się z Cyberklockiem */
function cyberklocek(k: Kadr): void {
  const {s, d} = k
  // Scenka jedzie z pociągiem, a auto zostaje tam, gdzie stanęło
  const [ax, ay] = s.tor?.[0] ?? [s.x, s.y]
  if (s.auto === undefined) k.put('cyberklocek', ax, ay, podKolem(ax, ay, s.kat, 0), {kat: s.kat + 0.5, skala: k.jest})
  k.mow('caly', 1.1, ax, ay, floorAt(ax, ay) + 0.75, tr('Ani ryski.'))
  k.raz('blysk', 0.5, () =>
    d.view.puffs.burst(ax, floorAt(ax, ay) + 0.3, ay, 7, 0.7, ['#ffffff', '#dff3ff'], {kind: 'iskra', size: 0.06, life: 0.8})
  )
  const nos = s.ref === undefined ? null : d.view.trains.nos(s.ref)
  if (!nos) return
  const [c, n] = [Math.cos(nos.angle), Math.sin(nos.angle)]
  k.put('wgniecenie', nos.x + c * 0.012, nos.y + n * 0.012, nos.h, {kat: nos.angle, pochyl: nos.pochyl, skala: 1.15 * k.jest})
  k.mow('auc', 2.4, nos.x, nos.y, nos.h + 0.75, tr('To się wyklepie.'))
}

/** Cztery koła, drzwi, silnik i reszta: skąd wylatują, patrząc od środka auta, i kiedy wracają */
const CZESCI: readonly {co: Rekwizyt; x: number; z: number; h: number; skala?: number; kolo?: boolean}[] = [
  ...KOLA.map(w => ({co: 'kolo' as const, x: w.x, z: w.z, h: w.y, skala: w.skala, kolo: true})),
  {co: 'drzwi', x: 0.02, z: 0.13, h: 0.07},
  {co: 'drzwi', x: 0.02, z: -0.13, h: 0.07},
  {co: 'silnik', x: -0.18, z: 0, h: 0.08},
  {co: 'zderzak', x: 0.24, z: 0, h: 0.05, skala: 0.7},
  {co: 'kolpak', x: 0.1, z: 0.14, h: 0.06, skala: 0.7},
  {co: 'lusterko', x: 0.08, z: -0.14, h: 0.15, skala: 0.7}
]
const ROZPAD = 0.35
const SKLADA = 5
const JEDNA = 0.38

function maluch(k: Kadr): void {
  const {s, t, d} = k
  if (!gra(k)) return
  const [kat, h] = [katAuta(k), naKolach(k)]
  const [c, n] = [Math.cos(kat), Math.sin(kat)]
  const koniec = SKLADA + CZESCI.length * JEDNA + 0.5
  // Dopóki auto leży w częściach, prawdziwe się nie pokazuje
  if (s.auto !== undefined && t < koniec) scena.ukryte.add(s.auto)
  const caly = s.auto !== undefined && t >= koniec
  const podskok = t < ROZPAD ? 0 : Math.max(0, Math.sin((t - ROZPAD) * 6)) * 0.12 * Math.exp(-(t - ROZPAD) * 2.4)
  const skacze = t > koniec - 0.5 ? Math.abs(Math.sin((t - koniec + 0.5) * 6.3)) * 0.06 * Math.exp(-(t - koniec + 0.5) * 2) : 0
  const lezy = t >= ROZPAD && t < SKLADA ? -0.045 : 0
  if (!caly) k.put('malucha', s.x, s.y, h + podskok + skacze + lezy, {kat, skala: k.jest, przechyl: t > ROZPAD && t < SKLADA ? 0.06 : 0})
  CZESCI.forEach((p, i) => {
    if (caly) return
    const wraca = SKLADA + i * JEDNA
    const a = (i / CZESCI.length) * Math.PI * 2 + k.los(i) * 0.8
    const r = 0.5 + k.los(i + 20) * 0.5
    const [mx, my] = [s.x + c * p.x - n * p.z, s.y + n * p.x + c * p.z]
    const [lx, ly] = [s.x + Math.cos(a) * r, s.y + Math.sin(a) * r]
    const out = t < ROZPAD ? 0 : plynnie(ROZPAD, ROZPAD + 0.9, t) * (1 - plynnie(wraca, wraca + JEDNA, t))
    const luk = t < SKLADA ? Math.sin(Math.min(1, Math.max(0, (t - ROZPAD) / 0.9)) * Math.PI) * 0.55 : Math.sin(out * Math.PI) * 0.3
    const plasko = p.kolo ? Math.PI / 2 : 0
    k.put(p.co, mx + (lx - mx) * out, my + (ly - my) * out, h + p.h * (1 - out) + 0.02 * out + luk, {
      kat: kat + (p.kolo && p.z < 0 ? Math.PI : 0) + out * (4 + i),
      przechyl: plasko * out,
      skala: (p.skala ?? 1) * k.jest
    })
    k.raz(`stuk${i}`, wraca + JEDNA * 0.9, () => {
      k.graj('mlotek', s.x, s.y, {volume: 0.5, rate: 0.95 + i * 0.03})
      d.view.puffs.burst(mx, h + 0.1, my, 3, 0.5, ['#ffffff', '#ffe08a'], {kind: 'iskra', size: 0.03, life: 0.4})
    })
  })
  k.raz('bum', ROZPAD, () => {
    k.graj('szczatki', s.x, s.y)
    d.view.puffs.burst(s.x, h + 0.15, s.y, 14, 1.4, KURZ, {size: 0.16, life: 1, vy: 0.8})
  })
  k.mow('niemozliwe', 1.5, s.x, s.y, h + 0.7, tr('Spokojnie. To się składa.'))
  k.mow('gotowe', koniec + 0.1, s.x, s.y, h + 0.7, tr('Została jedna śrubka. Nieważne.'), 3.2)
  k.raz('dumny', koniec, () => k.graj('zbierz', s.x, s.y))
  if (t > koniec) k.put('srubka', s.x + 0.45, s.y + 0.32, floorAt(s.x + 0.45, s.y + 0.32), {skala: 1.5 * k.jest, przechyl: 0.5})
}

const PIEROGOW = 46
const GOLEBI = 9
function pierogi(k: Kadr): void {
  const {s, t, d} = k
  const h0 = floorAt(s.x, s.y)
  if (s.auto === undefined) k.put('tirowicz', s.x, s.y, podKolem(s.x, s.y, s.kat, 0), {kat: s.kat + 0.5, skala: k.jest, przechyl: 0.02})
  const zjedzone = plynnie(12, 40, t)
  for (let i = 0; i < PIEROGOW; i++) {
    const kiedy = 0.1 + (i / PIEROGOW) * 5
    if (t < kiedy || k.los(i + 300) < zjedzone) continue
    const a = k.los(i) * Math.PI * 2
    const r = 0.35 + Math.sqrt(k.los(i + 100)) * 1.7
    const [x, y] = [s.x + Math.cos(a) * r, s.y + Math.sin(a) * r]
    const spada = t - kiedy
    const h = Math.max(0, 3.4 - 2.6 * spada - 2.4 * spada * spada)
    const ziemia = floorAt(x, y)
    const odbicie = h > 0 ? 0 : Math.max(0, Math.sin((spada - 0.75) * 9)) * 0.1 * Math.exp(-Math.max(0, spada - 0.75) * 5)
    k.put('pierog', x, y, ziemia + h + odbicie + 0.004, {
      kat: a * 3 + (h > 0 ? spada * 5 : 0),
      przechyl: h > 0 ? spada * 7 : 0,
      skala: 1.1 * k.jest
    })
    if (i % 4 === 0) k.raz(`plask${i}`, kiedy + 0.75, () => k.graj('krok-trawa', x, y, {volume: 0.5, rate: 0.7}))
  }
  for (let i = 0; i < GOLEBI; i++) {
    const a = (i / GOLEBI) * Math.PI * 2 + k.los(i + 50)
    const przylot = 3.5 + k.los(i + 60) * 5
    const odlot = Math.max(przylot + 6, k.t + k.k - 3.5 + k.los(i + 70))
    if (t < przylot) continue
    const r = 0.5 + k.los(i + 80) * 1.1
    const u = plynnie(przylot, przylot + 2, t) * (1 - plynnie(odlot, odlot + 2.4, t))
    const [x, y] = [s.x + Math.cos(a) * (r + (1 - u) * 6), s.y + Math.sin(a) * (r + (1 - u) * 6)]
    if (u < 0.999) {
      const beat = Math.sin(t * 22 + i) * 0.8
      const kat = a + (t > odlot ? 0 : Math.PI)
      d.zoo.at(x, floorAt(x, y) + (1 - u) * 3.4 + 0.1, y, -kat, 1.9, t > odlot ? 0.35 : -0.25)
      d.zoo.part('ptak').part('ptakLewe', 0.01, 0.01, -0.016, beat).part('ptakPrawe', 0.01, 0.01, 0.016, -beat)
      continue
    }
    const dziobie = Math.max(0, Math.sin(t * 3.1 + i * 1.7)) ** 3
    k.put('golab', x, y, floorAt(x, y), {kat: a + Math.PI + Math.sin(t * 0.5 + i) * 1.2, pochyl: -dziobie * 0.8, skala: 0.42})
  }
  k.mow('pada', 0.9, s.x, s.y, h0 + 1.5, tr('Pada! Z serem i z kapustą!'))
  k.mow('smacznego', 9, s.x + 0.7, s.y, h0 + 0.6, tr('Gruuu. Jest śmietana?'), 3)
}

const SKOREK = 11
function skorki(k: Kadr): void {
  const {s, t} = k
  const ile = t < 1.3 ? Math.ceil((t / 1.3) * SKOREK) : SKOREK
  if (s.auto === undefined && k.s.pociag !== undefined)
    k.put('bananowoz', s.x, s.y, podKolem(s.x, s.y, s.kat, 0), {kat: s.kat + 0.5, skala: k.jest})
  for (let i = 0; i < ile; i++) {
    const a = k.los(i) * Math.PI * 2
    const r = 0.25 + Math.sqrt(k.los(i + 30)) * 0.95
    const leci = Math.min(1, (t - (i / SKOREK) * 1.3) / 0.6)
    const [x, y] = [s.x + Math.cos(a) * r * leci, s.y + Math.sin(a) * r * leci]
    k.put('skorka', x, y, floorAt(x, y) + Math.sin(leci * Math.PI) * 0.5, {kat: a * 2 + (1 - leci) * 8, skala: 0.95 * k.jest})
  }
  scena.skorki.push({x: s.x, y: s.y})
  k.mow('uwaga', 1.4, s.x, s.y, floorAt(s.x, s.y) + 0.8, tr('Ślisko. I pożywnie.'))
}
/** Auto gracza na skórce: jeden obrót, a potem jedzie dalej */
function slizg(k: Kadr): void {
  const {s, t} = k
  if (s.ref === undefined) return
  const u = (t * 1000) / OBROT_MS
  if (u < 1) scena.obrot.set(s.ref, zakret(u))
  k.raz('pisk', 0, () => k.graj('poslizg', s.x, s.y))
  k.co('kurz', 0.12, () => {
    const a = world.autos.get(s.ref!)
    if (a && u < 1) k.d.view.puffs.add(a.x, floorAt(a.x, a.y) + 0.05, a.y, {color: '#efe9dc', size: 0.1, grow: 2, life: 0.6, vy: 0.3})
  })
}

function gruszka(k: Kadr): void {
  const {s, t, d} = k
  if (!gra(k)) return
  const h = floorAt(s.x, s.y)
  if (s.auto !== undefined) scena.ukryte.add(s.auto)
  const kat = katAuta(k)
  k.put('pomnik', s.x, s.y, h - (1 - plynnie(0.1, 1.4, t)) * 0.16, {kat, skala: k.jest})
  const [c, n] = [Math.cos(kat), Math.sin(kat)]
  // Pomnik bez gołębia to tylko beton
  if (t > 4)
    k.put('golab', s.x + c * 0.28, s.y + n * 0.28, h + 0.52 + (1 - plynnie(4, 5.2, t)) * 2, {
      kat: kat + 0.6 + Math.sin(t * 0.4) * 0.8,
      skala: 0.42 * plynnie(4, 4.4, t)
    })
  k.raz('chlup', 0.1, () => {
    k.graj('plusk', s.x, s.y, {rate: 0.6})
    d.view.puffs.burst(s.x, h + 0.4, s.y, 22, 1.5, ['#bdb8ac', '#a9a499', '#8f8a80'], {size: 0.1, grow: 0.8, life: 1, vy: 1.4, fall: 5})
  })
  k.raz('kruszy', t + k.k - 1, () => {
    k.graj('burzenie', s.x, s.y, {volume: 0.7})
    d.view.puffs.burst(s.x, h + 0.3, s.y, 20, 1.6, ['#bdb8ac', '#a9a499', '#d9d4c8'], {size: 0.14, life: 1.2, vy: 1})
  })
  k.mow('sztywno', 2, s.x, s.y, h + 1, tr('Trochę mnie zatkało.'), 3)
}

const nuta = (k: Kadr, i: number): string => (k.los(i) < 0.5 ? '♪' : '♫')
function kapela(k: Kadr): void {
  const {d, f} = k
  k.co('nuty', 0.5, () => {
    for (const id of d.view.trains.near(k.s.x, k.s.y, 24).slice(0, 6)) {
      const q = d.view.trains.spot(id)
      if (q)
        d.view.floats.add(q.x, q.z + d.view.trains.roof(id) + 0.25, q.y, nuta(k, Math.floor(f.now / 97) + id), 'zarobek', {
          life: 1.5,
          rise: 0.9,
          size: 0.9
        })
    }
  })
}

/** Maszynista ekspresu płacze z okna na obie strony */
function lzy(k: Kadr): void {
  const {s, d} = k
  if (s.ref === undefined) return
  const q = d.view.trains.spot(s.ref, 0.35)
  if (!q) return
  const h = q.z + Math.min(0.55, d.view.trains.roof(s.ref) * 0.72)
  const [c, n] = [Math.cos(q.angle), Math.sin(q.angle)]
  k.co('lzy', 0.05, () => {
    for (const m of [1, -1])
      d.view.puffs.add(q.x - n * m * 0.19, h, q.y + c * m * 0.19, {
        color: k.los(Math.floor(k.f.now)) < 0.5 ? '#8fd0f5' : '#c9ebfc',
        size: 0.045,
        grow: 0.6,
        life: 0.8,
        vx: -n * m * 1.1,
        vz: c * m * 1.1,
        vy: 1.2,
        fall: 5,
        drift: 0
      })
  })
  k.mow('buu', 0.5, q.x, q.y, q.z + 1, tr('Buuu! Wyprzedziły mnie dwie osoby i wajcha!'), 3.4)
  k.mow('rozklad', 7, q.x, q.y, q.z + 1, tr('A tak ćwiczyłem przyspieszanie…'), 3.2)
}

const WIDZOWIE: readonly AnimalLook[] = [
  {animal: 'chomik', fur: 1, hat: 'slomkowy', glasses: 'brak', outfit: 'plecak'},
  {animal: 'borsuk', fur: 0, hat: 'kaszkiet', glasses: 'babcia', outfit: 'muszka'},
  {animal: 'zaba', fur: 2, hat: 'beret', glasses: 'brak', outfit: 'sweter'},
  {animal: 'rys', fur: 1, hat: 'bejsbolowka', glasses: 'brak', outfit: 'dres'},
  {animal: 'szop', fur: 3, hat: 'brak', glasses: 'monokl', outfit: 'garnitur'}
]
function zegarek(k: Kadr): void {
  const {s, t, k: zostalo, d} = k
  const p = peron(s.ref)
  if (!p) return
  const [zx, zy] = p.w(Math.min(0.9, p.pol), wGleb(p, 0.8))
  k.put('zegar', zx, zy, p.h, {kat: p.wzdluz + Math.PI, skala: 1.15 * k.jest})
  WIDZOWIE.forEach((look, i) => {
    const [x, y] = p.w(Math.min(0.9, p.pol) - 0.45 - (i % 3) * 0.16, wGleb(p, 0.1 + 0.9 * ((i * 0.37) % 1)))
    const skala = plynnie(i * 0.3, i * 0.3 + 0.5, t) * plynnie(0, 0.6, zostalo)
    if (skala < 0.02) return
    k.osoba(i, look, x, y, {h: p.h, kat: dokad(x, y, zx, zy), activity: 'zdjecie', scale: skala})
  })
  k.co('pstryk', 1.1, () => {
    if (t < 1 || zostalo < 2) return
    k.graj('aparat', zx, zy, {volume: 0.6})
    d.view.puffs.add(zx - 0.3, p.h + 0.4, zy, {color: '#ffffff', size: 0.16, grow: 1.6, life: 0.14})
  })
  k.mow('sekunda', 2, zx, zy, p.h + 1, tr('Co do sekundy! Nikt nam nie uwierzy.'), 3.4)
}

function mis(k: Kadr): void {
  const {s, t, d} = k
  const q = s.ref === undefined ? null : d.view.trains.dach(s.ref)
  if (!q) return
  const {h} = q
  k.put('mis', q.x, q.y, h + Math.max(0, Math.sin(t * 9)) * 0.006, {
    kat: q.angle + 0.5 + Math.sin(t * 0.6) * 0.5,
    przechyl: Math.sin(t * 2.1) * 0.05,
    skala: 1.5 * k.jest
  })
  k.mow('bilet', 1.2, q.x, q.y, h + 0.55, tr('Jeden pluszowy, ulgowy.'), 3)
}

/** Ściana wody wzdłuż peronu, a potem wszyscy długo ociekają */
function ochlapani(k: Kadr): void {
  const {s, t, d} = k
  const p = peron(s.ref)
  if (!p) return
  const ludzie = d.view.people.crowd.naPeronie(s.ref!)
  const wprzod = Math.cos(s.kat - p.wzdluz) >= 0 ? 1 : -1
  for (let i = 0; i < 9; i++) {
    const u = (i / 8 - 0.5) * 2 * p.pol * wprzod
    k.raz(`fala${i}`, 0.05 + i * 0.09, () => {
      const [x, y] = p.w(u, p.od - 0.12)
      const [dx, dy] = [-Math.cos(p.kuTorom), -Math.sin(p.kuTorom)]
      for (let j = 0; j < 12; j++)
        d.view.puffs.add(x, p.h + 0.02, y, {
          color: j % 3 ? '#9fd4ee' : '#eaf7fd',
          size: 0.075,
          grow: 1.5,
          life: 0.9,
          vx: dx * (0.5 + Math.random() * 1.3) + (Math.random() - 0.5) * 0.7,
          vz: dy * (0.5 + Math.random() * 1.3) + (Math.random() - 0.5) * 0.7,
          vy: 1.4 + Math.random() * 1.6,
          fall: 5.5,
          drift: 0
        })
      if (i % 2 === 0) k.graj('plusk', x, y, {volume: 0.8, rate: 0.9 + i * 0.03})
    })
  }
  k.raz('ojej', 0.45, () => {
    for (const o of ludzie) o.actor.hit()
  })
  if (ludzie.length && t > 1)
    k.co('kapie', 0.06, () => {
      const o = ludzie[Math.floor(Math.random() * ludzie.length)]!.doing
      d.view.puffs.add(o.x + (Math.random() - 0.5) * 0.12, o.y + 0.12 + Math.random() * 0.2, o.z + (Math.random() - 0.5) * 0.12, {
        color: '#9fd4ee',
        size: 0.028,
        grow: 0.5,
        life: 0.5,
        fall: 4,
        drift: 0
      })
    })
  const [x, y] = p.w(0, wGleb(p, 0.5))
  k.mow('prysznic', 1.1, x, y, p.h + 0.75, tr('Prysznic był w cenie biletu?'), 3)
}

/** Ile trwa jazda przez wczoraj */
const ZNIKA = 0.25
const WRACA = 1.9
function delorian(k: Kadr): void {
  const {s, t, d} = k
  const a = s.ref === undefined ? undefined : world.autos.get(s.ref)
  const [c, n] = [Math.cos(s.kat), Math.sin(s.kat)]
  const half = autoType('delorean') ? sizeOf('delorean').half * 0.85 : 0.1
  if (a && t > ZNIKA && t < WRACA) scena.ukryte.add(a.info.id)
  // Dwa ogniste ślady, które zostają na drodze tam, gdzie auto zniknęło
  const dlugo = plynnie(0, 0.5, t) * 3.4
  const gasnie = 1 - plynnie(4.2, 6.6, t)
  for (let i = 0; i < 17; i++) {
    const u = i * 0.2
    if (u > dlugo || gasnie <= 0) break
    for (const m of [1, -1]) {
      const [x, y] = [s.x + c * (u - 2.6) - n * m * half, s.y + n * (u - 2.6) + c * m * half]
      const migota = 0.75 + 0.35 * Math.sin(k.f.now / 70 + i * 2.3 + m)
      k.put('plomien', x, y, floorAt(x, y), {kat: i, skala: 0.85 * migota * gasnie, wysoko: 0.9 + 0.3 * Math.sin(k.f.now / 50 + i)})
    }
  }
  if (gasnie > 0.1) lamps.flash({x: s.x - c * 1.2, z: s.y - n * 1.2, r: 3.4, color: '#ff8a2e', power: 1.6 * gasnie})
  const blysk = (x: number, y: number): void => {
    const h = floorAt(x, y) + 0.2
    d.view.puffs.burst(x, h, y, 20, 2.2, ['#ffffff', '#bfeaff', '#7fd0ff'], {kind: 'iskra', size: 0.09, life: 0.6})
    d.view.puffs.add(x, h, y, {color: '#eaf8ff', size: 0.6, grow: 1.8, life: 0.22})
    k.graj('grzmot-daleko', x, y, {volume: 0.7, rate: 1.7})
  }
  k.raz('znika', ZNIKA, () => blysk(s.x, s.y))
  k.raz('wraca', WRACA, () => {
    if (a) blysk(a.x, a.y)
  })
  if (a) {
    k.mow('wczoraj', WRACA + 0.3, a.x, a.y, floorAt(a.x, a.y) + 0.85, tr('Wczoraj też był korek.'), 3)
    if (t > WRACA)
      k.co(
        'dym',
        0.09,
        () =>
          void (
            t < WRACA + 2.5 &&
            d.view.puffs.add(a.x, floorAt(a.x, a.y) + 0.22, a.y, {color: '#eef6fb', size: 0.07, grow: 2, life: 0.9, vy: 0.5})
          )
      )
  }
}

export const POCIAGI = {
  'cyberklocek-caly': cyberklocek,
  'maluch-sam': maluch,
  'deszcz-pierogow': pierogi,
  'skorki-banana': skorki,
  slizg,
  'gruszka-pomnik': gruszka,
  'rytm-trabienia': kapela,
  'drezyna-ekspres': lzy,
  'trzy-co-do-sekundy': zegarek,
  'mis-pasazer': mis,
  ochlapani,
  'delorian-88': delorian
} satisfies Partial<Record<ScenkaCo, Rysuj>>
