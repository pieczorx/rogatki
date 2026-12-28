// Film z pliku scenariusza jednym poleceniem: node scripts/film/film.mjs 07 [--szybko] [--od-nowa] [--bez-lektora]
//   07              początek nazwy pliku z scripts/film/scenariusze, a bez niej wszystkie
//   --szybko        połowa rozdzielczości i 30 klatek, do oceny tempa
//   --od-nowa       nie używa ujęć nagranych wcześniej
//   --bez-lektora   cisza zamiast głosu, nawet gdy klucz już jest
//   --plan          sama oś czasu, bez nagrywania: sprawdza wszystkie scenariusze w kilka sekund
// Bez klucza ElevenLabs wychodzi film próbny: cisza ma długość, jaką zająłby głos, i mówi o tym nazwa pliku.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {zmiksuj} from './dzwiek.mjs'
import {czytaj, gotowa, maKlucz, naOko} from './lektor.mjs'
import {scenariusze} from './scenariusze.mjs'
import {ffmpeg, FOLDER, otworz, REPO} from './studio.mjs'
import {nagrajZGry} from './zgry.mjs'

const argumenty = process.argv.slice(2)
const jest = nazwa => argumenty.includes(`--${nazwa}`)
const szybko = jest('szybko')
const FPS = szybko ? 30 : 60
const [SZER, WYS] = szybko ? [540, 960] : [1080, 1920]
/** Półtora piksela na piksel: krawędzie low poly bez schodków */
const GESTOSC = szybko ? 1 : 1.5
/** Cięcie o tyle przed słowem trafia oko i ucho naraz */
const PRZED_SLOWEM = 0.07
const BT709 = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv']

const samo = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

// --- Oś czasu ---

/** Chwila w filmie: liczba = sekundy od początku kwestii, napis = początek słowa („szlaban”, „szlaban#2”), „koniec” = za ostatnim słowem */
function chwila(k, na, plus = 0) {
  if (na === undefined) return k.od + plus
  if (typeof na === 'number') return k.od + na + plus
  if (Array.isArray(na)) return chwila(k, ...na)
  if (na === 'koniec') return (k.slowa.at(-1)?.do ?? k.do) + plus
  const [slowo, ktore = '1'] = na.split('#')
  // Całe słowo ma pierwszeństwo przed początkiem dłuższego: „Pan” to nie „pana”
  const cale = k.slowa.filter(s => samo(s.s) === samo(slowo))
  const trafione = cale.length ? cale : k.slowa.filter(s => samo(s.s).startsWith(samo(slowo)))
  const s = trafione[Number(ktore) - 1]
  if (!s) throw new Error(`W kwestii „${k.tekst}” nie ma słowa „${na}”`)
  return s.od + plus
}

/** Czas ujęcia po `s` sekundach filmu przy stałym albo zmiennym tempie [[sekunda, tempo], ...] */
function przebieg(tempo, s) {
  if (!Array.isArray(tempo)) return s * (tempo ?? 1)
  let suma = 0
  const w = t => {
    let i = 1
    while (i < tempo.length - 1 && tempo[i][0] < t) i++
    const [a, b] = [tempo[i - 1], tempo[i] ?? tempo[i - 1]]
    const k = b[0] === a[0] ? 1 : Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])))
    return a[1] + (b[1] - a[1]) * k
  }
  const KROK = 1 / 240
  for (let t = 0; t < s - 1e-9; t += KROK) suma += w(t + KROK / 2) * Math.min(KROK, s - t)
  return suma
}

