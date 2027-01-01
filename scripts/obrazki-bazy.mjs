// Obrazki do bazy na stronie: node scripts/obrazki-bazy.mjs [dział…] [--tylko id,id] [--od-nowa]
//   Potrzebuje działającej gry (`npm run dev`, adres w WYKOLEJKA) i scripts/foto-serwer.mjs. Bez opcji dorabia tylko brakujące.
import {existsSync, mkdirSync, readdirSync, statSync, writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const base = process.env.WYKOLEJKA ?? 'http://localhost:4710'
const args = process.argv.slice(2)
const again = args.includes('--od-nowa')
const only = args.includes('--tylko') ? args[args.indexOf('--tylko') + 1].split(',') : null
const wanted = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--tylko')

async function page(address, js, size = [640, 480], wait = 'window.gotowe') {
  const response = await fetch(`http://127.0.0.1:${process.env.FOTO_PORT ?? 4790}`, {
    method: 'POST',
    body: JSON.stringify({url: base + address, file: resolve('.podglad/obrazki.png'), width: size[0], height: size[1], wait, js})
  })
  const result = await response.json()
  if (!result.ok || result.result === undefined) throw new Error(`${address}: ${result.error ?? result.logs?.join('\n')}`)
  return result.result
}

const fileOf = (section, id) => resolve('public/obrazy', section, `${id}.webp`)
const missing = (section, ids) => ids.filter(id => (only ? only.includes(id) : again || !existsSync(fileOf(section, id))))
function save(section, id, url) {
  mkdirSync(resolve('public/obrazy', section), {recursive: true})
  writeFileSync(fileOf(section, id), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))
}

// Krainy i cuda natury mają teren, więc robi je studio krain: rysuje cztery razy więcej pikseli i zmniejsza
const SHOT = `(async () => {
  const from = document.querySelector('#c')
  const {stage} = window.krainy
  // Wysoki cud ma zmieścić się z czubkiem: parametr wyzej podnosi środek obrazu
  stage.shift.y = -Number(new URLSearchParams(location.search).get('wyzej') ?? 0)
  for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame)
  stage.render()
  const to = Object.assign(document.createElement('canvas'), {width: 640, height: 480})
  const x = to.getContext('2d')
  x.imageSmoothingQuality = 'high'
  x.drawImage(from, 0, 0, 640, 480)
  let url
  for (const q of [0.82, 0.74, 0.66, 0.58, 0.5, 0.42]) if ((url = to.toDataURL('image/webp', q)).length * 0.75 < 27000) break
  return url
})()`

const studio = '/studio/obrazki.html'
const {plaskie, teren} = await page(studio, '({plaskie: window.obrazki.lista(), teren: window.obrazki.teren()})')
const sections = wanted.length ? wanted : [...Object.keys(plaskie), ...Object.keys(teren)]
for (const section of sections) {
  const ground = teren[section]
  const ids = missing(section, ground ? Object.keys(ground) : plaskie[section])
  if (ground) {
    for (const id of ids) save(section, id, await page(`/studio/krainy.html?${ground[id]}`, SHOT, [1280, 960], 'window.krainy?.ready'))
  } else {
    // Po kilka naraz, żeby inni czekający na zdjęcia też się doczekali
    for (let i = 0; i < ids.length; i += 12) {
      const made = await page(studio, `window.obrazki.zrob(${JSON.stringify(section)}, ${JSON.stringify(ids.slice(i, i + 12))})`)
      for (const {id, url} of made) save(section, id, url)
    }
  }
  const all = existsSync(resolve('public/obrazy', section)) ? readdirSync(resolve('public/obrazy', section)) : []
  const bytes = all.reduce((sum, f) => sum + statSync(resolve('public/obrazy', section, f)).size, 0)
  console.log(
    `${section}: nowych ${ids.length}, razem ${all.length}, ${(bytes / 1e6).toFixed(2)} MB, średnio ${(bytes / 1000 / Math.max(1, all.length)).toFixed(1)} KB`
  )
}
