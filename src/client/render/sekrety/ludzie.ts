import type {AnimalLook} from '../../../shared/characters.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {ScenkaCo} from '../../../shared/sekrety/scenki.ts'
import {world} from '../../world.ts'
import {floorAt} from '../krew.ts'
import {dokad, idzie, type Kadr, od01, peron, type Peron, plynnie, type Punkt, type Rysuj, wGleb, wolne} from './deski.ts'
import type {Rekwizyt} from './modele.ts'

// Obraz easter eggów ludzi: perony, ławki i gracz, który akurat nic nie robi

const TURYSCI: readonly AnimalLook[] = [
  {animal: 'chomik', fur: 2, hat: 'slomkowy', glasses: 'sloneczne', outfit: 'plecak'},
  {animal: 'zaba', fur: 1, hat: 'bejsbolowka', glasses: 'sloneczne', outfit: 'ponczo'},
  {animal: 'jez', fur: 0, hat: 'slomkowy', glasses: 'brak', outfit: 'plecak'},
  {animal: 'rys', fur: 3, hat: 'kaszkiet', glasses: 'kino', outfit: 'muszka'}
]
const KOLORY: readonly Rekwizyt[] = ['lezakZolty', 'lezakNiebieski', 'lezakCzerwony', 'lezakNiebieski']
const KUCHARZ: AnimalLook = {animal: 'dzik', fur: 1, hat: 'kucharz', glasses: 'brak', outfit: 'kamizelka'}

/** Leżaki, a po dziesięciu minutach także grill. Zwykli podróżni stoją dalej obok i trochę zazdroszczą. */
function lezaki(k: Kadr): void {
  const {s, t, d} = k
  const p = peron(s.ref)
  if (!p) return
  const krok = Math.min(0.62, (p.pol * 2) / 5)
  TURYSCI.forEach((look, i) => {
    const wchodzi = plynnie(i * 0.5, i * 0.5 + 0.5, t) * k.jest
    const [x, y] = p.w((i - 1.5) * krok, wGleb(p, 0.62))
    k.put(KOLORY[i]!, x, y, p.h, {kat: p.kuTorom, skala: 1.25 * wchodzi})
    const [sx, sy] = [x + Math.cos(p.kuTorom) * 0.035, y + Math.sin(p.kuTorom) * 0.035]
    if (wchodzi > 0.05) k.osoba(i, look, sx, sy, {h: p.h + 0.055, kat: p.kuTorom, seat: 'siedzi', pitch: -0.42, scale: wchodzi})
  })
  const [mx, my] = p.w(0, wGleb(p, 0.5))
  k.mow('wygodnie', 2.4, mx, my, p.h + 0.8, tr('Przynajmniej nie wieje.'), 3)
  if ((s.etap ?? 1) < 2) return
  const [gx, gy] = p.w(2.35 * krok > p.pol ? p.pol : 2.35 * krok, wGleb(p, 0.35))
  const jest = plynnie(0, 0.6, k.e) * k.jest
  k.put('grill', gx, gy, p.h, {skala: 1.25 * jest})
  const [kx, ky] = [gx - Math.cos(p.kuTorom) * 0.2, gy - Math.sin(p.kuTorom) * 0.2]
  k.osoba('kucharz', KUCHARZ, kx, ky, {h: p.h, kat: p.kuTorom, scale: jest, gest: Math.floor(t / 9) % 3 === 0 ? 'macha' : null})
  k.co(
    'dymek',
    0.3,
    () => void d.view.puffs.add(gx, p.h + 0.27, gy, {color: '#e6e6ea', size: 0.06, grow: 2.6, life: 1.6, vy: 0.45, drift: 0.25})
  )
  k.mow('kielbaska', 1.4, gx, gy, p.h + 0.85, tr('Kiełbaska będzie przed pociągiem.'), 3.4, k.e)
}

