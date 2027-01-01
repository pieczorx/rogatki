// Zdjęcie przez wspólną przeglądarkę (scripts/foto-serwer.mjs): node scripts/zdjecie.mjs "<adres>" plik.png [opcje]
//   adres może być skrócony do parametrów makiety: "miejsce=rzeka&pora=zima"
//   --rozmiar 1280x800   --telefon   --js "kod w stronie"   --poczekaj 500   --klawisze "KeyW:800,KeyE:50"
//   --gotowe "wyrażenie, które ma być prawdą"  (domyślnie makieta zgłasza się sama, "" = nie czekaj)
import {resolve} from 'node:path'

const [address, file, ...rest] = process.argv.slice(2)
if (address === undefined || !file) throw new Error('Użycie: node scripts/zdjecie.mjs "<adres albo parametry>" <plik.png> [opcje]')
const option = (name, fallback) => {
  const i = rest.indexOf(`--${name}`)
  return i < 0 ? fallback : (rest[i + 1] ?? '')
}
const phone = rest.includes('--telefon')
const [width, height] = option('rozmiar', phone ? '390x844' : '1280x800')
  .split('x')
  .map(Number)
const base = process.env.WYKOLEJKA ?? 'http://localhost:4710'
const url = address.startsWith('http') ? address : address.startsWith('/') ? base + address : `${base}/studio/makieta.html?${address}`
const response = await fetch(`http://127.0.0.1:${process.env.FOTO_PORT ?? 4790}`, {
  method: 'POST',
  body: JSON.stringify({
    url,
    file: resolve(file),
    width,
    height,
    phone,
    js: option('js'),
    delay: Number(option('poczekaj', 0)),
    wait: option('gotowe', url.includes('makieta.html') ? 'window.makieta?.ready' : ''),
    keys: option('klawisze', '')
      .split(',')
      .filter(Boolean)
      .map(s => [s.split(':')[0], Number(s.split(':')[1] ?? 50)])
  })
})
const result = await response.json()
for (const line of result.logs ?? []) console.log(line)
if (!result.ok) {
  console.log('NIE WYSZŁO:', result.error)
  process.exitCode = 1
} else
  console.log(
    result.file,
    result.stats ? JSON.stringify(result.stats) : '',
    result.result === undefined ? '' : JSON.stringify(result.result)
  )
