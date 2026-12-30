// Jedna przeglądarka dla wszystkich zdjęć: node scripts/foto-serwer.mjs. Oszczędza RAM, bo zdjęcia robią się po kolei w jednym Chrome.
// Prosi się ją o zdjęcia przez scripts/zdjecie.mjs.
import {createServer} from 'node:http'
import {mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import {przegladarka} from './przegladarka.mjs'

const PORT = Number(process.env.FOTO_PORT ?? 4790)
let browser = null
const open = async () => {
  if (!browser?.isConnected())
    browser = await przegladarka({
      channel: 'chrome',
      args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio']
    })
  return browser
}

async function shoot({url, file, width = 1280, height = 800, phone = false, wait = 'window.makieta?.ready', js, delay = 0, keys = []}) {
  const context = await (
    await open()
  ).newContext({
    viewport: {width, height},
    deviceScaleFactor: phone ? 2 : 1,
    isMobile: phone,
    hasTouch: phone
  })
  const logs = []
  try {
    // Pad podłączony do komputera sterowałby stroną, której robimy zdjęcie
    await context.addInitScript(() => (navigator.getGamepads = () => []))
    const page = await context.newPage()
    page.on('console', m => (m.type() === 'error' || m.type() === 'warning') && logs.push(`[${m.type()}] ${m.text()}`.slice(0, 900)))
    page.on('pageerror', e => logs.push(`[błąd strony] ${e.stack ?? e.message}`.slice(0, 900)))
    // Plik w połowie zapisu daje błąd 500: czekamy, aż ktoś skończy, zamiast robić zdjęcie pustej strony
    let broken = null
    page.on('response', async r => {
      if (r.status() < 500) return
      const text = await r.text().catch(() => '')
      broken = /Failed to resolve import[^<\\]*|SyntaxError[^<\\]*|\[plugin[^<]*/.exec(text)?.[0]?.slice(0, 300) ?? r.url()
    })
    for (let i = 0; i < 9; i++) {
      broken = null
      logs.length = 0
      await page.goto(url, {waitUntil: 'load', timeout: 40_000})
      await page.waitForTimeout(250)
      if (!broken) break
      await page.waitForTimeout(5000)
    }
    if (broken) return {ok: false, error: `strona się nie wczytuje, bo ktoś jest w trakcie zmian: ${broken}`, logs: []}
    if (wait)
      await page
        .waitForFunction(wait, null, {timeout: 14_000})
        .catch(() => logs.push('[zdjęcie] strona nie zgłosiła gotowości w 14 s, zdjęcie mimo to'))
    let result
    if (js) result = await page.evaluate(js)
    for (const [key, ms] of keys) {
      await page.keyboard.down(key)
      await page.waitForTimeout(ms)
      await page.keyboard.up(key)
    }
    if (delay) await page.waitForTimeout(delay)
    const stats = await page.evaluate(() => {
      const m = window.makieta
      return m?.info ? {fps: Math.round(m.fps), trojkaty: m.info.render.triangles, rysowania: m.info.render.calls} : null
    })
    mkdirSync(dirname(file), {recursive: true})
    await page.screenshot({path: file, timeout: 20_000, ...(file.endsWith('.jpg') ? {type: 'jpeg', quality: 88} : {})})
    return {ok: true, file, result, stats, logs: [...new Set(logs)].slice(0, 12)}
  } catch (error) {
    return {ok: false, error: error.message, logs}
  } finally {
    await context.close().catch(() => undefined)
  }
}

// Trzy zdjęcia naraz: karta graficzna wyrabia, a pamięć nie rośnie
let running = 0
const queue = []
const next = () => {
  while (running < 3 && queue.length) {
    running++
    const {job, done} = queue.shift()
    void shoot(job)
      .then(done)
      .finally(() => {
        running--
        next()
      })
  }
}

createServer((request, response) => {
  let body = ''
  request.on('data', part => (body += part))
  request.on('end', () => {
    const job = JSON.parse(body || '{}')
    if (!job.url) return void response.end('działa')
    queue.push({job, done: result => response.end(JSON.stringify(result))})
    next()
  })
}).listen(PORT, '127.0.0.1', () => console.log(`zdjęcia na porcie ${PORT}`))