/** Fala idzie tam i z powrotem: każdy wstaje, gdy dojdzie do niego */
const FALA_V = 2.6
function fala(k: Kadr): void {
  const {s, d} = k
  const p = peron(s.ref)
  if (!p || k.k < 1) return
  const [ax, ay] = p.w(-p.pol - 0.4, 0)
  const [c, n] = [Math.cos(p.wzdluz), Math.sin(p.wzdluz)]
  const dlugo = p.pol * 2 + 1.6
  const ludzie = d.view.people.crowd.naPeronie(s.ref!)
  for (const [i, o] of ludzie.entries()) {
    const u = (o.doing.x - ax) * c + (o.doing.z - ay) * n
    for (let raz = 0; raz < 4; raz++) {
      const kiedy = 0.4 + (raz * dlugo + (raz % 2 ? dlugo - u : u)) / FALA_V
      k.raz(`w${i}.${raz}`, kiedy, () => o.actor.gesture('kibicuje'))
      k.raz(`s${i}.${raz}`, kiedy + 0.75, () => {
        if (o.actor.doing === 'gest-kibicuje') o.actor.calm()
      })
    }
  }
  const [x, y] = p.w(0, wGleb(p, 0.5))
  k.mow('fala', 0.5, x, y, p.h + 1, tr('I fala! Walizki też!'), 2.6)
  k.raz('brawa', 0.6, () => k.graj('oklaski', x, y, {volume: 0.7}))
}

const SPOZNIONY: readonly AnimalLook[] = [
  {animal: 'szop', fur: 1, hat: 'brak', glasses: 'brak', outfit: 'garnitur'},
  {animal: 'chomik', fur: 4, hat: 'beret', glasses: 'babcia', outfit: 'szalik'},
  {animal: 'bobr', fur: 0, hat: 'kaszkiet', glasses: 'brak', outfit: 'muszka'},
  {animal: 'borsuk', fur: 2, hat: 'bejsbolowka', glasses: 'brak', outfit: 'dres'}
]
const BIEG = 1.9

function goni(k: Kadr): void {
  const {s, t, d} = k
  const p = peron(s.ref)
  if (!p) return
  const look = SPOZNIONY[s.los % SPOZNIONY.length]!
  const wprzod = Math.cos(s.kat - p.wzdluz) >= 0 ? 1 : -1
  const [od, po] = [-p.pol * wprzod, (p.pol - 0.1) * wprzod]
  const v = wGleb(p, 0.12)
  const dobiegnie = (p.pol * 2) / BIEG
  if (s.co === 'goni-pociag') {
    const o = idzie(p.w(od, v), p.w(po, v), t, BIEG)
    const wraca = t > dobiegnie + 3.2
    const q = wraca ? idzie(p.w(po, v), p.w(od, v), t - dobiegnie - 3.2, 0.7) : o
    k.osoba(0, look, q.x, q.y, {
      h: p.h,
      kat: q.szybko ? q.kat : s.kat,
      szybko: q.szybko,
      run: !wraca,
      carry: 'walizka',
      scale: k.jest,
      gest: q.szybko ? null : t < dobiegnie + 1.4 ? 'macha' : 'placze'
    })
    k.mow('czekaj', 0.3, o.x, o.y, p.h + 0.75, [tr('Stój! Mam bilet!'), tr('Jeszcze ja!'), tr('Chwileczkę!')][s.los % 3]!, 1.8)
    k.mow(
      'trudno',
      dobiegnie + 1.6,
      ...p.w(po, v),
      p.h + 0.75,
      [tr('Jutro wyjdę wcześniej.'), tr('O włos.'), tr('Następny za chwilę. Chyba.')][s.los % 3]!,
      2.4
    )
    return
  }
  // Ten jeden raz na sto: dobiega do ostatnich drzwi i wskakuje w biegu
  const ogon =
    s.pociag === undefined ? null : d.view.trains.spot(s.pociag, Math.max(0.3, (d.view.trains.consist(s.pociag)?.length ?? 1) - 0.4))
  const start = p.w(od, v)
  const skok = 2.4
  if (ogon && t < skok + 0.5) {
    const u = plynnie(0, skok, t)
    const [x, y] = [start[0] + (ogon.x - start[0]) * u, start[1] + (ogon.y - start[1]) * u]
    const w = plynnie(skok - 0.5, skok, t)
    k.osoba(0, look, x, y, {
      h: p.h + Math.sin(w * Math.PI) * 0.22,
      kat: dokad(...start, ogon.x, ogon.y),
      szybko: 2.4,
      run: true,
      scale: k.jest * (1 - plynnie(skok, skok + 0.3, t))
    })
  }
  const [x, y] = p.w(0, wGleb(p, 0.5))
  k.mow('czekaj', 0.2, ...start, p.h + 0.75, tr('Tym razem zdążę!'), 2)
  k.raz('radosc', skok + 0.2, () => {
    k.graj('oklaski', x, y)
    k.graj('zbierz', x, y)
    for (const o of d.view.people.crowd.naPeronie(s.ref!)) o.actor.gesture('kibicuje')
    d.view.puffs.burst(x, p.h + 0.8, y, 26, 1.6, ['#ffc83d', '#e2453c', '#45a7d8', '#45a772'], {
      size: 0.05,
      grow: 0.9,
      life: 1.8,
      vy: 2,
      fall: 2.6,
      kind: 'platek'
    })
  })
  k.mow('brawo', skok + 0.5, x, y, p.h + 1, tr('Zdążył ktoś! Pierwszy raz w historii!'), 3.6)
}