async function osCzasu(sc, atelier) {
  const glosne = maKlucz() && !jest('bez-lektora')
  const zTekstem = sc.kwestie.filter(k => k.tekst)
  let t = 0
  const kwestie = []
  for (const k of sc.kwestie) {
    let g = null
    if (k.tekst) {
      const n = zTekstem.indexOf(k)
      const o = {glos: sc.glos, ustawienia: sc.ustawieniaGlosu, przed: zTekstem[n - 1]?.tekst, po: zTekstem[n + 1]?.tekst}
      g = glosne ? (gotowa(k.tekst, o) ?? (await czytaj(k.tekst, o))) : naOko(k.tekst)
    }
    const od = t
    const przesun = g ? od + (k.przed ?? 0.05) - g.slowa[0].od : 0
    const slowa = g?.slowa.map(s => ({s: s.s, od: s.od + przesun, do: s.do + przesun})) ?? []
    t = Math.max(g ? slowa.at(-1).do + (k.po ?? 0.2) : 0, od + (k.min ?? k.cisza ?? 0))
    kwestie.push({...k, od, do: t, slowa, glos: g?.plik ? {plik: g.plik, t: przesun, trwa: g.slowa.at(-1).do + 0.12} : null})
  }
  const sekund = Math.round(t * FPS) / FPS

  const ujecia = []
  for (const k of kwestie)
    for (const u of k.ujecia ?? []) {
      const start =
        u.na === undefined && u.plus === undefined
          ? k.od
          : chwila(k, u.na, (u.plus ?? 0) - (typeof u.na === 'string' && u.na !== 'koniec' ? PRZED_SLOWEM : 0))
      ujecia.push({...u, k, start: Math.max(0, start)})
    }
  if (!ujecia.length || ujecia[0].start > 0.02) throw new Error(`${sc.id}: film musi zaczynać się ujęciem od zera`)
  for (const [i, u] of ujecia.entries()) {
    u.klatkaOd = Math.round(u.start * FPS)
    u.klatkaDo = i + 1 < ujecia.length ? Math.round(ujecia[i + 1].start * FPS) : Math.round(sekund * FPS)
    if (u.klatkaDo <= u.klatkaOd) throw new Error(`${sc.id}: ujęcie ${i + 1} (${u.u}) kończy się, zanim się zacznie`)
    u.opcje = {pora: sc.pora, ...u.opcje}
    u.spis =
      u.u === 'gra'
        ? {dlugosc: Infinity, chwile: {}, dzwieki: u.dzwieki ?? [], odcisk: JSON.stringify([u.strona, u.kamera])}
        : await atelier.page.evaluate(([n, o]) => window.film.spis(n, o), [u.u, u.opcje])
    let poczatek = u.od ?? 0
    if (u.zgraj) {
      const [nazwa, na, plus = 0] = u.zgraj
      if (u.spis.chwile[nazwa] === undefined) throw new Error(`Ujęcie ${u.u} nie ma chwili ${nazwa}`)
      poczatek = u.spis.chwile[nazwa] - przebieg(u.tempo, chwila(u.k, na, plus) - u.start)
    }
    u.czasy = Array.from({length: u.klatkaDo - u.klatkaOd}, (_, n) => Math.round((poczatek + przebieg(u.tempo, n / FPS)) * 1e5) / 1e5)
    const trwa = u.czasy.at(-1)
    if (trwa > u.spis.dlugosc + 0.75)
      console.log(`[uwaga] ${sc.id}: ${u.u} sięga ${trwa.toFixed(1)} s, a pomyślane jest na ${u.spis.dlugosc} s`)
  }
  return {sc, kwestie, ujecia, sekund, proba: !kwestie.some(k => k.glos)}
}

// --- Obraz ---

const drzewo = sciezka =>
  execFileSync('git', ['rev-parse', `HEAD:${sciezka}`], {cwd: REPO})
    .toString()
    .trim()
/** Modele gry, plan zdjęciowy i pomocnicy ujęć: gdy się zmienią, nagrania są nieaktualne */
const wspolne = () => {
  const ujecia = readFileSync(join(REPO, 'studio/film/ujecia.ts'), 'utf8')
  return [
    readFileSync(join(REPO, 'studio/film/plac.ts'), 'utf8'),
    ujecia.slice(0, ujecia.indexOf('export const UJECIA')),
    drzewo('src/client/render'),
    drzewo('src/strona/klient/landing')
  ].join('\n')
}

