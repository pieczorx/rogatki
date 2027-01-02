// Mierzy płynność prawdziwej, zbudowanej gry w mieście z scripts/wielkie-miasto.ts:
//   node scripts/plynnosc.mjs <baza.db> <folder ze zbudowaną grą> [opcje]
//   --sceny centrum,jazda,lot,kabina,port,rejs,mapa,panele,pora   --sekund 12   --boty 340
//   --cpu 4            procesor tyle razy wolniejszy     --niska   --telefon
//   --profil           które funkcje zajmują klatkę i co było w najdłuższych (najczytelniej na wersji z `vite build --minify false`)
//   --profil-wejscia   to samo od otwarcia strony do gotowej okolicy
//   --czekaj 25        tyle sekund między gotową okolicą a pomiarem, żeby tłum zdążył się zejść
//   --shadery          wypisuje też te, które powstały przy wejściu
//   --pamiec 20        z --sceny jazda: 20 minut jazdy w kółko i co zostaje w pamięci po każdym kursie
//   --zapis plik.json  wszystkie liczby do pliku         --zdjecia folder
//   --port 4910        strona, a serwer gry na następnym  --kopia folder   skąd wziąć serwer gry
// Pracuje na kopii bazy, więc każdy przebieg zaczyna się w tym samym świecie. Co znaczą liczby: docs/WYDAJNOSC.md
// Ma własną przeglądarkę, bo wspólna (foto-serwer.mjs) nie umie zwolnić procesora ani zrobić profilu.
import {fork, spawn} from 'node:child_process'
import {copyFileSync, createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs'
import {createServer, request} from 'node:http'
import {constants as os, setPriority, tmpdir} from 'node:os'
import {extname, join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {brotliCompressSync, constants} from 'node:zlib'
import {przegladarka} from './przegladarka.mjs'

const args = process.argv.slice(2)
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? fallback : args[i + 1]
}
const flag = name => args.includes(`--${name}`)
const sleep = ms => new Promise(done => setTimeout(done, ms))

// --- Boty: osobny proces ---

/** Ludzie z tej samej bazy: chodzą wokół swojego miejsca, a kierowcy jeżdżą tam i z powrotem po prostej ulicy */
async function boty(plan, address, count) {
  const {io} = await import('socket.io-client')
  const parser = await import('socket.io-msgpack-parser')
  for (const [n, bot] of plan.boty.slice(0, count).entries()) {
    const socket = io(address, {transports: ['websocket'], parser, forceNew: true})
    let {x, y} = bot
    let a = n * 1.7
    let t = n
    socket.on('connect', () => socket.emit('wejdz', bot.klucz, {name: `bot-${n}`, look: null, country: 'pl'}))
    socket.on('witaj', w => {
      ;({x, y} = w.me)
      if (bot.auto) socket.emit('zrob', {t: 'wsiadz-auto', auto: bot.auto}, () => undefined)
      setInterval(() => {
        if (bot.auto) {
          t += 0.1
          const far = 4.8 * Math.sin(t / 1.6)
          socket.volatile.emit(
            'kieruj',
            bot.x + Math.cos(bot.angle) * far,
            bot.y + Math.sin(bot.angle) * far,
            bot.angle,
            3 * Math.cos(t / 1.6)
          )
          return
        }
        if (Math.random() < 0.05) a += (Math.random() - 0.5) * 3
        // Kto odszedł za daleko, wraca, żeby tłum został na swoim miejscu
        if (Math.hypot(x - bot.x, y - bot.y) > 12) a = Math.atan2(bot.y - y, bot.x - x)
        x += Math.cos(a) * 0.2
        y += Math.sin(a) * 0.2
        socket.volatile.emit('idz', x, y, false)
      }, 100)
    })
    socket.on('takt', (_motion, packs) => {
      for (const pack of packs)
        for (const [name, first] of JSON.parse(pack.toString()))
          if (name === 'ja' && first.x !== undefined) {
            ;({x, y} = first)
            a += 2.2
          }
    })
    await sleep(12)
  }
  process.send('gotowe')
}

// --- W stronie ---

/** Podsłuchuje klatki: kiedy były, ile trwał ich kod i ile liczyła je karta graficzna */
function podsluch({klucz, jakosc}) {
  localStorage.setItem('wykolejka-klucz', klucz)
  if (!localStorage.getItem('wykolejka-profil'))
    localStorage.setItem('wykolejka-profil', JSON.stringify({quality: jakosc, sound: 0, music: 0}))
  // Pad podłączony do komputera sterowałby pomiarem
  navigator.getGamepads = () => []
  const m = {klatki: [], shadery: [], dlugie: [], gpu: [], karta: null, wolne: [], czekaja: [], mierz: false, przed: null, swiat: 0}
  window.pomiar = m
  const real = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const gl = real.call(this, type, ...rest)
    // Ekran startowy rysuje na swoim płótnie i porzuca je, więc liczy się ostatnie
    if (type === 'webgl2' && gl && m.gl !== gl && this.classList.contains('swiat')) {
      Object.assign(m, {gl, wolne: [], czekaja: []})
      m.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      m.karta = info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
      // Shader skompilowany dopiero przy pierwszym użyciu zatrzymuje klatkę, więc trzeba wiedzieć, który i kiedy
      const link = gl.linkProgram.bind(gl)
      gl.linkProgram = program => {
        m.shadery.push({at: Math.round(performance.now()), program})
        link(program)
      }
    }
    return gl
  }
  const raf = window.requestAnimationFrame.bind(window)
  // Dwie nazwy na zmianę, bo profil inaczej skleja klatki, między którymi nie było przerwy
  const parzysta = (run, at) => run(at)
  const nieparzysta = (run, at) => run(at)
  window.requestAnimationFrame = real =>
    raf(at => {
      const run = now => (m.klatki.length % 2 ? parzysta : nieparzysta)(real, now)
      if (!m.mierz) return run(at)
      const {gl, ext} = m
      let query = null
      let last = m.klatki.at(-1)
      if (last?.at !== at) {
        m.klatki.push((last = {at, js: 0, rys: 0, troj: 0}))
        if (ext && m.czekaja.length < 8) {
          query = m.wolne.pop() ?? gl.createQuery()
          gl.beginQuery(ext.TIME_ELAPSED_EXT, query)
        }
      }
      const from = performance.now()
      m.przed?.()
      run(at)
      last.js += performance.now() - from
      const info = window.wykolejka?.info()
      if (info) {
        if (info.calls) m.swiat ||= Math.round(performance.now())
        last.rys = Math.max(last.rys, info.calls)
        last.troj = Math.max(last.troj, info.triangles)
      }
      if (query) {
        gl.endQuery(ext.TIME_ELAPSED_EXT)
        m.czekaja.push(query)
      }
      while (m.czekaja.length && gl.getQueryParameter(m.czekaja[0], gl.QUERY_RESULT_AVAILABLE)) {
        const q = m.czekaja.shift()
        if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) m.gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6)
        m.wolne.push(q)
      }
    })
  new PerformanceObserver(list => {
    if (!m.mierz) return
    for (const e of list.getEntries())
      m.dlugie.push({
        at: Math.round(e.startTime),
        ms: Math.round(e.duration),
        kto: e.scripts.map(s => `${s.sourceFunctionName || s.invoker} ${Math.round(s.duration)}`).slice(0, 4)
      })
  }).observe({type: 'long-animation-frame'})
}