function potancowka(k: Kadr): void {
  const {s, t, d} = k
  const jest = k.jest
  const [mx, my] = [s.x + 0.32, s.y + 0.12]
  k.put('magnetofon', mx, my, floorAt(mx, my) + Math.abs(Math.sin(t * 8)) * 0.02, {kat: 0.6, skala: 1.2 * jest})
  const ludzie = s.ref === undefined ? [] : d.view.people.crowd.naPeronie(s.ref)
  for (const [i, o] of ludzie.entries()) {
    const wstaje = 0.3 + k.los(i) * 1.6
    if (t > wstaje && k.k > 1.5 && o.actor.doing !== 'gest-tanczy') o.actor.gesture('tanczy')
  }
  k.co('nuty', 0.35, () => {
    const o = ludzie.length ? ludzie[Math.floor(Math.random() * ludzie.length)]!.doing : {x: mx, y: floorAt(mx, my), z: my}
    d.view.floats.add(o.x, o.y + 0.5, o.z, Math.random() < 0.5 ? '♪' : '♫', 'zarobek', {life: 1.3, rise: 0.7, size: 0.7})
  })
  k.mow('glosniej', 1.2, mx, my, floorAt(mx, my) + 0.9, tr('Pociąg poczeka. Gramy!'), 2.6)
}

/** Gołąb siada na głowie temu, kto stoi jak słup */
function golab(k: Kadr): void {
  const {s, t, d} = k
  const o = s.ref === undefined ? null : d.view.people.glowa(s.ref)
  if (!o) return
  const odlot = s.etap === 9 ? plynnie(0, 1.8, k.e) : 0
  const leci = (1 - plynnie(0.2, 2.4, t)) * (s.etap === 9 ? 0 : 1) + odlot
  const a = k.los(1) * Math.PI * 2
  const [x, y, h] = [o.x + Math.cos(a) * leci * 5, o.y + Math.sin(a) * leci * 5, o.top + leci * 3]
  if (leci > 0.01) {
    const beat = Math.sin(t * 22) * 0.8
    d.zoo.at(x, h + 0.05, y, -(a + (odlot ? 0 : Math.PI)), 2 * (odlot ? 1 - plynnie(0.8, 1, odlot) * 0.99 : 1), odlot ? 0.3 : -0.2)
    d.zoo.part('ptak').part('ptakLewe', 0.01, 0.01, -0.016, beat).part('ptakPrawe', 0.01, 0.01, 0.016, -beat)
    return
  }
  const patrzy = Math.round(Math.sin(t * 0.7) * 2) * 0.5
  k.put('golab', x, y, h - 0.005, {kat: a + patrzy, pochyl: -(Math.max(0, Math.sin(t * 0.9)) ** 12) * 0.5, skala: 0.46})
  k.mow('gruu', 3, x, y, h + 0.35, tr('Gruuu. Ładny widok.'), 3)
}

