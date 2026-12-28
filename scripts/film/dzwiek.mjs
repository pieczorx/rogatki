// Miks filmu: lektor, dźwięki gry i muzyka gry na jednej osi czasu, na końcu równe -14 LUFS
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {LOOPS} from '../../src/client/audio/names.ts'
import {ffmpeg, REPO} from './studio.mjs'

const HZ = 48_000
const naMoc = db => 10 ** (db / 20)
/** Pliki pętli mają po 0,1 s dźwięku przed pętlą i za nią */
const ZAPAS = 0.1

const wczytane = new Map()
/** Dowolny plik jako przeplatane stereo 48 kHz */
export async function probki(plik) {
  let p = wczytane.get(plik)
  if (!p) {
    const {dane} = await ffmpeg(['-i', plik, '-f', 'f32le', '-ac', '2', '-ar', String(HZ), '-'], {wyjscie: true}).koniec
    wczytane.set(plik, (p = new Float32Array(dane.buffer.slice(dane.byteOffset, dane.byteOffset + dane.byteLength))))
  }
  return p
}
const zGry = nazwa => probki(join(REPO, 'public/dzwieki', `${nazwa}.mp3`))

/** Dokłada dźwięk do ścieżki. `tempo` zmienia wysokość jak na taśmie, więc zwolnienie słychać, a nie tylko widać. */
function doloz(sciezka, z, {t, db = 0, bok = 0, tempo = 1, trwa = Infinity, petla = 0, cisza = 0.012, gasnie = 0.05}) {
  const [l, r] = [naMoc(db) * Math.min(1, 1 - bok), naMoc(db) * Math.min(1, 1 + bok)]
  const ile = z.length / 2
  const poczatek = petla ? ZAPAS * HZ : 0
  const koniec = Math.min(trwa, petla ? Infinity : ile / HZ / tempo)
  const n = Math.floor(koniec * HZ)
  const od = Math.round(t * HZ)
  for (let i = 0; i < n; i++) {
    const cel = od + i
    if (cel < 0) continue
    if (cel * 2 + 1 >= sciezka.length) break
    let x = i * tempo
    if (petla) x = poczatek + (x % (petla * HZ))
    const a = Math.floor(x)
    if (a + 1 >= ile) break
    const f = x - a
    const s = i / HZ
    const k = Math.min(1, s / cisza) * Math.min(1, (koniec - s) / gasnie)
    sciezka[cel * 2] += (z[a * 2] * (1 - f) + z[a * 2 + 2] * f) * l * k
    sciezka[cel * 2 + 1] += (z[a * 2 + 1] * (1 - f) + z[a * 2 + 3] * f) * r * k
  }
}

/** Krzywa ściszania: `ile` decybeli w dół przez cały czas mówienia, łagodnie na brzegach */
function sciszanie(sekund, przedzialy, ile, wejscie = 0.12, wyjscie = 0.35) {
  const co = 480
  const k = new Float32Array(Math.ceil((sekund * HZ) / co) + 2)
  for (let i = 0; i < k.length; i++) {
    const t = (i * co) / HZ
    let glebiej = 0
    for (const [a, b] of przedzialy) glebiej = Math.max(glebiej, Math.min(1, (t - a + wejscie) / wejscie, (b + wyjscie - t) / wyjscie))
    k[i] = naMoc(ile * Math.max(0, glebiej))
  }
  return n => {
    const x = n / co
    const a = Math.floor(x)
    return k[a] + (k[a + 1] - k[a]) * (x - a)
  }
}

const glosnosc = async (plik, filtr = '') => {
  const {log} = await ffmpeg(['-loglevel', 'info', '-i', plik, '-af', `${filtr}ebur128=peak=true`, '-f', 'null', '-']).koniec
  const koniec = log.slice(log.lastIndexOf('Summary:'))
  return {lufs: Number(/I:\s+(-?[\d.]+) LUFS/.exec(koniec)?.[1]), szczyt: Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(koniec)?.[1])}
}

function zapisz(plik, s) {
  const glowa = Buffer.alloc(44)
  const bajtow = s.length * 4
  glowa.write('RIFF', 0)
  glowa.writeUInt32LE(36 + bajtow, 4)
  glowa.write('WAVEfmt ', 8)
  glowa.writeUInt32LE(16, 16)
  glowa.writeUInt16LE(3, 20)
  glowa.writeUInt16LE(2, 22)
  glowa.writeUInt32LE(HZ, 24)
  glowa.writeUInt32LE(HZ * 8, 28)
  glowa.writeUInt16LE(8, 32)
  glowa.writeUInt16LE(32, 34)
  glowa.write('data', 36)
  glowa.writeUInt32LE(bajtow, 40)
  writeFileSync(plik, Buffer.concat([glowa, Buffer.from(s.buffer)]))
}

/**
 * `glos`: [{plik, t}], `mowi`: przedziały mowy, `efekty`: [{t, d, g, do, bok, tempo}] w czasie filmu,
 * `muzyka`: {plik, od, db, cisze: [[od, do]]}. Zwraca plik i zmierzoną głośność.
 */
export async function zmiksuj({plik, sekund, glos, mowi, efekty, muzyka}) {
  const n = Math.ceil(sekund * HZ) * 2
  const [slowa, gra, tlo] = [new Float32Array(n), new Float32Array(n), new Float32Array(n)]
  for (const g of glos) doloz(slowa, await probki(g.plik), {t: g.t, db: 0, trwa: g.trwa})
  for (const e of efekty) {
    const petla = LOOPS[e.d] ?? 0
    const z = await zGry(e.d)
    doloz(gra, z, {
      t: e.t,
      db: e.g ?? 0,
      bok: e.bok ?? 0,
      tempo: e.tempo ?? 1,
      petla,
      trwa: e.do === undefined ? 4 : e.do - e.t,
      gasnie: petla ? 0.12 : 0.3,
      cisza: petla ? 0.06 : 0.002
    })
  }
  if (muzyka) doloz(tlo, await probki(muzyka.plik), {t: -(muzyka.od ?? 0), db: muzyka.db ?? -8, gasnie: 0.9})
  const podMuzyka = sciszanie(sekund, mowi, -8)
  const podGra = sciszanie(sekund, mowi, -4, 0.08, 0.2)
  const przerwy = sciszanie(sekund, muzyka?.cisze ?? [], -60, 0.05, 0.03)
  const razem = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const k = i >> 1
    razem[i] = slowa[i] * 1.15 + gra[i] * podGra(k) * 0.9 + tlo[i] * podMuzyka(k) * przerwy(k)
  }
  const surowy = plik.replace(/\.wav$/, '-surowy.wav')
  zapisz(surowy, razem)
  // Limiter zjada kilka dziesiątych głośności, więc druga próba poprawia pierwszą
  let podnies = -14 - (await glosnosc(surowy)).lufs
  let wynik
  for (let i = 0; i < 3; i++) {
    // Limiter na poczwórnej częstotliwości widzi szczyty między próbkami, które wyszłyby dopiero w telefonie
    const filtr = `volume=${podnies.toFixed(2)}dB,aresample=192000,alimiter=limit=0.8:attack=2:release=60:level=disabled,aresample=${HZ}`
    await ffmpeg(['-i', surowy, '-af', filtr, '-c:a', 'pcm_s24le', '-ar', String(HZ), plik]).koniec
    wynik = await glosnosc(plik)
    if (Math.abs(wynik.lufs + 14) < 0.25) break
    podnies += -14 - wynik.lufs
  }
  return wynik
}