// --- Sceny ---

/** Nazwy shaderów, które powstały od ostatniego wyzerowania listy */
const noweShadery = page =>
  page.evaluate(() => {
    const {programs} = window.wykolejka.stage.renderer.info
    return window.pomiar.shadery.map(({at, program}) => {
      const p = programs.find(q => q.program === program)
      const own = p?.cacheKey.split(',').at(-1).slice(0, 40).replace(/\s+/g, ' ')
      return {at, co: p ? `${p.name || p.type} ${own}` : 'już porzucony'}
    })
  })
const krok = (page, action) => page.evaluate(a => window.wykolejka.act(a), action)

/** Dopóki okolica się buduje, nie ma czego mierzyć */
async function spokoj(page, ms = 1500) {
  await page.waitForFunction(
    () => window.wykolejka.ui.phase === 'gra' && window.wykolejka.world.chunks.size > 9 && !window.wykolejka.ground.busy,
    null,
    {
      timeout: 300_000
    }
  )
  await sleep(ms)
  await page.waitForFunction(() => !window.wykolejka.ground.busy, null, {timeout: 300_000})
}
const zGory = (page, far) => page.evaluate(d => (window.wykolejka.stage.distance = d), far)

/** `kto` to osoba z bazy, `przed` ustawia scenę, a `w` porusza nią przez cały pomiar */
const SCENY = {
  centrum: {kto: 'centrum', przed: page => zGory(page, 30)},
  lot: {
    kto: 'centrum',
    przed: page => zGory(page, 74),
    w: page => page.evaluate(() => (window.pomiar.przed = () => window.wykolejka.stage.rotate(0.006)))
  },
  // Duża mapa otwarta nad miastem i zbliżana bez przerwy: liczy się, ile zabiera jej świat pod spodem
  mapa: {
    kto: 'centrum',
    przed: async page => {
      await zGory(page, 30)
      await page.evaluate(() => (window.wykolejka.ui.panel = {kind: 'mapa'}))
      await sleep(2500)
    },
    w: page =>
      page.evaluate(() => {
        const c = document.querySelector('.arkusz-mapy canvas')
        const {left, top, width, height} = c.getBoundingClientRect()
        const [clientX, clientY] = [left + width / 2, top + height / 2]
        let n = 0
        window.pomiar.przed = () =>
          c.dispatchEvent(new WheelEvent('wheel', {deltaY: Math.sin(n++ / 40) * 14, clientX, clientY, bubbles: true, cancelable: true}))
      }),
    po: page => page.evaluate(() => (window.wykolejka.ui.panel = null))
  },
  port: {kto: 'port', przed: page => zGory(page, 30)},
  // Z daleka widać całe jezioro, a na nim promy w uproszczonych modelach
  rejs: {
    kto: 'port',
    przed: page => zGory(page, 74),
    w: page => page.evaluate(() => (window.pomiar.przed = () => window.wykolejka.stage.rotate(0.006)))
  },
  jazda: {
    kto: 'jazda',
    przed: async (page, plan) => {
      const r = await krok(page, {t: 'wsiadz-auto', auto: plan.auto})
      if (!r.ok) throw new Error(`auto: ${JSON.stringify(r)}`)
      await sleep(2500)
    },
    w: async (page, plan) => {
      // Gaz jest wciśnięty naprawdę, a automat tylko trzyma auto na pasie i nie daje mu utknąć w korku
      await page.keyboard.down('KeyW')
      await page.evaluate(koniec => {
        const {world, ui} = window.wykolejka
        const a = world.autos.get(ui.me.auto)
        const at = {x: a.x, y: a.y}
        let last = performance.now()
        window.pomiar.cofniec = 0
        world.on('moved', x => {
          if (window.pomiar.own) return
          window.pomiar.cofniec++
          at.x = x
        })
        window.pomiar.przed = () => {
          const now = performance.now()
          at.x = Math.min(koniec.x - 8, at.x + (Math.min(100, now - last) / 1000) * 10)
          last = now
          a.tangle = 0
          window.pomiar.own = true
          world.emit('moved', at.x, at.y)
          window.pomiar.own = false
        }
      }, plan.koniec)
    },
    po: async page => {
      await page.keyboard.up('KeyW')
      const {x, cofniec} = await page.evaluate(() => ({x: window.wykolejka.self.x, cofniec: window.pomiar.cofniec}))
      console.log(`\n  auto dojechało do x=${x.toFixed(0)}, serwer cofnął je ${cofniec} razy`)
    }
  },
  kabina: {
    kto: 'kabina',
    przed: async (page, plan) => {
      const r = await krok(page, {t: 'wsiadz', train: plan.pociag})
      if (!r.ok) throw new Error(`pociąg: ${JSON.stringify(r)}`)
      await sleep(1500)
      while (!(await page.evaluate(() => window.wykolejka.ui.view === 'oczy'))) {
        await page.keyboard.press('KeyV')
        await sleep(200)
      }
      await sleep(2500)
    },
    w: page => page.keyboard.down('KeyW'),
    po: async (page, plan) => {
      await page.keyboard.up('KeyW')
      console.log(`\n  pociąg dojechał do x=${await page.evaluate(() => window.wykolejka.self.x.toFixed(0))} z ${plan.od.x + 12}`)
    }
  }
}