function pomnik(k: Kadr): void {
  const {s, t, d} = k
  const o = s.ref === undefined ? null : d.view.people.glowa(s.ref)
  if (!o) return
  const koniec = s.etap === 9
  TURYSCI.slice(0, 3).forEach((look, i) => {
    const a = -0.9 + i * 0.9 + k.los(9) * 6.28
    const cel: Punkt = [s.x + Math.cos(a) * 0.85, s.y + Math.sin(a) * 0.85]
    const zza: Punkt = [s.x + Math.cos(a) * 3, s.y + Math.sin(a) * 3]
    const q = koniec ? idzie(cel, zza, k.e, 1.1) : idzie(zza, cel, t - i * 0.5, 0.95)
    const skala = koniec ? 1 - plynnie(1, 2, k.e) : plynnie(i * 0.5, i * 0.5 + 0.5, t)
    if (skala < 0.02) return
    const foto = !koniec && !q.szybko && t > i * 0.5 + 1
    k.osoba(i, look, q.x, q.y, {
      kat: foto ? dokad(q.x, q.y, s.x, s.y) : q.kat,
      szybko: q.szybko,
      scale: skala,
      activity: foto ? 'zdjecie' : null
    })
  })
  if (koniec) return k.mow('ups', 0.1, s.x, s.y, o.top + 0.7, tr('To się rusza!'), 2, k.e)
  k.co('pstryk', 1.6, () => {
    if (t < 3.5) return
    k.graj('aparat', s.x, s.y, {volume: 0.5})
    const a = Math.random() * 6.28
    d.view.puffs.add(s.x + Math.cos(a) * 0.75, o.top, s.y + Math.sin(a) * 0.75, {color: '#ffffff', size: 0.14, grow: 1.6, life: 0.14})
  })
  const m = od01((t - 5) / 0.8)
  if (t > 5) {
    const a = k.los(9) * 6.28
    const [x, y] = [s.x + Math.cos(a) * (0.8 - m * 0.55), s.y + Math.sin(a) * (0.8 - m * 0.55)]
    k.put('moneta', x, y, floorAt(x, y) + 0.004 + Math.sin(m * Math.PI) * 0.4, {przechyl: m < 1 ? m * 12 : 0, skala: 1.2})
  }
  k.raz('brzdek', 5.8, () => k.graj('kasa', s.x, s.y, {volume: 0.4}))
  k.mow('jakzywy', 3.6, s.x + 0.8, s.y, o.top + 0.5, tr('Jak żywy pomnik! Który to wiek?'), 3)
}

function salut(k: Kadr): void {
  const {s, d} = k
  const q = s.ref === undefined ? null : d.view.trains.spot(s.ref, 0.2)
  if (q) k.mow('czolem', 0.7, q.x, q.y, q.z + d.view.trains.roof(s.ref!) + 0.45, tr('Czołem!'), 2.4)
}

const DOBRY: AnimalLook = {animal: 'borsuk', fur: 1, hat: 'kaszkiet', glasses: 'babcia', outfit: 'sweter'}
/** Ktoś podchodzi na palcach, przykrywa gazetą i idzie dalej */
function gazeta(k: Kadr): void {
  const {s, t, d} = k
  if (t < 0) return
  const o = s.ref === undefined ? null : d.view.people.glowa(s.ref)
  if (!o) return
  const zza: Punkt = [s.x + Math.cos(s.kat) * 3.2, s.y + Math.sin(s.kat) * 3.2]
  const przy: Punkt = [s.x + Math.cos(s.kat) * 0.34, s.y + Math.sin(s.kat) * 0.34]
  const dojscie = 2.86 / 0.75
  const wraca = t > dojscie + 1.6
  const q = wraca ? idzie(przy, zza, t - dojscie - 1.6, 0.75) : idzie(zza, przy, t, 0.75)
  const skala = plynnie(0, 0.5, t) * (1 - plynnie(dojscie + 4.6, dojscie + 5.2, t))
  if (skala > 0.02 && s.etap !== 9)
    k.osoba(0, DOBRY, q.x, q.y, {kat: wraca ? q.kat : dokad(...zza, s.x, s.y), szybko: q.szybko, scale: skala})
  const kladzie = plynnie(dojscie + 0.2, dojscie + 1.1, t)
  const zrywa = s.etap === 9 ? plynnie(0, 1.6, k.e) : 0
  if (kladzie > 0 && zrywa < 1) {
    const g = o
    const [x, y] = [g.x + Math.cos(s.kat) * 0.3 * (1 - kladzie) + zrywa * 1.5, g.y + Math.sin(s.kat) * 0.3 * (1 - kladzie)]
    k.put('gazeta', x, y, g.h + 0.115 + (1 - kladzie) * 0.16 + zrywa * 1.2 + Math.sin(t * 1.9) * 0.006, {
      kat: -g.yaw + Math.PI / 2,
      przechyl: Math.sin(zrywa * 9) * 0.8,
      skala: 1.15 * (1 - plynnie(0.7, 1, zrywa))
    })
  }
  k.mow('cicho', dojscie + 1.3, ...przy, floorAt(...przy) + 0.7, tr('Ciii. Wiadomości z wczoraj.'), 2.6)
}

const BABCIA: AnimalLook = {animal: 'jez', fur: 2, hat: 'beret', glasses: 'babcia', outfit: 'szalik'}

