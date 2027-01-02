import type {AnimalLook} from '../../../shared/characters.ts'
import {tileKey} from '../../../shared/geo.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {naDrodze, PRZEZ_ULICE_MS, type ScenkaCo} from '../../../shared/sekrety/scenki.ts'
import {floorAt} from '../krew.ts'
import {lamps} from '../lamps.ts'
import {dokad, idzie, type Kadr, peron, plynnie, type Punkt, type Rysuj, wGleb, wolne} from './deski.ts'
import {scena} from './podpowiedzi.ts'

// Obraz easter eggów zwierząt

/** Jak daleko od początku prostej; przed startem i za metą idzie się dalej w tę samą stronę */
function prosta(k: Kadr, far: number): {x: number; y: number; kat: number} {
  const [a, b] = k.s.tor as readonly [Punkt, Punkt]
  const kat = dokad(...a, ...b)
  return {x: a[0] + Math.cos(kat) * far, y: a[1] + Math.sin(kat) * far, kat}
}
const zamknij = (k: Kadr): void => {
  if (k.t * 1000 < PRZEZ_ULICE_MS) scena.zajete.add(tileKey(Math.floor(k.s.x), Math.floor(k.s.y)))
}

const KACZATEK = 6
const KACZKA_V = 0.34
function kaczki(k: Kadr): void {
  const {t, d} = k
  zamknij(k)
  for (let i = 0; i <= KACZATEK; i++) {
    const far = (t - 0.5) * KACZKA_V - (i ? 0.1 + i * 0.17 : 0)
    const {x, y, kat} = prosta(k, far)
    const znika = 1 - plynnie(2.15, 2.5, far)
    const krok = Math.sin(t * (i ? 15 : 10) + i)
    d.zoo
      .at(x, floorAt(x, y) + 0.035 * (i ? 0.5 : 1) + Math.abs(krok) * 0.01, y, -kat, (i ? 0.85 : 1.55) * znika * k.jest, 0, krok * 0.14)
      .part(i ? 'kaczatko' : 'kaczka')
  }
  const mama = prosta(k, (t - 0.5) * KACZKA_V)
  k.raz('kwa', 0.8, () => k.graj('kaczka', mama.x, mama.y))
  k.raz('kwa2', 4.5, () => k.graj('kaczka', mama.x, mama.y, {rate: 1.1}))
  k.mow('rodzina', 1, mama.x, mama.y, floorAt(mama.x, mama.y) + 0.5, tr('Kwa. Trzymać się za rączki!'), 3)
}

const JEZ_V = 0.24
function jez(k: Kadr): void {
  const {t, d} = k
  zamknij(k)
  const {x, y, kat} = prosta(k, (t - 0.4) * JEZ_V)
  const h = floorAt(x, y)
  const krok = Math.sin(t * 12)
  const skala = k.jest
  d.zoo.at(x, h + Math.abs(krok) * 0.006, y, -kat, 1.7 * skala, 0, krok * 0.06).part('jez')
  // Znak trzyma bokiem, żeby widziały go auta z obu stron
  k.put('stop', x + Math.cos(kat) * 0.02, y + Math.sin(kat) * 0.02, h + 0.06, {
    kat: kat + Math.PI / 2,
    przechyl: krok * 0.05,
    skala: 1.25 * skala
  })
  k.mow('stop', 1.2, x, y, h + 0.75, tr('Stop! Pieszy na jezdni.'), 3)
  k.mow('dzieki', 9, x, y, h + 0.75, tr('Dziękuję. Szerokiej drogi.'), 2.6)
}

