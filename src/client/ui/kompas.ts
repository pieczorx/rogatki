/**
 * Kompas na ekranie: ośmiokątna mosiężna puszka z tych samych płaskich ścianek co świat, widziana trochę z góry.
 * Rysuje go zwykłe płótno, bo to kilkadziesiąt trójkątów, a drugi obraz 3D kosztowałby telefon pół klatki.
 */
type Punkt = readonly [x: number, y: number, h: number]
type Barwa = readonly [number, number, number]

/** Kamera patrzy na puszkę pod takim kątem do poziomu */
const KAT = 0.98
const SIN = Math.sin(KAT)
const COS = Math.cos(KAT)
/** Światło z lewej od góry, tak jak na mapie i na wszystkich figurkach */
const SWIATLO: Punkt = [-0.52, -0.38, 0.77]

const MOSIADZ: Barwa = [238, 176, 54]
const CIEN_MOSIADZU: Barwa = [190, 122, 30]
const PIASEK: Barwa = [222, 203, 164]
const GRANAT: Barwa = [48, 84, 146]
const CZERWONY: Barwa = [236, 74, 52]
const SZARY: Barwa = [150, 156, 170]

const BOKOW = 8
const naKole = (i: number, r: number, h: number, obrot = 0): Punkt => {
  const a = (i / BOKOW) * Math.PI * 2 + Math.PI / BOKOW + obrot
  return [Math.sin(a) * r, -Math.cos(a) * r, h]
}

export interface Wskazania {
  /** Obrót tarczy: gdzie jest północ względem góry ekranu, zgodnie z zegarem */
  polnoc: number
  /** Gdzie pokazuje igła, tak samo liczone */
  igla: number
  /** Jest dokąd iść; bez celu igła szarzeje */
  zywa: boolean
}