/**
 * Wycieki: auto jeździ tam i z powrotem przez całe miasto, więc kawałki mapy bez przerwy przychodzą i odchodzą, a po drodze otwierają się
 * panele i zmienia pora. Po każdym przejeździe widać, ile zostało po sprzątaniu, w tym samym miejscu i przy tej samej porze.
 */
async function pamiec(page, cdp, plan, minut) {
  await SCENY.jazda.w(page, plan)
  await page.evaluate(koniec => {
    const {world, self} = window.wykolejka
    const od = self.x
    const at = {x: od, y: self.y, w: 1}
    let last = performance.now()
    window.pomiar.kursy = 0
    window.pomiar.mierz = true
    window.pomiar.przed = () => {
      const now = performance.now()
      at.x += (Math.min(100, now - last) / 1000) * 14 * at.w
      last = now
      if (at.x > koniec.x - 8) at.w = -1
      if (at.x < od && at.w < 0) {
        at.w = 1
        window.pomiar.kursy++
      }
      window.pomiar.own = true
      world.emit('moved', at.x, at.y)
      window.pomiar.own = false
      window.pomiar.klatki.length = window.pomiar.gpu.length = window.pomiar.dlugie.length = 0
    }
  }, plan.koniec)
  const zdarzenia = [...Object.values(PANELE), ...Object.values(PORY)]
  const start = Date.now()
  let kursy = -1
  for (let i = 0; Date.now() - start < minut * 60_000; i++) {
    await page.evaluate(zdarzenia[i % zdarzenia.length])
    await sleep(2500)
    await page.evaluate(() => (window.wykolejka.ui.panel = null))
    const teraz = await page.evaluate(() => window.pomiar.kursy)
    if (teraz === kursy) continue
    kursy = teraz
    await page.evaluate(PORY.dzien)
    await cdp.send('HeapProfiler.collectGarbage')
    const {usedSize, backingStorageSize = 0} = await cdp.send('Runtime.getHeapUsage')
    const {metrics} = await cdp.send('Performance.getMetrics')
    const ile = name => metrics.find(q => q.name === name).value
    const {geometries, textures} = await page.evaluate(() => window.wykolejka.stage.renderer.info.memory)
    console.log(
      `  po ${cut((Date.now() - start) / 60_000)} min, kurs ${kursy}: obiekty ${cut(usedSize / 1048576, 0)} MB, bufory ${cut(backingStorageSize / 1048576, 0)} MB, geometrie ${geometries}, tekstury ${textures}, elementy strony ${ile('Nodes')}, słuchacze ${ile('JSEventListeners')}`
    )
  }
  await SCENY.jazda.po(page)
}