function krowa(k: Kadr): void {
  const {s, t} = k
  const p = peron(s.ref)
  if (!p) return
  const tu = wolne(k, p, (k.los(2) - 0.5) * p.pol, wGleb(p, 0.5))
  const wsiada = s.etap === 1
  const q0 = s.pociag === undefined ? null : k.d.view.trains.spot(s.pociag, 0.8)
  const cel: Punkt = q0 ? [q0.x - Math.cos(p.kuTorom) * 0.1, q0.y - Math.sin(p.kuTorom) * 0.1] : tu
  const far = Math.hypot(cel[0] - tu[0], cel[1] - tu[1])
  const v = Math.max(0.4, far / 2.6)
  const q = wsiada ? idzie(tu, cel, k.e - 0.4, v) : {x: tu[0], y: tu[1], kat: p.kuTorom + 0.5, szybko: 0}
  const skala = k.jest * (wsiada ? 1 - plynnie(far / v + 0.3, far / v + 0.8, k.e) : 1)
  k.put('krowa', q.x, q.y, p.h + (q.szybko ? Math.abs(Math.sin(t * 7)) * 0.025 : 0), {
    kat: q.kat,
    przechyl: q.szybko ? Math.sin(t * 7) * 0.05 : Math.sin(t * 1.2) * 0.015,
    skala: 0.92 * skala
  })
  k.raz('mu', 0.6, () => k.graj('krowa', ...tu))
  k.mow('klasa', 1.2, ...tu, p.h + 0.95, tr('Mu. Druga klasa, przy oknie.'), 3.2)
  if (wsiada) k.mow('ulgowy', 0.3, ...tu, p.h + 0.95, tr('Muuu! To mój!'), 2, k.e)
}
function krowaWysiada(k: Kadr): void {
  const {s, t} = k
  const p = peron(s.ref)
  const q0 = s.pociag === undefined ? null : k.d.view.trains.spot(s.pociag, 0.8)
  if (!p) return
  const naPeronie = wolne(k, p, (k.los(2) - 0.5) * p.pol, wGleb(p, 0.5))
  // Raz wysiadła, więc pociąg może już odjechać
  const stoi = q0 && Math.hypot(q0.x - naPeronie[0], q0.y - naPeronie[1]) < 4 ? q0 : null
  if (k.pamiec.x === undefined) Object.assign(k.pamiec, stoi ? {x: stoi.x, y: stoi.y} : {x: naPeronie[0], y: naPeronie[1]})
  const drzwi: Punkt = [k.pamiec.x!, k.pamiec.y!]
  const q = idzie(drzwi, naPeronie, t - 0.4, 0.4)
  k.put('krowa', q.x, q.y, p.h + (q.szybko ? Math.abs(Math.sin(t * 7)) * 0.025 : 0), {
    kat: q.szybko ? q.kat : p.kuTorom + 2.4,
    przechyl: q.szybko ? Math.sin(t * 7) * 0.05 : 0,
    skala: 0.92 * k.jest
  })
  k.raz('mu', 1.6, () => k.graj('krowa', ...naPeronie))
  k.mow('dojechala', 1.8, ...naPeronie, p.h + 0.95, tr('Mu! Świeża trawa, zgodnie z rozkładem.'), 3.4)
}

/** Nadlatuje kołem, zrzuca trzy listy i odlatuje */
function bocian(k: Kadr): void {
  const {s, t, d} = k
  const obrot = s.kat + t * 0.62
  const r = 1.3 + 5 * (1 - plynnie(0, 4.5, t)) + 6 * plynnie(12.5, 17.5, t)
  const h0 = floorAt(s.x, s.y)
  const h = h0 + 1.25 + 2.6 * (1 - plynnie(0, 4.5, t)) + 3 * plynnie(12.5, 17.5, t)
  const [x, y] = [s.x + Math.cos(obrot) * r, s.y + Math.sin(obrot) * r]
  const kat = obrot + Math.PI / 2
  const beat = Math.sin(t * 8) * 0.55
  const skala = 1.5 * k.jest
  d.zoo
    .at(x, h, y, -kat, skala, 0.08, -0.24)
    .part('bocianLot')
    .part('bocianLewe', 0.01, 0.02, -0.03, beat)
    .part('bocianPrawe', 0.01, 0.02, 0.03, -beat)
  k.put('torba', x, y, h - 0.03, {kat, przechyl: Math.sin(t * 5) * 0.15, skala: 1.15 * k.jest})
  for (let i = 0; i < 3; i++) {
    const kiedy = 5 + i * 2.2
    if (t < kiedy) continue
    const a = s.kat + kiedy * 0.62
    const [lx, ly] = [s.x + Math.cos(a) * 1.3, s.y + Math.sin(a) * 1.3]
    const spada = Math.max(0, 1 - (t - kiedy) / 1.7)
    const buja = Math.sin((t - kiedy) * 6) * spada
    k.put('koperta', lx + buja * 0.16, ly + buja * 0.1, floorAt(lx, ly) + 0.006 + spada * 1.2, {
      kat: a + spada * 4,
      przechyl: buja * 0.7,
      skala: 1.8 * k.jest
    })
    k.raz(`list${i}`, kiedy, () => k.graj('rzut', lx, ly, {volume: 0.5, rate: 1.3}))
  }
  k.raz('klekot', 2.5, () => k.graj('bocian', s.x, s.y))
  k.mow('poczta', 4.2, s.x, s.y, h0 + 1.9, tr('Kle, kle! Polecony!'), 2.6)
  k.mow('rachunek', 9.9, s.x, s.y, h0 + 0.8, tr('Tym razem nie dziecko. Rachunek za prąd.'), 3.2)
}