async function nagrajUjecie(u, atelier, baza) {
  const klucz = createHash('sha256')
    .update(JSON.stringify([baza, u.u, u.opcje, u.czasy, u.wstecz, u.spis.odcisk, SZER, GESTOSC, FPS]))
    .digest('hex')
    .slice(0, 20)
  const plik = join(FOLDER, 'ujecia', `${u.u}-${klucz}.mkv`)
  if (existsSync(plik) && !jest('od-nowa')) return plik
  const [szer, wys] = [SZER * GESTOSC, WYS * GESTOSC]
  const filtr = [
    'vflip',
    `scale=${SZER}:${WYS}:flags=area:out_color_matrix=bt709:out_range=tv`,
    'format=yuv420p',
    ...(u.wstecz ? ['reverse'] : [])
  ].join(',')
  const roboczy = `${plik}.tmp.mkv`
  await atelier.tasma(
    [
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      `${szer}x${wys}`,
      '-r',
      String(FPS),
      '-i',
      '-',
      '-vf',
      filtr,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '9',
      ...BT709,
      roboczy
    ],
    () =>
      u.u === 'gra'
        ? nagrajZGry(atelier.browser, {
            strona: u.strona,
            kamera: u.kamera,
            czasy: u.czasy,
            szer,
            wys,
            gestosc: GESTOSC,
            adres: atelier.adres,
            korzen: atelier.page.url()
          })
        : atelier.page.evaluate(z => window.film.nagraj(z), {ujecie: u.u, opcje: u.opcje, czasy: u.czasy, szer, wys, adres: atelier.adres})
  )
  renameSync(roboczy, plik)
  return plik
}

// --- Napisy ---

const znakow = slowa => slowa.reduce((n, w) => n + w.s.length + 1, -1)

/** Równe części, żeby na końcu nie migało jedno słowo; „i” albo „w” nie zostaje na końcu wiersza */
function podziel(slowa, ile = Math.ceil(znakow(slowa) / 27)) {
  if (ile < 2 || slowa.length < 2) return [slowa]
  const cel = znakow(slowa) / ile
  let [najlepiej, ciecie] = [Infinity, 1]
  for (let i = 1; i < slowa.length; i++) {
    const zle = Math.abs(znakow(slowa.slice(0, i)) - cel) + (samo(slowa[i - 1].s).length < 3 ? 7 : 0)
    if (zle < najlepiej) [najlepiej, ciecie] = [zle, i]
  }
  return [slowa.slice(0, ciecie), ...podziel(slowa.slice(ciecie), ile - 1)]
}