/** Najbliższe drzwi pociągu, licząc od punktu na peronie */
function drzwi(k: Kadr, p: Peron, x: number, y: number): Punkt | null {
  const {s, d} = k
  if (s.pociag === undefined) return null
  const long = d.view.trains.consist(s.pociag)?.length ?? 1
  let best: Punkt | null = null
  let near = Infinity
  for (let b = 0.35; b < long; b += 0.4) {
    const q = d.view.trains.spot(s.pociag, b)
    if (!q) continue
    const far = Math.hypot(q.x - x, q.y - y)
    if (far < near) [near, best] = [far, [q.x - Math.cos(p.kuTorom) * 0.16, q.y - Math.sin(p.kuTorom) * 0.16]]
  }
  return best
}

function babcia(k: Kadr): void {
  const {s, t} = k
  const p = peron(s.ref)
  if (!p) return
  const tu = wolne(k, p, (k.los(2) - 0.5) * p.pol, wGleb(p, 0.55))
  const cel = s.etap ? drzwi(k, p, ...tu) : null
  const q = cel ? idzie(tu, cel, k.e - 0.7, 0.42) : {x: tu[0], y: tu[1], kat: p.kuTorom, szybko: 0}
  const far = cel ? Math.hypot(cel[0] - tu[0], cel[1] - tu[1]) : 0
  const wsiada = cel ? plynnie(far / 0.42 + 0.7, far / 0.42 + 1.3, k.e) : 0
  const skala = k.jest * (1 - wsiada)
  const niesie = cel ? plynnie(0, 0.6, k.e) : 0
  if (skala > 0.02) {
    k.osoba(0, BABCIA, q.x, q.y, {
      h: p.h,
      kat: q.kat,
      szybko: q.szybko,
      scale: skala * 0.95,
      gest: niesie > 0.1 && !q.szybko ? 'kibicuje' : null,
      ...(!cel && {wait: 'zegarek' as const})
    })
    // Nad głową, lekko, jak torebkę
    const [ox, oy] = [Math.cos(p.wzdluz) * 0.24 * (1 - niesie), Math.sin(p.wzdluz) * 0.24 * (1 - niesie)]
    k.put('lodowka', q.x + ox, q.y + oy, p.h + niesie * 0.37 * skala + Math.abs(Math.sin(t * 7)) * 0.012 * niesie, {
      kat: p.kuTorom,
      przechyl: Math.sin(t * 7) * 0.05 * niesie,
      skala: 1.15 * skala
    })
  }
  k.mow('poczekam', 1.5, ...tu, p.h + 0.85, tr('Lodówka? To podręczny.'), 3.2)
  if (s.etap) k.mow('przepraszam', 0.5, ...tu, p.h + 0.95, tr('Przepraszam, wnuczek będzie głodny.'), 3, k.e)
}

const PYTA: AnimalLook = {animal: 'zubr', fur: 0, hat: 'kaszkiet', glasses: 'brak', outfit: 'garnitur'}
function koluszki(k: Kadr): void {
  const {s, t, d} = k
  const p = peron(s.ref)
  if (!p) return
  const wKoluszkach = /koluszk/i.test(world.stations.get(s.ref!)?.name ?? '')
  const ludzie = d.view.people.crowd.naPeronie(s.ref!)
  const CYKL = 7
  const nr = Math.floor(t / CYKL)
  const u = t - nr * CYKL
  const gdzie = (i: number): Punkt => {
    const o = ludzie.length ? ludzie[Math.floor(k.los(i + 40) * ludzie.length)] : undefined
    if (!o) return p.w((k.los(i) - 0.5) * 1.6 * p.pol, wGleb(p, 0.3))
    return [o.doing.x + Math.cos(p.wzdluz) * 0.3, o.doing.z + Math.sin(p.wzdluz) * 0.3]
  }
  // Cel zapamiętany na cały cykl: ludzie wsiadają, a pytający nie może przez to skakać po peronie
  if (k.pamiec.nr !== nr) {
    const [x, y] = gdzie(nr)
    Object.assign(k.pamiec, {nr, zx: k.pamiec.x ?? p.w(-p.pol, wGleb(p, 0.3))[0], zy: k.pamiec.y ?? p.w(-p.pol, wGleb(p, 0.3))[1], x, y})
  }
  const {zx, zy, x, y} = k.pamiec as {zx: number; zy: number; x: number; y: number}
  const q = idzie([zx, zy], [x, y], u, 0.75)
  k.osoba(0, PYTA, q.x, q.y, {
    h: p.h,
    kat: q.szybko ? q.kat : p.wzdluz + Math.PI,
    szybko: q.szybko,
    scale: k.jest,
    ...(!q.szybko && {wait: 'gada' as const})
  })
  const dojdzie = Math.min(4, Math.hypot(x - zx, y - zy) / 0.75)
  if (k.k < 4) return
  k.mow(`pyta${nr}`, nr * CYKL + dojdzie + 0.2, x, y, p.h + 0.9, tr('Czy to do Koluszek?'), 1.9)
  const ODPOWIEDZI = wKoluszkach
    ? [tr('To są Koluszki.'), tr('Już w nich stoimy.'), tr('Bardziej się nie da.')]
    : [tr('Nie, to peron.'), tr('Pytałeś przed chwilą.'), tr('Może kiedyś.'), tr('Z przesiadką w życiu.')]
  k.mow(
    `odp${nr}`,
    nr * CYKL + dojdzie + 1.9,
    x - Math.cos(p.wzdluz) * 0.35,
    y - Math.sin(p.wzdluz) * 0.35,
    p.h + 0.75,
    ODPOWIEDZI[nr % ODPOWIEDZI.length]!,
    2
  )
}