function kot(k: Kadr): void {
  const {s, t, d} = k
  const q = s.ref === undefined ? null : d.view.trains.dach(s.ref)
  if (!q) return
  const ziewa = Math.max(0, Math.sin(t * 0.35)) ** 20
  const kat = q.angle + Math.sin(t * 0.5) * 0.35
  k.put('kot', q.x, q.y, q.h, {kat, pochyl: ziewa * 0.2, skala: 1.35 * k.jest, wysoko: 1 + Math.sin(t * 2) * 0.015})
  k.put('kociOgon', q.x - Math.cos(kat) * 0.085, q.y - Math.sin(kat) * 0.085, q.h + 0.03, {
    kat: kat + Math.sin(t * 2.3) * 0.45,
    przechyl: Math.sin(t * 1.7) * 0.2,
    skala: 1.35 * k.jest
  })
  k.mow('mrau', 1.5, q.x, q.y, q.h + 0.55, tr('Mrau. Stąd widać wszystkie myszy.'), 3)
}

function dzik(k: Kadr): void {
  const {s, t, d} = k
  const p = peron(s.ref)
  if (!p) return
  const [x, y] = wolne(k, p, (k.los(2) < 0.5 ? -1 : 1) * p.pol * 0.55, wGleb(p, 0.5))
  // Zagląda, czy jedzie, a gdy pociąg stanie, kręci głową: to nie ten
  const nie = s.etap ? Math.sin(k.e * 9) * 0.35 * (1 - plynnie(1.2, 2, k.e)) : 0
  const kat = p.kuTorom + 0.3 + nie + Math.sin(t * 0.6) * 0.3
  const skala = 1.25 * k.jest
  d.zoo.at(x, p.h, y, -kat, skala, Math.sin(t * 1.4) * 0.03).part('dzik')
  for (const [i, lx] of [0.08, 0.08, -0.12, -0.12].entries()) d.zoo.part('dzikNoga', lx, 0.14, i % 2 ? 0.044 : -0.044)
  const [wx, wy] = [x + Math.cos(p.wzdluz) * 0.3, y + Math.sin(p.wzdluz) * 0.3]
  k.put('walizka', wx, wy, p.h, {kat: p.wzdluz + 0.35, skala: 0.72 * k.jest})
  k.raz('chrum', 0.8, () => k.graj('dzik', x, y))
  k.mow('urlop', 1.4, x, y, p.h + 0.75, tr('Chrum. Urlop. Wreszcie miasto.'), 3.2)
  if (s.etap) k.mow(`nie${s.etap}`, 0.5, x, y, p.h + 0.75, tr('To nie mój. Ja na ekspres.'), 2.8, k.e)
}

const KRET: AnimalLook = {animal: 'kret', fur: 0, hat: 'kask', glasses: 'brak', outfit: 'kamizelka'}
function kret(k: Kadr): void {
  const {s, t, k: zostalo} = k
  const skad: Punkt = [s.x - Math.cos(s.kat) * 1.5, s.y - Math.sin(s.kat) * 1.5]
  const dojscie = 1.5 / 0.4
  const wraca = zostalo < 5
  const q = wraca ? idzie([s.x, s.y], skad, 5 - zostalo, 0.4) : idzie(skad, [s.x, s.y], t, 0.4)
  const skala = 0.72 * plynnie(0.4, 1.6, t) * plynnie(0.3, 1.8, zostalo)
  if (skala < 0.02) return
  const stoi = !q.szybko
  k.osoba(0, KRET, q.x, q.y, {
    kat: stoi ? s.kat : q.kat,
    szybko: q.szybko,
    scale: skala,
    gest: stoi && t > dojscie + 2.2 && t < dojscie + 4.4 ? 'salutuje' : stoi && t > dojscie + 9 && t < dojscie + 11 ? 'macha' : null
  })
  const [mx, my] = [s.x + Math.cos(s.kat) * 0.24, s.y + Math.sin(s.kat) * 0.24]
  const rzut = plynnie(dojscie + 0.6, dojscie + 1.2, t)
  if (rzut > 0)
    k.put('srubka', s.x + (mx - s.x) * rzut, s.y + (my - s.y) * rzut, floorAt(mx, my) + 0.01 + Math.sin(rzut * Math.PI) * 0.25, {
      przechyl: rzut < 1 ? rzut * 9 : Math.PI / 2,
      skala: 2 * k.jest
    })
  k.raz('brzdek', dojscie + 1.2, () => k.graj('zbierz', mx, my, {rate: 1.5, volume: 0.6}))
  k.mow('zgubili', dojscie + 1.2, s.x, s.y, floorAt(s.x, s.y) + 0.65, tr('Chyba wypadła z tunelu.'), 3)
  k.mow('spokojnie', dojscie + 5, s.x, s.y, floorAt(s.x, s.y) + 0.65, tr('Pewnie nic ważnego.'), 3)
}

