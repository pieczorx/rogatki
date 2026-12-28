// Małe obrazki na karty wiki: node scripts/obrazki-wiki.mjs
// Dla każdego public/obrazy/wiki/*.webp robi male/*.webp (480×270)
// i public/og/wiki/*.jpg (1200×630) dla komunikatorów, które nie znają WebP. Z folderem w argumencie najpierw zamienia zdjęcia PNG
// z niego na duże obrazki poradników: node scripts/obrazki-wiki.mjs .podglad/wiki
// Obrazki przelicza przeglądarka, więc musi działać scripts/foto-serwer.mjs.
import {existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

const BIG = 'public/obrazy/wiki'
const SMALL = `${BIG}/male`
const CARDS = 'public/og/wiki'
const PORT = process.env.FOTO_PORT ?? 4790

async function convert(file, width, height, limit, out = 'webp') {
  const type = file.endsWith('.png') ? 'png' : 'webp'
  const source = `data:image/${type};base64,${readFileSync(file).toString('base64')}`
  const js = `(async () => {
    const image = new Image()
    image.src = ${JSON.stringify(source)}
    await image.decode()
    const canvas = Object.assign(document.createElement('canvas'), {width: ${width}, height: ${height}})
    const pen = canvas.getContext('2d')
    pen.imageSmoothingQuality = 'high'
    // Inne proporcje niż w oryginale przycinają górę i dół po równo
    const tall = image.width * ${height} / ${width}
    pen.drawImage(image, 0, (image.height - tall) / 2, image.width, tall, 0, 0, ${width}, ${height})
    for (let quality = 0.82; ; quality -= 0.05) {
      const url = canvas.toDataURL('image/${out}', quality)
      if (url.length * 0.75 < ${limit} || quality < 0.4) return url
    }
  })()`
  const body = JSON.stringify({url: 'about:blank', file: join(process.cwd(), '.podglad/przeliczanie.png'), wait: '', js})
  const answer = await (await fetch(`http://127.0.0.1:${PORT}`, {method: 'POST', body})).json()
  if (!answer.ok) throw new Error(`${file}: ${answer.error}`)
  return Buffer.from(answer.result.split(',')[1], 'base64')
}

for (const dir of [SMALL, CARDS]) mkdirSync(dir, {recursive: true})
const from = process.argv[2]
if (from)
  for (const file of readdirSync(from).filter(f => f.endsWith('.png')))
    writeFileSync(join(BIG, file.replace('.png', '.webp')), await convert(join(from, file), 1200, 675, 88_000))
// Gotowe i nowsze od oryginału zostają, więc po dodaniu jednego poradnika liczy się tylko jego obrazek
const made = f => (existsSync(f) ? statSync(f).mtimeMs : 0)
const cardOf = f => join(CARDS, f.replace('.webp', '.jpg'))
const stale = f => Math.min(made(join(SMALL, f)), made(cardOf(f))) < made(join(BIG, f))
const files = readdirSync(BIG).filter(f => f.endsWith('.webp') && stale(f))
const work = files.values()
const worker = async () => {
  for (const file of work) {
    const small = await convert(join(BIG, file), 480, 270, 24_000)
    const card = await convert(join(BIG, file), 1200, 630, 90_000, 'jpeg')
    writeFileSync(join(SMALL, file), small)
    writeFileSync(cardOf(file), card)
    console.log(file, `${Math.round(small.length / 1024)} KB`, `${Math.round(card.length / 1024)} KB`)
  }
}
await Promise.all([worker(), worker(), worker(), worker()])