/** Rzeczy, które dzieją się raz: liczy się najdłuższa klatka po każdej z nich */
const PANELE = {
  sklep: () => {
    const {world, ui, self} = window.wykolejka
    const near = [...world.stations.values()]
      .filter(s => s.layer === 'bus')
      .sort((a, b) => Math.hypot(a.x - self.x, a.y - self.y) - Math.hypot(b.x - self.x, b.y - self.y))
    ui.panel = {kind: 'sklep', station: near[0].id}
  },
  przystanki: () => (window.wykolejka.ui.panel = {kind: 'przystanki', layer: 'bus'}),
  budynki: () => (window.wykolejka.ui.panel = {kind: 'budynki'}),
  pociagi: () => (window.wykolejka.ui.panel = {kind: 'pociagi'}),
  mapa: () => (window.wykolejka.ui.panel = {kind: 'mapa'}),
  nowosci: () => (window.wykolejka.ui.panel = {kind: 'nowosci'})
}
const LATO = {season: 'lato', progress: 0.5, bloom: 0, autumn: 0, bare: 0, snow: 0, ice: 0}
const PORY = {
  zmierzch: () => (window.wykolejka.stage.force.hour = 20.5),
  noc: () => (window.wykolejka.stage.force.hour = 23),
  zima: () => (window.wykolejka.stage.force.year = {season: 'zima', progress: 0.5, bloom: 0, autumn: 0, bare: 1, snow: 1, ice: 1}),
  dzien: () => (window.wykolejka.stage.force.hour = 12),
  deszcz: () => (window.wykolejka.stage.force.weather = {kind: 'deszcz', rain: 1, snowfall: 0, fog: 0, clouds: 0.8, wind: 0.6, storm: 0}),
  burza: () => (window.wykolejka.stage.force.weather = {kind: 'burza', rain: 1, snowfall: 0, fog: 0, clouds: 1, wind: 1, storm: 1}),
  snieg: () => (window.wykolejka.stage.force.weather = {kind: 'snieg', rain: 0, snowfall: 1, fog: 0, clouds: 0.8, wind: 0.4, storm: 0}),
  mgla: () => (window.wykolejka.stage.force.weather = {kind: 'mgla', rain: 0, snowfall: 0, fog: 1, clouds: 0.6, wind: 0.1, storm: 0})
}