export function rysujKompas(ctx: CanvasRenderingContext2D, szer: number, wys: number, {polnoc, igla, zywa}: Wskazania): void {
  const skala = szer * 0.44
  /** Mały kompas z telefonu: cztery litery i drobna podziałka zlałyby się w kaszę */
  const maly = szer < 70
  const sx = szer / 2
  const sy = wys * 0.6
  const rzut = ([x, y, h]: Punkt): [number, number] => [sx + x * skala, sy + y * skala * SIN - h * skala * COS]

  const plama = (farba: string, ...p: readonly Punkt[]): void => {
    ctx.beginPath()
    for (const q of p) ctx.lineTo(...rzut(q))
    ctx.closePath()
    ctx.fillStyle = farba
    ctx.fill()
  }
  /** Ścianka w kolorze zależnym od tego, jak łapie światło. Włos obrysu zakleja szpary między sąsiadami. */
  const sciana = (b: Barwa, ...p: readonly Punkt[]): void => {
    const [a, c, d] = p as [Punkt, Punkt, Punkt]
    const [ux, uy, uh] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const [wx, wy, wh] = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]
    let n = [uy * wh - uh * wy, uh * wx - ux * wh, ux * wy - uy * wx] as const
    const dl = Math.hypot(...n) || 1
    // Wszystko, co widać, patrzy w górę albo w stronę ekranu
    const znak = n[2] * SIN + n[1] * COS < 0 ? -1 : 1
    n = [(n[0] / dl) * znak, (n[1] / dl) * znak, (n[2] / dl) * znak]
    const k = 0.56 + 0.56 * Math.max(0, n[0] * SWIATLO[0] + n[1] * SWIATLO[1] + n[2] * SWIATLO[2])
    const farba = `rgb(${b.map(v => Math.round(Math.min(255, v * k))).join(' ')})`
    plama(farba, ...p)
    ctx.strokeStyle = farba
    ctx.lineWidth = 0.6
    ctx.stroke()
  }

  ctx.clearRect(0, 0, szer, wys)
  ctx.lineJoin = 'round'
  const boki = Array.from({length: BOKOW}, (_, i) => i)

  // Cień pod puszką
  ctx.save()
  ctx.filter = 'blur(3px)'
  plama(
    'rgb(9 18 38 / 0.4)',
    ...boki.map((i): Punkt => {
      const [x, y] = naKole(i, 1.04, 0)
      return [x + 0.07, y + 0.12, 0]
    })
  )
  ctx.restore()

  // Uszko na łańcuszek z tyłu
  for (let i = 0; i < 6; i++) {
    const p = (j: number, r: number): Punkt => {
      const a = (j / 6) * Math.PI * 2
      return [Math.sin(a) * r, -1.13 - Math.cos(a) * r * 0.9, 0.2]
    }
    sciana(CIEN_MOSIADZU, p(i, 0.2), p(i + 1, 0.2), p(i + 1, 0.1), p(i, 0.1))
  }
  sciana(MOSIADZ, [-0.13, -1.02, 0.1], [0.13, -1.02, 0.1], [0.1, -0.94, 0.34], [-0.1, -0.94, 0.34])

  // Puszka: ściany, a u dołu szerszy kołnierz
  for (const i of boki) {
    const [a, b] = [naKole(i, 1.02, 0), naKole(i + 1, 1.02, 0)]
    if (a[1] + b[1] < -0.2) continue
    sciana(CIEN_MOSIADZU, a, b, naKole(i + 1, 1.02, 0.12), naKole(i, 1.02, 0.12))
    sciana(MOSIADZ, naKole(i, 0.97, 0.12), naKole(i + 1, 0.97, 0.12), naKole(i + 1, 0.99, 0.32), naKole(i, 0.99, 0.32))
  }

  // Tarcza obraca się razem z kamerą, więc N zawsze patrzy na północ
  const T = 0.27
  plama('rgb(251 243 223)', ...boki.map(i => naKole(i, 0.86, T)))
  const naTarczy = (kat: number, r: number, h = T): Punkt => [Math.sin(kat) * r, -Math.cos(kat) * r, h]
  for (let i = 0; i < 8; i++) {
    const kat = polnoc + (i / 8) * Math.PI * 2
    const glowny = i % 2 === 0
    const r = glowny ? 0.5 : 0.34
    const bok = Math.PI / 8
    // Róża wiatrów z par ścianek: jasnej i ciemnej
    const farby = glowny
      ? ([PIASEK, [196, 172, 128]] as const)
      : ([
          [236, 222, 190],
          [214, 196, 158]
        ] as const)
    sciana(farby[0], naTarczy(kat, r), naTarczy(kat - bok, 0.15), [0, 0, T])
    sciana(farby[1], naTarczy(kat, r), [0, 0, T], naTarczy(kat + bok, 0.15))
  }
  for (let i = 0; i < 24; i++) {
    if (i % 6 === 0 || (maly && i % 3)) continue
    const kat = polnoc + (i / 24) * Math.PI * 2
    const gruby = i % 3 === 0
    const [a, b] = [naTarczy(kat, gruby ? 0.6 : 0.68), naTarczy(kat, 0.77)]
    ctx.beginPath()
    ctx.moveTo(...rzut(a))
    ctx.lineTo(...rzut(b))
    ctx.strokeStyle = gruby ? 'rgb(38 50 82 / 0.75)' : 'rgb(38 50 82 / 0.38)'
    ctx.lineWidth = skala * (gruby ? 0.05 : 0.03)
    ctx.stroke()
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const [i, litera] of (maly ? ['N'] : ['N', 'E', 'S', 'W']).entries()) {
    const [x, y] = rzut(naTarczy(polnoc + (i * Math.PI) / 2, 0.67))
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1, SIN)
    ctx.font = `840 ${skala * (i ? 0.34 : maly ? 0.58 : 0.42)}px 'Sofia Sans Extra Condensed Variable', sans-serif`
    ctx.fillStyle = i ? '#263252' : '#cf3420'
    ctx.fillText(litera, 0, skala * 0.02)
    ctx.restore()
  }

  // Tylna ścianka w środku puszki, a na niej cień kołnierza
  for (const i of boki) {
    const [a, b] = [naKole(i, 0.86, T), naKole(i + 1, 0.86, T)]
    if (a[1] + b[1] > 0.1) continue
    sciana(CIEN_MOSIADZU, a, b, naKole(i + 1, 0.86, 0.42), naKole(i, 0.86, 0.42))
  }

  // Igła: dwa ostrosłupy grzbietem do góry, przód czerwony
  const H = 0.36
  const przod = naTarczy(igla, 0.72, H)
  const tyl = naTarczy(igla + Math.PI, 0.52, H)
  const lewy = naTarczy(igla - Math.PI / 2, 0.16, H)
  const prawy = naTarczy(igla + Math.PI / 2, 0.16, H)
  const szczyt: Punkt = [0, 0, H + 0.13]
  const cien = (p: Punkt): Punkt => [p[0] + 0.06, p[1] + 0.07, T]
  plama('rgb(38 30 16 / 0.3)', cien(przod), cien(prawy), cien(tyl), cien(lewy))
  const [farbaP, farbaT] = zywa ? [CZERWONY, GRANAT] : [SZARY, SZARY]
  // Najpierw ścianki od tyłu, żeby grzbiet je zasłonił
  for (const [b, p, q] of (
    [
      [farbaT, tyl, lewy],
      [farbaT, tyl, prawy],
      [farbaP, przod, lewy],
      [farbaP, przod, prawy]
    ] as const
  ).toSorted((x, y) => x[1][1] + x[2][1] - y[1][1] - y[2][1]))
    sciana(b, p, q, szczyt)
  const [cx, cy] = rzut([0, 0, H + 0.13])
  ctx.beginPath()
  for (let i = 0; i < 6; i++)
    ctx.lineTo(cx + Math.sin((i * Math.PI) / 3) * skala * 0.075, cy + Math.cos((i * Math.PI) / 3) * skala * 0.075 * SIN)
  ctx.closePath()
  ctx.fillStyle = '#ffe08a'
  ctx.fill()

  // Kołnierz: szeroka faza, na której łapie się światło
  for (const i of boki) {
    sciana(MOSIADZ, naKole(i, 1.03, 0.34), naKole(i + 1, 1.03, 0.34), naKole(i + 1, 0.93, 0.44), naKole(i, 0.93, 0.44))
    sciana([255, 206, 92], naKole(i, 0.93, 0.44), naKole(i + 1, 0.93, 0.44), naKole(i + 1, 0.85, 0.43), naKole(i, 0.85, 0.43))
  }
  // Szkło: dwa kanciaste odblaski
  ctx.save()
  ctx.beginPath()
  for (const i of boki) ctx.lineTo(...rzut(naKole(i, 0.85, 0.43)))
  ctx.closePath()
  ctx.clip()
  plama('rgb(255 255 255 / 0.2)', [-0.9, -0.1, 0.43], [-0.1, -0.9, 0.43], [0.16, -0.9, 0.43], [-0.9, 0.16, 0.43])
  plama('rgb(255 255 255 / 0.13)', [-0.9, 0.28, 0.43], [0.28, -0.9, 0.43], [0.36, -0.9, 0.43], [-0.9, 0.36, 0.43])
  ctx.restore()
}