const TRAMWAJ: AnimalLook = {animal: 'bobr', fur: 3, hat: 'cylinder', glasses: 'monokl', outfit: 'muszka'}
function tylem(k: Kadr): void {
  const {s} = k
  const p = peron(s.ref)
  if (!p) return
  const [x, y] = wolne(k, p, (k.los(3) - 0.5) * p.pol * 1.2, wGleb(p, 0.8))
  k.osoba(0, TRAMWAJ, x, y, {h: p.h, kat: p.kuTorom + Math.PI, scale: k.jest, wait: 'zegarek'})
  const TEKSTY = [
    tr('Tramwaj się spóźnia.'),
    tr('Ktoś widział czternastkę?'),
    tr('Za mną coś hałasuje. Pewnie pociąg.'),
    tr('Poczekam. Mam czas od zeszłego roku.')
  ]
  for (let i = 0; i < 5; i++) k.mow(`t${i}`, 1.5 + i * 15, x, y, p.h + 0.85, TEKSTY[i % TEKSTY.length]!, 3.2)
}

const PROGRAMISTA: AnimalLook = {animal: 'kret', fur: 1, hat: 'bejsbolowka', glasses: 'babcia', outfit: 'dres'}
function laptop(k: Kadr): void {
  const {s, t, d} = k
  const p = peron(s.ref)
  if (!p) return
  const [x, y] = wolne(k, p, (k.los(4) < 0.5 ? -1 : 1) * p.pol * 0.6, wGleb(p, 0.72))
  const [c, n] = [Math.cos(p.kuTorom), Math.sin(p.kuTorom)]
  // Ławka jest modelem przodem do +Z, a laptop do +X
  k.put('lawka', x, y, p.h, {kat: p.kuTorom - Math.PI / 2, skala: 0.85 * k.jest})
  k.osoba(0, PROGRAMISTA, x + c * 0.02, y + n * 0.02, {h: p.h + 0.125, kat: p.kuTorom, seat: 'siedzi', scale: k.jest})
  k.put('laptop', x + c * 0.135, y + n * 0.135, p.h + 0.195, {kat: p.kuTorom, skala: 1.05 * k.jest})
  k.co('pisze', 0.9, () => {
    if (k.k > 1 && Math.sin(t * 0.8) > 0) k.graj('ui-klik', x, y, {volume: 0.25, rate: 1.2 + Math.random() * 0.3})
    d.view.puffs.add(x + c * 0.2, p.h + 0.4, y + n * 0.2, {color: '#7cf0c0', size: 0.022, grow: 0.8, life: 0.9, vy: 0.3, kind: 'iskra'})
  })
  const TEKSTY = [tr('Zaraz naprawię.'), tr('U mnie działa.'), tr('Kto zbudował tu rondo?'), tr('Jeszcze jedna poprawka i do domu.')]
  for (let i = 0; i < 5; i++) k.mow(`t${i}`, 1.5 + i * 14, x, y, p.h + 0.8, TEKSTY[i % TEKSTY.length]!, 3)
}

export const LUDZIE = {
  'lezaki-na-peronie': lezaki,
  'fala-na-peronie': fala,
  'goni-pociag': goni,
  'jednak-zdazyl': goni,
  potancowka,
  'golab-na-glowie': golab,
  'zywy-pomnik': pomnik,
  salut,
  'gazeta-na-drzemke': gazeta,
  'babcia-z-lodowka': babcia,
  'do-koluszek': koluszki,
  'czeka-na-tramwaj': tylem,
  'pan-z-laptopem': laptop
} satisfies Partial<Record<ScenkaCo, Rysuj>>