function zubr(k: Kadr): void {
  const {s, t, d} = k
  const tanczy = s.etap === 1 && k.e < 5
  const schodzi = s.etap === 1 ? Math.max(0, k.e - 5.8) : s.etap === 2 ? k.e : 0
  const far = schodzi * 0.55
  const [x, y] = [s.x + Math.cos(s.kat) * far, s.y + Math.sin(s.kat) * far]
  const h = floorAt(x, y)
  const uklon = s.etap === 1 ? plynnie(5, 5.3, k.e) * (1 - plynnie(5.5, 5.9, k.e)) : 0
  const takt = k.e * 6.5
  k.zwierz('bizon', x, y, h + (tanczy ? Math.abs(Math.sin(takt)) * 0.07 : 0), {
    kat: s.kat + (tanczy ? Math.sin(takt * 0.5) * 0.7 : 0),
    skala: 0.95 * k.jest * (1 - plynnie(2.6, 3.4, far)),
    krok: schodzi ? far * 1.6 : tanczy ? k.e * 1.1 : 0,
    glowa: -uklon * 0.7 - (tanczy ? Math.abs(Math.sin(takt)) * 0.25 : 0.12 + Math.sin(t * 0.8) * 0.12),
    kiwa: tanczy ? Math.sin(takt) * 0.25 : Math.sin(t * 0.5) * 0.15,
    przechyl: tanczy ? Math.sin(takt) * 0.13 : 0,
    pochyl: -uklon * 0.15
  })
  if (tanczy)
    k.co('nuty', 0.3, () => {
      d.view.floats.add(x + (Math.random() - 0.5) * 0.5, h + 0.75, y, Math.random() < 0.5 ? '♪' : '♫', 'zarobek', {
        life: 1.3,
        rise: 0.8,
        size: 0.8
      })
      d.view.puffs.add(x, h + 0.04, y, {color: '#d9d0bd', size: 0.1, grow: 1.8, life: 0.6, vy: 0.2})
    })
  k.mow('nierusza', 1, s.x, s.y, h + 1.05, tr('Mrum. Nie schodzę.'), 3)
  k.mow('zachetka', 9, s.x, s.y, h + 1.05, tr('Mrum. Nudno tu. I cicho.'), 3.2)
  if (s.etap === 1) k.mow('brawo', 0.3, s.x, s.y, h + 1.1, tr('O! Moja piosenka!'), 2.6, k.e)
  if (s.etap === 2) k.mow('foch', 0.2, s.x, s.y, h + 1.05, tr('Dobra, dobra. Już idę.'), 2.6, k.e)
}