/** Po kilka słów, tak jak się oddycha: przecinek i kropka zawsze kończą, a długie zdania dzielą się równo */
function linie(k) {
  if (!k.slowa.length || k.napisy === false) return []
  let grupy = []
  if (k.grupy) for (let i = 0, n = 0; i < k.grupy.length; n += k.grupy[i++]) grupy.push(k.slowa.slice(n, n + k.grupy[i]))
  else {
    const zdania = [[]]
    for (const s of k.slowa) {
      zdania.at(-1).push(s)
      if (/[.,!?…:;]["”»]?$/.test(s.s)) zdania.push([])
    }
    // Krótki kawałek po przecinku dokleja się do sąsiada, bo sam mignąłby za szybko
    for (const z of zdania.filter(g => g.length)) {
      const przed = grupy.at(-1)
      if (przed && !/[.!?…]["”»]?$/.test(przed.at(-1).s) && znakow([...przed, ...z]) < 30) przed.push(...z)
      else grupy.push([...z])
    }
    grupy = grupy.flatMap(g => podziel(g))
  }
  return grupy.map(g => ({slowa: g, od: g[0].od - 0.02, do: Math.min(k.do, g.at(-1).do + 0.4), y: k.y}))
}

function plansze(os) {
  const out = []
  for (const k of os.kwestie)
    for (const p of k.plansze ?? []) {
      const od = chwila(k, p.na, p.plus)
      const koniec = p.trwa ? od + p.trwa : p.do === undefined ? k.do : p.do === 'film' ? os.sekund + 1 : chwila(k, p.do)
      const slowa = p.slowa && Object.fromEntries(Object.entries(p.slowa).map(([n, na]) => [n, chwila(k, na)]))
      const punkty = p.punkty?.map(([na, a, b]) => [chwila(k, na), a, b])
      const rusza = p.rusza === undefined ? undefined : chwila(k, p.rusza)
      out.push({...p, od, do: koniec, ...(slowa && {slowa}), ...(punkty && {punkty}), ...(rusza !== undefined && {rusza})})
    }
  return out
}

// --- Dźwięk ---

function efekty(os) {
  const out = []
  for (const u of os.ujecia) {
    if (u.bezDzwieku) continue
    const [poczatek, koniec] = [u.klatkaOd / FPS, u.klatkaDo / FPS]
    const kiedy = t => {
      const i = u.czasy.findIndex(c => c >= t)
      return i < 0 ? null : poczatek + i / FPS
    }
    for (const d of u.spis.dzwieki) {
      if (d.do === undefined ? d.t < u.czasy[0] - 0.18 : d.do <= u.czasy[0]) continue
      const od = kiedy(d.t)
      if (od === null) continue
      const i = Math.max(0, Math.round((od - poczatek) * FPS))
      const tempo = i + 1 < u.czasy.length ? (u.czasy[i + 1] - u.czasy[i]) * FPS : 1
      // Zwolniony obraz obniża też dźwięk, ale tylko trochę: pętla zostałaby pomrukiem, a trzask straciłby uderzenie
      out.push({
        ...d,
        t: od,
        do: d.do === undefined ? undefined : Math.min(koniec, kiedy(d.do) ?? koniec),
        g: (d.g ?? 0) + (u.g ?? 0),
        tempo: (d.tempo ?? 1) * Math.max(d.do === undefined ? 0.85 : 0.55, Math.min(1.12, Math.max(0.01, tempo) ** 0.55))
      })
    }
  }
  for (const k of os.kwestie)
    for (const d of k.dzwieki ?? []) out.push({...d, t: chwila(k, d.na, d.plus), do: d.trwa ? chwila(k, d.na, d.plus) + d.trwa : undefined})
  // Dzwonek przejazdu nie zaczyna się od nowa przy każdym cięciu
  const petle = out.filter(d => d.do !== undefined).sort((a, b) => a.t - b.t)
  for (let i = 0; i < petle.length; i++)
    for (let j = i + 1; j < petle.length; j++) {
      const [a, b] = [petle[i], petle[j]]
      if (a.d === b.d && Math.abs(b.t - a.do) < 0.06 && Math.abs(a.tempo - b.tempo) < 0.15) {
        a.do = b.do
        petle.splice(j--, 1)
      }
    }
  return [...out.filter(d => d.do === undefined), ...petle]
}

async function muzyka(os, atelier) {
  const m = os.sc.muzyka
  if (!m) return null
  const plik = join(FOLDER, 'muzyka', `${m.utwor}-${m.czesc ?? 0}.wav`)
  if (!existsSync(plik)) {
    const dane = Buffer.from(await atelier.page.evaluate(([u, c]) => window.film.muzyka(u, 60, c), [m.utwor, m.czesc ?? 0]), 'base64')
    const surowe = `${plik}.pcm`
    writeFileSync(surowe, dane)
    await ffmpeg(['-f', 's16le', '-ar', '48000', '-ac', '2', '-i', surowe, plik]).koniec
    rmSync(surowe)
  }
  const {tempo, kroki, naCwiartke} = await atelier.page.evaluate(u => window.film.tempo(u), m.utwor)
  const takt = (kroki * 60) / naCwiartke / tempo
  let od = (m.taktow ?? 0) * takt
  const cisze = []
  for (const k of os.kwestie) {
    // Pierwsza miara taktu trafia dokładnie w tę chwilę
    if (k.uderz !== undefined) od += (((0.05 - chwila(k, k.uderz) - od) % takt) + takt) % takt
    if (k.stop) cisze.push([chwila(k, k.stop[0], k.stop[2] ?? 0), chwila(k, k.stop[0], k.stop[2] ?? 0) + k.stop[1]])
  }
  return {plik, od, db: m.db, cisze}
}

// --- Całość ---

const opcje = tekst => tekst.trim().split(/\s+/)
/** Wejścia i kodowanie filmu: ujęcia z listy, napisy surowe na standardowym wejściu, gotowy miks */
const napisyNaObraz = (lista, dzwiek) => [
  ...opcje('-f concat -safe 0 -i'),
  lista,
  ...opcje(`-f rawvideo -pix_fmt rgba -s ${SZER}x${WYS} -r ${FPS} -i - -i`),
  dzwiek,
  '-filter_complex',
  '[1:v]scale=out_color_matrix=bt709:out_range=tv,format=yuva420p[n];[0:v][n]overlay=format=yuv420:shortest=1[v]',
  ...opcje(`-map [v] -map 2:a -r ${FPS} -c:v libx264 -preset ${szybko ? 'veryfast' : 'slow'} -crf 17 -maxrate 24M -bufsize 48M`),
  ...opcje('-profile:v high -pix_fmt yuv420p'),
  ...BT709,
  ...opcje('-c:a aac -b:a 256k -ar 48000 -movflags +faststart')
]

async function zrob(sc, atelier, baza) {
  const zegar = Date.now()
  const os = await osCzasu(sc, atelier)
  if (jest('plan')) {
    console.log(`${sc.id}: ${os.sekund.toFixed(1)} s`)
    for (const u of os.ujecia)
      console.log(`  ${(u.klatkaOd / FPS).toFixed(2).padStart(6)}  ${u.u} ${u.czasy[0].toFixed(2)}–${u.czasy.at(-1).toFixed(2)}`)
    return
  }
  const nazwa = `${sc.id}${os.proba ? '-PROBA-bez-lektora' : ''}${szybko ? '-szybko' : ''}`
  const kosz = join(FOLDER, 'robocze', nazwa)
  mkdirSync(kosz, {recursive: true})

  const pliki = []
  for (const u of os.ujecia) pliki.push(await nagrajUjecie(u, atelier, baza))
  const lista = join(kosz, 'ujecia.txt')
  writeFileSync(lista, pliki.map(p => `file '${p.replaceAll('\\', '/')}'`).join('\n'))

  const dzwiek = join(kosz, 'dzwiek.wav')
  const mowi = os.kwestie.filter(k => k.slowa.length).map(k => [k.slowa[0].od, k.slowa.at(-1).do])
  const glosnosc = await zmiksuj({
    plik: dzwiek,
    sekund: os.sekund,
    glos: os.kwestie.flatMap(k => (k.glos ? [k.glos] : [])),
    mowi,
    efekty: efekty(os),
    muzyka: await muzyka(os, atelier)
  })

  const wszystkie = os.kwestie.flatMap(linie)
  // Napis gaśnie, gdy zaczyna się następny, także z kolejnej kwestii
  const linieFilmu = wszystkie.map((l, i) => ({...l, do: Math.min(l.do, wszystkie[i + 1]?.od ?? Infinity)}))
  const plan = {szer: SZER, wys: WYS, linie: linieFilmu, plansze: plansze(os)}
  const gdzie = join(FOLDER, os.proba ? 'probne' : 'gotowe')
  mkdirSync(gdzie, {recursive: true})
  const plik = join(gdzie, `${nazwa}.mp4`)
  const klatki = Math.round(os.sekund * FPS)
  await atelier.tasma([...napisyNaObraz(lista, dzwiek), plik], () =>
    atelier.page.evaluate(z => window.film.napisy(z), {...plan, adres: atelier.adres, klatki, fps: FPS})
  )

  // Arkusz do obejrzenia: klatka co pół sekundy
  const arkusz = join(gdzie, `${nazwa}-arkusz.jpg`)
  const ile = Math.ceil(os.sekund * 2)
  await ffmpeg([
    '-i',
    plik,
    '-vf',
    `fps=2:round=down,scale=240:-1,tile=8x${Math.ceil(ile / 8)}:padding=6`,
    '-frames:v',
    '1',
    '-q:v',
    '3',
    arkusz
  ]).koniec
  writeFileSync(
    join(kosz, 'os.json'),
    JSON.stringify(
      {
        sekund: os.sekund,
        glosnosc,
        kwestie: os.kwestie.map(k => ({tekst: k.tekst, od: k.od, do: k.do, slowa: k.slowa})),
        ujecia: os.ujecia.map(u => ({u: u.u, od: u.klatkaOd / FPS, do: u.klatkaDo / FPS, czas: [u.czasy[0], u.czasy.at(-1)]}))
      },
      null,
      1
    )
  )
  console.log(
    `${plik}\n  ${os.sekund.toFixed(1)} s, ${glosnosc.lufs} LUFS, szczyt ${glosnosc.szczyt} dB, zrobione w ${Math.round((Date.now() - zegar) / 1000)} s`
  )
  for (const u of os.ujecia)
    console.log(`  ${(u.klatkaOd / FPS).toFixed(2).padStart(6)}  ${u.u} ${u.czasy[0].toFixed(2)}–${u.czasy.at(-1).toFixed(2)}`)
  return plik
}

/** Okładka to osobny kadr z krótkim tytułem: czytelna w siatce profilu, gdzie dolna ćwiartka znika pod licznikiem */
async function okladka(sc, atelier) {
  const {u, t, opcje, tekst, y = 560} = sc.okladka
  const gdzie = join(FOLDER, 'okladki')
  mkdirSync(gdzie, {recursive: true})
  const tlo = join(gdzie, `${sc.id}.tmp.jpg`)
  const napis = join(gdzie, `${sc.id}.tmp.png`)
  writeFileSync(
    tlo,
    Buffer.from(
      await atelier.page.evaluate(z => window.film.kadr(z), {ujecie: u, t, opcje: {pora: sc.pora, ...opcje}, szer: 1080, wys: 1920}),
      'base64'
    )
  )
  const slowa = tekst.split(' ').map((s, i) => ({s, od: i * 0.001, do: 0.01}))
  writeFileSync(
    napis,
    Buffer.from(
      await atelier.page.evaluate(z => window.film.napis(z, 5), {szer: 1080, wys: 1920, plansze: [], linie: [{slowa, od: 0, do: 99, y}]}),
      'base64'
    )
  )
  await ffmpeg(['-i', tlo, '-i', napis, '-filter_complex', 'overlay', '-q:v', '2', join(gdzie, `${sc.id}.jpg`)]).koniec
  for (const p of [tlo, napis]) rmSync(p)
}

for (const f of ['ujecia', 'muzyka', 'robocze']) mkdirSync(join(FOLDER, f), {recursive: true})
const wybrane = argumenty.filter(a => !a.startsWith('--'))
const lista = (wybrane.length ? wybrane : ['']).flatMap(scenariusze)
const atelier = await otworz()
try {
  const baza = createHash('sha256').update(wspolne()).digest('hex')
  for (const sc of lista) {
    if (!jest('same-okladki')) await zrob(sc, atelier, baza)
    if (sc.okladka && !szybko && !jest('plan')) await okladka(sc, atelier)
  }
} finally {
  await atelier.zamknij()
}
