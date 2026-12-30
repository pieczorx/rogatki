// Zdjęcie strony prawdziwym Chrome bez okna: node scripts/foto.mjs <adres> <plik.png> [opcje]
//   --rozmiar 1280x800   --telefon   --czekaj 1500   --js "kod w stronie"   --klawisze "KeyW:800,KeyE:50"
//   --czekaj-na "wyrażenie, które ma być prawdą"   --logi
import {przegladarka} from './przegladarka.mjs'

const [url, file, ...rest] = process.argv.slice(2)
if (!url || !file) throw new Error('Użycie: node scripts/foto.mjs <adres> <plik.png> [opcje]')
const option = (name, fallback) => {
  const i = rest.indexOf(`--${name}`)
  return i < 0 ? fallback : (rest[i + 1] ?? '')
}
const phone = rest.includes('--telefon')
const [width, height] = option('rozmiar', phone ? '390x844' : '1280x800')
  .split('x')
  .map(Number)

// GPU maszyny, bo programowe WebGL rysuje klatkę na sekundę i psuje pomiary
const browser = await przegladarka({channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']})
try {
  const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone})
  const page = await context.newPage()
  if (rest.includes('--logi')) {
    page.on('console', m => console.log(`[${m.type()}]`, m.text()))
  }
  page.on('pageerror', e => console.log('[błąd strony]', e.message))
  await page.goto(url, {waitUntil: 'load', timeout: 20_000})
  const until = option('czekaj-na')
  if (until) await page.waitForFunction(until, null, {timeout: 20_000})
  const js = option('js')
  if (js) {
    const result = await page.evaluate(js)
    if (result !== undefined) console.log(typeof result === 'string' ? result : JSON.stringify(result))
  }
  for (const step of option('klawisze', '').split(',').filter(Boolean)) {
    const [key, ms] = step.split(':')
    await page.keyboard.down(key)
    await page.waitForTimeout(Number(ms ?? 50))
    await page.keyboard.up(key)
  }
  await page.waitForTimeout(Number(option('czekaj', '800')))
  await page.screenshot({path: file})
} finally {
  await browser.close()
}