// --- Liczenie ---

const at = (list, part) => list.toSorted((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * part))] ?? 0
const mean = list => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length)
const cut = (n, d = 1) => Number(n.toFixed(d))

async function zmierz(page, cdp, seconds, during) {
  const busy = async () => {
    const {metrics} = await cdp.send('Performance.getMetrics')
    return metrics.find(q => q.name === 'TaskDuration').value * 1000
  }
  await page.evaluate(() => Object.assign(window.pomiar, {klatki: [], dlugie: [], gpu: [], shadery: [], mierz: true}))
  const from = await busy()
  await during?.()
  await sleep(seconds * 1000)
  const task = (await busy()) - from
  const m = await page.evaluate(() => {
    const p = window.pomiar
    p.mierz = false
    p.przed = null
    const {geometries, textures} = window.wykolejka.stage.renderer.info.memory
    return {
      klatki: p.klatki,
      dlugie: p.dlugie,
      gpu: p.gpu,
      geometrie: geometries,
      tekstury: textures,
      sterta: performance.memory.usedJSHeapSize / 1048576
    }
  })
  const nowe = await noweShadery(page)
  const gaps = m.klatki.slice(1).map((k, i) => k.at - m.klatki[i].at)
  const js = m.klatki.map(k => k.js)
  // Dopiero po sprzątaniu widać, ile gra naprawdę trzyma
  await cdp.send('HeapProfiler.collectGarbage')
  const {usedSize, backingStorageSize = 0} = await cdp.send('Runtime.getHeapUsage')
  return {
    klatek: gaps.length,
    fps: cut(1000 / mean(gaps)),
    srednia: cut(mean(gaps)),
    p95: cut(at(gaps, 0.95)),
    p99: cut(at(gaps, 0.99)),
    najdluzsza: cut(at(gaps, 1)),
    ponad32: gaps.filter(g => g > 34).length,
    js: cut(mean(js)),
    jsP95: cut(at(js, 0.95)),
    jsP99: cut(at(js, 0.99)),
    jsMax: cut(at(js, 1)),
    watek: cut(task / Math.max(1, m.klatki.length)),
    gpu: cut(mean(m.gpu), 2),
    gpuP95: cut(at(m.gpu, 0.95), 2),
    rysowania: Math.round(mean(m.klatki.map(k => k.rys))),
    trojkaty: Math.round(mean(m.klatki.map(k => k.troj))),
    geometrie: m.geometrie,
    tekstury: m.tekstury,
    sterta: Math.round(m.sterta),
    trzyma: Math.round(usedSize / 1048576),
    bufory: Math.round(backingStorageSize / 1048576),
    shadery: nowe.map(q => q.co),
    dlugie: m.dlugie.sort((a, b) => b.ms - a.ms).slice(0, 6)
  }
}

