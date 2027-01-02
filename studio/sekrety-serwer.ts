// Świat do oglądania easter eggów: node studio/sekrety-serwer.ts. Tylko do zdjęć i zabawy na swoim komputerze; w zbudowanej
// grze go nie ma, więc żaden gracz nie przestawi kalendarza ani nie wywoła złotego pociągu.
//   SERVER_PORT  port gry (strona: /studio/zabawy-gra.html?serwer=PORT&graj), sterowanie na porcie o jeden wyższym
//   KIEDY        data i godzina, od której świat zaczyna, np. 2027-04-01T14:00:00Z
// Sterowanie: /kiedy?t=2027-04-01T14:00:00Z, /chwila?h=22.5&rain=0.7 (najbliższa taka godzina gry i pogoda), /scena?co=wieza, /wymus?co=ufo, /skok?x=1&y=2 (i kto=numer gracza)
import {createServer} from 'node:http'
import type {AddressInfo} from 'node:net'

const PORT = Number(process.env.SERVER_PORT ?? 4746)
const prawdziwy = Date.now
let przesuniecie = process.env.KIEDY ? Date.parse(process.env.KIEDY) - prawdziwy() : 0
// Przed wczytaniem gry, bo świat od razu patrzy na zegar
Date.now = () => prawdziwy() + przesuniecie

const {Hub} = await import('../src/server/hub.ts')
const {Store} = await import('../src/server/store.ts')
const {World} = await import('../src/server/world.ts')
const {hourAt, weatherAt} = await import('../src/shared/climate.ts')
const {sceny} = await import('./sekrety-sceny.ts')

const world = new World(new Store(':memory:'), Number(process.env.ZIARNO ?? 2026))
const hub = new Hub(world)
hub.start()
const {SCENY, wymus, krok} = sceny(hub.game)
setInterval(krok, 100)

/** Bez numeru pierwszy z brzegu, a zaraz po odświeżeniu strony to bywa jeszcze ten poprzedni */
const gracz = (id: string | null) =>
  [...hub.game.sessions.values()].map(s => s.player).find(p => (id ? p.id === Number(id) : !p.name.startsWith('Bot')))

/** Przesuwa zegar do najbliższej chwili, która pasuje, i mówi, o ile */
function doChwili(pasuje: (t: number) => boolean): number {
  const od = Date.now()
  for (let t = od; t < od + 40 * 86_400_000; t += 5000) if (pasuje(t)) return ((przesuniecie += t - od), t - od)
  throw new Error('Taka chwila nie nadchodzi')
}

const sterowanie = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost')
  const q = url.searchParams
  try {
    let wynik: unknown = null
    if (url.pathname === '/kiedy') wynik = przesuniecie += Date.parse(q.get('t')!) - Date.now()
    else if (url.pathname === '/chwila')
      // Godzina gry i pogoda naraz: h=22.5&rain=0.5&snow=0.5&jasno
      wynik = doChwili(t => {
        const w = weatherAt(t + 20_000)
        const h = q.get('h')
        return (
          (h === null || Math.abs(hourAt(t) - Number(h)) < 0.15) &&
          (!q.has('rain') || w.rain >= Number(q.get('rain'))) &&
          (!q.has('snow') || w.snowfall >= Number(q.get('snow'))) &&
          (!q.has('jasno') || (w.rain === 0 && w.snowfall === 0 && w.fog < 0.1))
        )
      })
    else {
      const p = gracz(q.get('kto'))
      if (!p) throw new Error('Nikogo nie ma w grze')
      const co = q.get('co') ?? ''
      if (url.pathname === '/wymus') wynik = wymus(co, p)
      else if (url.pathname === '/scena') wynik = SCENY[co]?.(p) ?? null
      else if (url.pathname === '/skok') hub.game.teleport(p, Number(q.get('x')), Number(q.get('y')))
      else if (url.pathname === '/gracz') wynik = {x: p.x, y: p.y, sekrety: p.sekrety ?? []}
    }
    res.writeHead(200, {'content-type': 'application/json', 'access-control-allow-origin': '*'})
    res.end(JSON.stringify({wynik, czas: Date.now()}))
  } catch (e) {
    console.error(e)
    res.writeHead(500, {'access-control-allow-origin': '*'}).end(String(e))
  }
}).listen(PORT + 1, '127.0.0.1')

// Strony gry podaje Vite, więc tu wystarczy pusta
const strona = createServer((_, res) => res.end()).listen(0, '127.0.0.1', async () => {
  await hub.open({port: PORT, host: '127.0.0.1', strona: (strona.address() as AddressInfo).port})
  console.log(`Świat easter eggów na porcie ${PORT}, sterowanie na ${PORT + 1}, miast ${world.towns.size}`)
})
process.on('SIGINT', () => {
  sterowanie.close()
  process.exit(0)
})
