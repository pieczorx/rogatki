/**
 * Zapisuje obrazki do udostępniania, ilustrację strony 404 i ikony: node scripts/og.ts [kawałek nazwy]
 * Potrzebuje działającego Vite (adres w WYKOLEJKA) i wspólnej przeglądarki (scripts/foto-serwer.mjs).
 */
import {mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {dirname, resolve} from 'node:path'

const BASE = process.env.WYKOLEJKA ?? 'http://localhost:4700'
const PHOTOS = `http://127.0.0.1:${process.env.FOTO_PORT ?? 4790}`
const only = process.argv[2] ?? ''

interface Job {
  url: string
  width: number
  height: number
  js?: string
  wait?: string
}
/** Zdjęcie strony; zwraca bajty PNG i to, co policzył `js` */
async function shoot(job: Job): Promise<{png: Buffer; result: unknown}> {
  const file = resolve('.podglad/og/surowe.png')
  const answer = await fetch(PHOTOS, {method: 'POST', body: JSON.stringify({wait: '', ...job, file})})
  const {ok, error, logs, result} = (await answer.json()) as {ok: boolean; error?: string; logs: string[]; result?: unknown}
  if (!ok || logs.some(l => l.includes('[błąd strony]') || l.includes('[zdjęcie]'))) throw new Error([error, ...logs].join('\n'))
  const png = readFileSync(file)
  rmSync(file)
  return {png, result}
}

/** Zmniejsza i pakuje w przeglądarce, bo Node sam nie umie JPG ani WebP. Jakość spada, aż plik zmieści się w limicie. */
async function pack(source: string, width: number, height: number, type: string, limit = Infinity, behind = ''): Promise<Buffer> {
  const js = `(async () => {
    const image = new Image()
    image.src = '${source}'
    await image.decode()
    const canvas = document.createElementNS('http://www.w3.org/1999/xhtml', 'canvas')
    canvas.width = ${width}
    canvas.height = ${height}
    const c = canvas.getContext('2d')
    c.imageSmoothingQuality = 'high'
    if ('${behind}') {
      c.fillStyle = '${behind}'
      c.fillRect(0, 0, ${width}, ${height})
      // Telefon sam przycina ikonę do koła albo zaokrąglonego kwadratu, więc znak zostaje w środku
      const edge = ${width} * 0.1
      c.drawImage(image, edge, edge, ${width} - edge * 2, ${height} - edge * 2)
    } else c.drawImage(image, 0, 0, ${width}, ${height})
    for (let q = 0.92; ; q -= 0.04) {
      const data = canvas.toDataURL('${type}', q).split(',')[1]
      if (data.length * 0.75 <= ${limit === Infinity ? 1e9 : limit} || q < 0.4) return data
    }
  })()`
  const {result} = await shoot({url: `${BASE}/ikona.svg`, width: 200, height: 200, js})
  return Buffer.from(String(result), 'base64')
}

const save = (file: string, body: Buffer): void => {
  mkdirSync(dirname(file), {recursive: true})
  writeFileSync(file, body)
  console.log(file, `${Math.round(body.length / 1024)} KB`)
}

async function scene(page: string, file: string, width: number, height: number, type: string, limit: number): Promise<void> {
  if (!file.includes(only)) return
  // Podwójna gęstość i zmniejszenie wygładzają krawędzie lepiej niż sama karta graficzna
  const {png} = await shoot({
    url: `${BASE}/studio/${page}`,
    width: width * 2,
    height: height * 2,
    wait: 'window.makieta?.ready'
  })
  save(file, await pack(`data:image/png;base64,${png.toString('base64')}`, width, height, type, limit))
}

for (const name of ['wykolejka', 'bilet', 'wiki', 'baza', 'ranking'])
  for (const lang of ['en', 'pl']) {
    const wlasna = {wykolejka: 'okladka', bilet: 'bilet'}[name]
    const page = wlasna ? `${wlasna}.html?jezyk=${lang}` : `og.html?co=${name}&jezyk=${lang}`
    await scene(page, `public/og/${name}-${lang}.jpg`, 1200, 630, 'image/jpeg', 175 * 1024)
  }
await scene('og.html?co=404', 'public/obrazy/404.webp', 1600, 900, 'image/webp', 150 * 1024)

/** Plik .ico to spis i gotowe obrazki PNG jeden za drugim */
function ico(images: {size: number; png: Buffer}[]): Buffer {
  const head = Buffer.alloc(6 + images.length * 16)
  head.writeUInt16LE(1, 2)
  head.writeUInt16LE(images.length, 4)
  let at = head.length
  images.forEach(({size, png}, i) => {
    const row = 6 + i * 16
    head.writeUInt8(size, row)
    head.writeUInt8(size, row + 1)
    head.writeUInt16LE(1, row + 4)
    head.writeUInt16LE(32, row + 6)
    head.writeUInt32LE(png.length, row + 8)
    head.writeUInt32LE(at, row + 12)
    at += png.length
  })
  return Buffer.concat([head, ...images.map(i => i.png)])
}

if ('ikony'.includes(only)) {
  const svg = `data:image/svg+xml;base64,${readFileSync('public/ikona.svg').toString('base64')}`
  const icon = (size: number, behind = ''): Promise<Buffer> => pack(svg, size, size, 'image/png', Infinity, behind)
  // Apple zaokrągla rogi samo, a przezroczyste miejsca maluje na czarno
  save('public/ikona-180.png', await icon(180, '#1d3560'))
  save('public/ikona-192.png', await icon(192))
  save('public/ikona-512.png', await icon(512))
  save('public/ikona-maskowana-512.png', await icon(512, '#1d3560'))
  const small = []
  for (const size of [16, 32, 48]) small.push({size, png: await icon(size)})
  save('public/favicon.ico', ico(small))
}