/** Dzieli profil na zadania wątku i pokazuje, na czym zeszła zwykła klatka i najdłuższe zadania */
function rozbierz(profile) {
  const nodes = new Map(profile.nodes.map(n => [n.id, n]))
  for (const n of profile.nodes) for (const c of n.children ?? []) nodes.get(c).parent = n
  const label = n => `${n.callFrame.functionName || '?'} ${n.callFrame.url.split('/').at(-1)}:${n.callFrame.lineNumber + 1}`
  const stack = id => {
    const out = []
    for (let n = nodes.get(id); n?.parent; n = n.parent) out.push(n)
    return out.reverse()
  }
  const stacks = new Map(profile.nodes.map(n => [n.id, stack(n.id)]))
  const tasks = []
  let task = null
  profile.samples.forEach((id, i) => {
    const ms = profile.timeDeltas[i] / 1000
    const way = stacks.get(id)
    // Opakowanie jest takie samo w każdej klatce
    while (way[0]?.callFrame.functionName === '' && way[1] && /parzysta|^run$/.test(way[1].callFrame.functionName)) way.shift()
    if (way[0]?.callFrame.functionName === 'run') way.shift()
    const top = way[0]?.callFrame.functionName
    if (!way.length || top === '(idle)' || top === '(program)') {
      // Kawałek pracy przeglądarki w środku zadania nie kończy go, a bezczynność tak
      if (top !== '(program)' || ms > 1.5) task = null
      return
    }
    // Sprzątanie pamięci trafia się w środku czyjejś pracy
    if (!task || (way[0] !== task.root && top !== '(garbage collector)'))
      tasks.push((task = {root: way[0], ms: 0, all: new Map(), self: new Map()}))
    task.ms += ms
    for (const n of new Set(way.map(label))) task.all.set(n, (task.all.get(n) ?? 0) + ms)
    const last = label(way.at(-1))
    task.self.set(last, (task.self.get(last) ?? 0) + ms)
  })
  const sum = (list, key) => {
    const out = new Map()
    for (const t of list) for (const [n, ms] of t[key]) out.set(n, (out.get(n) ?? 0) + ms)
    return [...out].sort((a, b) => b[1] - a[1])
  }
  const frames = tasks.filter(t => t.root.callFrame.functionName.endsWith('parzysta'))
  const rows = (title, list, by, n) => {
    console.log(`\n  ${title}`)
    for (const [name, ms] of list.slice(0, n)) console.log(`${(ms / by).toFixed(2).padStart(9)}  ${name}`)
  }
  rows(`Zwykła klatka, ms (z ${frames.length}), razem z tym, co woła`, sum(frames, 'all'), frames.length, Number(option('wierszy', 45)))
  rows('Zwykła klatka, ms, same w sobie', sum(frames, 'self'), frames.length, 30)
  // Pojedyncza długa klatka bywa przypadkiem, a to, co powtarza się w wielu, jest winne naprawdę
  const long = frames.filter(t => t.ms > 30)
  if (long.length) {
    const rest = frames.filter(t => t.ms <= 30)
    const usual = new Map(sum(rest, 'all').map(([n, ms]) => [n, ms / rest.length]))
    const more = sum(long, 'all').map(([n, ms]) => [n, ms / long.length - (usual.get(n) ?? 0)])
    rows(
      `O tyle ms więcej w klatce dłuższej niż 30 ms (${long.length} takich)`,
      more.sort((a, b) => b[1] - a[1]),
      1,
      40
    )
  }
  rows(
    'Poza klatkami, ms na klatkę',
    sum(
      tasks.filter(t => !frames.includes(t)),
      'all'
    ),
    frames.length,
    16
  )
  for (const t of tasks.toSorted((a, b) => b.ms - a.ms).slice(0, 8))
    rows(
      `Długie zadanie: ${t.ms.toFixed(1)} ms`,
      [...t.all].sort((a, b) => b[1] - a[1]),
      1,
      22
    )
}

// --- Serwery ---

const TYPY = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json'}
/** Zbudowana gra spod jednego adresu z serwerem, spakowana tak samo jak na produkcji */
function strona(dist, port, serverPort) {
  const packed = new Map()
  const server = createServer((req, res) => {
    const {pathname} = new URL(req.url, 'http://x')
    if (pathname.startsWith('/api')) {
      req.pipe(
        request(
          {port: serverPort, host: '127.0.0.1', path: req.url, method: req.method, headers: req.headers},
          r => (res.writeHead(r.statusCode, r.headers), r.pipe(res))
        ).on('error', () => res.writeHead(502).end())
      )
      return
    }
    const path = join(dist, pathname)
    if (!existsSync(path) || !statSync(path).isFile()) return void res.writeHead(404).end()
    const type = TYPY[extname(path)]
    const headers = {'content-type': type ?? 'application/octet-stream', 'cache-control': 'max-age=3600'}
    if (!type) return void createReadStream(path).pipe(res.writeHead(200, headers))
    if (!packed.has(path)) packed.set(path, brotliCompressSync(readFileSync(path), {params: {[constants.BROTLI_PARAM_QUALITY]: 5}}))
    res.writeHead(200, {...headers, 'content-encoding': 'br'}).end(packed.get(path))
  })
  server.on('upgrade', (req, socket, head) => {
    const up = request({port: serverPort, host: '127.0.0.1', path: req.url, headers: req.headers})
    up.on('upgrade', (r, other, first) => {
      socket.write(`HTTP/1.1 101 Switching Protocols\r\n${r.rawHeaders.map((h, i) => (i % 2 ? `${h}\r\n` : `${h}: `)).join('')}\r\n`)
      // Pierwszy pakiet gry bywa sklejony z odpowiedzią serwera
      socket.write(first)
      other.write(head)
      other.pipe(socket).pipe(other)
      for (const s of [socket, other]) s.on('error', () => s.destroy())
    })
    up.on('error', () => socket.destroy())
    up.end()
  })
  return new Promise(done => server.listen(port, '127.0.0.1', () => done(server)))
}