const PRZECHODZIEN: AnimalLook = {animal: 'bobr', fur: 2, hat: 'kaszkiet', glasses: 'brak', outfit: 'szalik'}
const SPACER_V = 0.4
const KROK_S = 3.6
const CYKL_S = 5
/** Co pięć sekund przechodzień się ogląda, a wtedy lis udaje krzak */
const przeszedl = (t: number): number => {
  const nr = Math.floor(t / CYKL_S)
  return (nr * KROK_S + Math.min(KROK_S, t - nr * CYKL_S)) * SPACER_V
}
function lis(k: Kadr): void {
  const {s, t, d} = k
  if (!s.tor) return
  const u = t % CYKL_S
  const oglada = u > KROK_S
  const far = przeszedl(t)
  const on = naDrodze(s.tor, far + 1.35)
  k.osoba(0, PRZECHODZIEN, on.x, on.y, {
    kat: on.kat + (oglada && u < CYKL_S - 0.25 ? Math.PI * 0.85 : 0),
    szybko: oglada || on.koniec ? 0 : SPACER_V * 1.6,
    scale: k.jest
  })
  const ja = naDrodze(s.tor, far)
  const kryje = oglada ? plynnie(KROK_S, KROK_S + 0.25, u) * (1 - plynnie(CYKL_S - 0.3, CYKL_S, u)) : 0
  const h = floorAt(ja.x, ja.y)
  const beat = t * 9
  const skala = 1.35 * k.jest
  d.zoo.at(ja.x, h - kryje * 0.045 + (oglada ? 0 : Math.abs(Math.sin(beat * 0.5)) * 0.02), ja.y, -ja.kat, skala, kryje * 0.1).part('lis')
  for (const [i, lx] of [0.07, 0.07, -0.08, -0.08].entries())
    d.zoo.part(
      'lisNoga',
      lx,
      0.11,
      i % 2 ? 0.024 : -0.024,
      0,
      kryje ? (i < 2 ? 1 : -1) * kryje : Math.sin(beat + (i === 0 || i === 3 ? 0 : 3.14)) * 0.5
    )
  const [c, n] = [Math.cos(ja.kat), Math.sin(ja.kat)]
  const glowa = {x: ja.x + c * 0.118 * skala, y: ja.y + n * 0.118 * skala, h: h + 0.2 * skala - kryje * 0.045}
  k.put('kapelusz', glowa.x, glowa.y, glowa.h, {kat: ja.kat, skala: 1.15 * k.jest})
  if (kryje > 0.05)
    k.put('gazeta', ja.x + c * 0.3, ja.y + n * 0.3, h + 0.13 * kryje, {kat: ja.kat, pochyl: Math.PI / 2, skala: 0.95 * kryje})
  else k.put('lupa', ja.x + c * 0.27 * skala, ja.y + n * 0.27 * skala, h + 0.09, {kat: ja.kat, skala: 1.2 * k.jest})
  // Latarka w lupie: nocą inaczej nikt by go nie zauważył, a o to w śledzeniu chodzi tylko lisowi
  lamps.flash({x: ja.x + c * 0.5, z: ja.y + n * 0.5, r: 2.1, color: '#ffe2a8', power: (1.5 - kryje) * k.jest})
  for (const [i, tekst] of [
    tr('Podejrzane. Kupił sześć bułek.'),
    tr('Nic nie widzę. Jestem gazetą.'),
    tr('Skręca w prawo. Notuję.')
  ].entries())
    k.mow(`trop${i}`, i * 8.7 + (i === 1 ? 0.3 : 1.2), ja.x, ja.y, h + 0.7, tekst, 3)
}

function bobr(k: Kadr): void {
  const {s, t} = k
  const h = floorAt(s.x, s.y)
  // Patrzy, zapisuje i kręci głową, i tak w kółko
  const u = t % 7
  const nie = u > 4 && u < 6.4 ? Math.sin((u - 4) * 8) * 0.55 : 0
  const pisze = u > 2 && u < 4 ? 1 : 0
  const skala = 1.3 * k.jest
  k.zwierz('bobr', s.x, s.y, h, {kat: s.kat, skala, kiwa: nie, glowa: 0.16 - pisze * 0.5, pochyl: 0.05})
  const [c, n] = [Math.cos(s.kat), Math.sin(s.kat)]
  k.put('helm', s.x + Math.cos(s.kat - nie) * 0.16 * skala, s.y + Math.sin(s.kat - nie) * 0.16 * skala, h + (0.19 - pisze * 0.05) * skala, {
    kat: s.kat - nie,
    pochyl: -pisze * 0.4,
    skala: 1.15 * k.jest
  })
  k.put('podkladka', s.x + c * 0.34 * skala, s.y + n * 0.34 * skala, h + 0.006, {kat: s.kat + Math.PI, pochyl: -0.12, skala: 1.5 * k.jest})
  for (const [i, tekst] of [
    tr('Kto to liczył?'),
    tr('Sosna? Tu? Oj.'),
    tr('Bez ani jednego żeremia pod spodem.'),
    tr('Podpiszę, ale z bólem zęba.')
  ].entries())
    k.mow(`opinia${i}`, 4.1 + i * 7, s.x, s.y, h + 0.75, tekst, 3)
}

export const ZWIERZETA = {
  'kaczki-gesiego': kaczki,
  'jez-ze-stopem': jez,
  'krowa-pasazerka': krowa,
  'krowa-wysiada': krowaWysiada,
  'bocian-listonosz': bocian,
  'kot-na-dachu': kot,
  'dzik-z-walizka': dzik,
  'kret-w-kasku': kret,
  'zubr-na-torach': zubr,
  'lis-detektyw': lis,
  'bobr-rzeczoznawca': bobr
} satisfies Partial<Record<ScenkaCo, Rysuj>>