async function main() {
  const [baza, dist] = args
  if (!baza || !dist) throw new Error('Użycie: node scripts/plynnosc.mjs <baza.db> <folder ze zbudowaną grą> [opcje]')
  const plan = JSON.parse(readFileSync(`${baza}.json`, 'utf8'))
  const port = Number(option('port', 4910))
  const cpu = Number(option('cpu', 1))
  const seconds = Number(option('sekund', 12))
  const phone = flag('telefon')
  const names = option('sceny', 'centrum,lot,jazda,kabina,port,rejs').split(',')
  const shots = option('zdjecia', '')
  const tmp = mkdtempSync(join(tmpdir(), 'wykolejka-plynnosc-'))
  const children = []
  const wyniki = {}
  let browser
  let web
  try {
    copyFileSync(baza, join(tmp, 'swiat.db'))
    const kopia = resolve(option('kopia', fileURLToPath(new URL('..', import.meta.url))))
    const server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(kopia, 'src/server/index.ts')], {
      cwd: tmp,
      env: {...process.env, SERVER_PORT: String(port + 1), DANE: join(tmp, 'swiat.db'), HOST: '127.0.0.1'},
      stdio: ['ignore', 'pipe', 'inherit']
    })
    children.push(server)
    await new Promise(
      (done, fail) => (server.stdout.once('data', done), server.once('exit', code => fail(new Error(`serwer padł: ${code}`))))
    )
    web = await strona(resolve(dist), port, port + 1)
    const people = Number(option('boty', plan.boty.length))
    if (people) {
      const crowd = fork(fileURLToPath(import.meta.url), ['--tlum', `${baza}.json`, `http://127.0.0.1:${port + 1}`, String(people)])
      children.push(crowd)
      await new Promise(done => crowd.once('message', done))
    }
    browser = await przegladarka({
      channel: 'chrome',
      args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--enable-precise-memory-info']
    })
    for (const name of names) {
      const scena = SCENY[name] ?? {kto: 'centrum', przed: page => zGory(page, 30)}
      const context = await browser.newContext({
        viewport: phone ? {width: 390, height: 844} : {width: 1920, height: 1080},
        deviceScaleFactor: phone ? 2 : 1,
        isMobile: phone,
        hasTouch: phone
      })
      await context.addInitScript(podsluch, {klucz: plan.gracze[scena.kto], jakosc: flag('niska') ? 'niska' : 'wysoka'})
      const page = await context.newPage()
      const errors = new Set()
      page.on('pageerror', e => errors.add(`[błąd strony] ${e.stack ?? e.message}`.slice(0, 600)))
      page.on('console', m => m.type() === 'error' && errors.add(`[error] ${m.text()}`.slice(0, 600)))
      const cdp = await context.newCDPSession(page)
      await cdp.send('Performance.enable')
      if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', {rate: cpu})
      const profiluj = async () => {
        await cdp.send('Profiler.enable')
        await cdp.send('Profiler.setSamplingInterval', {interval: 200})
        await cdp.send('Profiler.start')
      }
      if (flag('profil-wejscia')) await profiluj()
      await page.goto(`http://127.0.0.1:${port}/gra.html?graj`, {waitUntil: 'commit'})
      await page.evaluate(() => (window.pomiar.mierz = true)).catch(() => undefined)
      await page.waitForFunction(() => window.wykolejka?.ui.phase === 'gra', null, {timeout: 300_000})
      const wejscie = await page.evaluate(() => performance.now())
      // Na zajętym komputerze Windows lubi przerzucić przeglądarkę na wolne rdzenie i wtedy liczby różnią się o połowę
      const {processInfo} = await (await browser.newBrowserCDPSession()).send('SystemInfo.getProcessInfo')
      for (const {id} of processInfo) {
        try {
          setPriority(id, os.priority.PRIORITY_HIGH)
        } catch {
          // Proces pomocniczy mógł już się skończyć
        }
      }
      await spokoj(page, 0)
      const gotowe = await page.evaluate(() => performance.now())
      if (flag('profil-wejscia')) rozbierz((await cdp.send('Profiler.stop')).profile)
      await sleep(3000)
      const start = await page.evaluate(() => {
        const p = window.pomiar
        const gaps = p.klatki.slice(1).map((k, i) => k.at - p.klatki[i].at)
        const dlugie = gaps.filter(g => g > 34)
        return {
          swiat: p.swiat,
          najdluzsza: Math.round(Math.max(...gaps)),
          ponad32: dlugie.length,
          stracone: Math.round(dlugie.reduce((sum, g) => sum + g - 16.7, 0))
        }
      })
      start.shadery = await noweShadery(page)
      const out = (wyniki[name] = {
        karta: await page.evaluate(() => `${window.pomiar.karta}`),
        wejscie: Math.round(wejscie),
        gotowe: Math.round(gotowe),
        start
      })
      // Zegar gry idzie dalej, a dzień i noc rysuje się inaczej, więc pora stoi w miejscu
      await page.evaluate(pora => Object.assign(window.wykolejka.stage.force, pora), {
        hour: Number(option('godzina', 14)),
        year: LATO,
        weather: {kind: 'slonce', rain: 0, snowfall: 0, fog: 0, clouds: 0.1, wind: 0.3, storm: 0}
      })
      await scena.przed?.(page, plan)
      await spokoj(page)
      if (option('pamiec')) {
        await pamiec(page, cdp, plan, Number(option('pamiec')))
        await context.close()
        continue
      }
      // Tłum w mieście schodzi się i ubiera jeszcze długo po tym, jak stoją domy
      await sleep(Number(option('czekaj', 0)) * 1000)
      if (flag('profil')) await profiluj()
      const zdarzenia = {panele: PANELE, pora: PORY}[name]
      if (zdarzenia) {
        out.zdarzenia = {}
        for (const [co, run] of Object.entries(zdarzenia)) {
          const r = await zmierz(page, cdp, 2.5, () => page.evaluate(run))
          out.zdarzenia[co] = {
            najdluzsza: r.najdluzsza,
            ponad32: r.ponad32,
            js: r.js,
            jsMax: r.jsMax,
            shadery: r.shadery,
            dlugie: r.dlugie.slice(0, 2)
          }
          if (shots) await page.screenshot({path: join(shots, `${name}-${co}.png`)})
          await page.evaluate(() => (window.wykolejka.ui.panel = null))
          await sleep(300)
        }
      } else Object.assign(out, await zmierz(page, cdp, seconds, () => scena.w?.(page, plan)))
      const profile = flag('profil') ? (await cdp.send('Profiler.stop')).profile : null
      if (shots) {
        mkdirSync(shots, {recursive: true})
        await page.screenshot({path: join(shots, `${name}.png`)})
      }
      await scena.po?.(page, plan)
      const {klatek: _n, dlugie = [], shadery = [], karta: _k, zdarzenia: rows, start: s, ...line} = out
      console.log(
        `\n== ${name}: wejście ${out.wejscie} ms, świat widać po ${s.swiat} ms, okolica ${out.gotowe} ms, przy wejściu klatka do ${s.najdluzsza} ms i ${s.ponad32} ponad 32 ms, razem ${s.stracone} ms zacięć`
      )
      if (rows) for (const [co, r] of Object.entries(rows)) console.log(`  ${co.padEnd(12)} ${JSON.stringify(r)}`)
      else console.log(`  ${JSON.stringify(line)}`)
      if (flag('shadery')) for (const q of s.shadery) console.log(`  wejście ${q.at} ms: ${q.co}`)
      for (const q of shadery) console.log(`  shader skompilowany w trakcie: ${q}`)
      for (const d of dlugie) console.log(`  długa klatka ${d.ms} ms: ${d.kto.join(' | ')}`)
      for (const e of errors) console.log(`  ${e}`)
      if (profile) rozbierz(profile)
      await context.close()
    }
    const stan = await (await fetch(`http://127.0.0.1:${port + 1}/api/stan`)).json()
    console.log(
      `\nKarta: ${wyniki[names[0]].karta}. Serwer: ${stan.online} osób, takt średnio ${stan.step.toFixed(1)} ms, najgorszy ${stan.worst.toFixed(0)} ms`
    )
    if (option('zapis')) writeFileSync(option('zapis'), JSON.stringify(wyniki, null, 1))
  } finally {
    await browser?.close().catch(() => undefined)
    web?.closeAllConnections()
    web?.close()
    await Promise.all(children.map(c => c.exitCode !== null || new Promise(done => (c.once('exit', done), c.kill()))))
    rmSync(tmp, {recursive: true, force: true, maxRetries: 5, retryDelay: 200})
  }
}

if (args[0] === '--tlum') await boty(JSON.parse(readFileSync(args[1], 'utf8')), args[2], Number(args[3]))
else await main()
