import {existsSync, readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import type {AddressInfo} from 'node:net'
import {dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {sledz, wlaczAnalityke} from './analityka.ts'
import {api} from './api/index.ts'
import {dopytujOften} from './api/kasa.ts'
import {tickOften} from './banery-czas.ts'
import {tidyOften} from './banery.ts'
import {pilnujOften} from './bilet-zdarzenia.ts'
import {Hub} from './hub.ts'
import {ORIGIN, WYDAWCA} from './klucze.ts'
import {remindOften} from './banery-listy.ts'
import {pilnujPamieci, sterta} from './pamiec.ts'
import {przenosiny} from './przenosiny.ts'
import {rozliczTaxi} from './sim/taksowka.ts'
import {Store} from './store.ts'
import {inserts, siteApi} from './strona.ts'
import {pages} from './www.ts'
import {ERASED, World} from './world.ts'
import {refundWaiting} from './zakupy.ts'
import {STARY_ADRES} from '../shared/przenosiny.ts'

const PORT = Number(process.env.SERVER_PORT ?? process.env.PORT ?? 4701)
const DATA = process.env.DANE ?? 'dane/swiat.db'
const SEED = Number(process.env.ZIARNO ?? 2026)
// Po zbudowaniu serwer leży w dist/server.mjs, a gra w dist/public
const PUBLIC = join(fileURLToPath(new URL('.', import.meta.url)), 'public')

/** Znacznik zbudowania z vite.config.ts; przy uruchomieniu ze źródeł go nie ma */
const wersjaPlik = new URL('wersja.txt', import.meta.url)
const WERSJA = existsSync(wersjaPlik) ? readFileSync(wersjaPlik, 'utf8').trim() : ''

const store = new Store(DATA)
const world = new World(store, SEED)

const page = pages(
  PUBLIC,
  inserts(() => hub.game),
  WYDAWCA
)
const statystyki = wlaczAnalityke(join(dirname(DATA), 'analityka.db'), WERSJA)
const przeprowadzka = przenosiny(ORIGIN, process.env.STARY_ADRES ?? STARY_ADRES)
const http = createServer((req, res) => {
  sledz(req, res)
  if (req.url?.startsWith('/api/stan')) {
    res.writeHead(200, {'content-type': 'application/json', 'cache-control': 'no-store'}).end(JSON.stringify(hub.load))
    if (req.url.includes('od-nowa')) hub.resetLoad()
    return
  }
  if (przeprowadzka(req, res)) return
  if (api(req, res, () => hub.game)) return
  if (siteApi(req, res, () => hub.game)) return
  void page(req, res)
})

const hub = new Hub(world, WERSJA)
pilnujPamieci()
hub.start()
refundWaiting(() => hub.game)
dopytujOften(() => hub.game)
tidyOften(() => hub.game)
tickOften(() => hub.game)
pilnujOften(() => hub.game)
remindOften(() => hub.game)
setInterval(() => statystyki.minuta(hub.load, hub.graja()), 60_000).unref()
statystyki.polecenie(['usuniete', [...world.players.values()].filter(p => p.key.startsWith(ERASED)).map(p => p.id)])
// Z zewnątrz łączy się tylko wątek sieci, a ten serwer odpowiada mu na zwykłe pytania o stronę, więc numer portu jest obojętny
http.listen(0, '127.0.0.1', async () => {
  await hub.open({port: PORT, host: process.env.HOST, strona: (http.address() as AddressInfo).port})
  console.log(
    `Wykolejka: serwer na porcie ${PORT}, świat ${DATA}, ziarno ${world.gen.seed}, miast ${world.towns.size}, pociągów ${world.trains.size}, sterta do ${sterta().limit} MB`
  )
})

let closing = false
const close = async (): Promise<void> => {
  if (closing) return
  closing = true
  await hub.stop()
  rozliczTaxi(hub.game)
  // Gdy gracze dowiadywali się o aktualizacji, strona jeszcze działała i mogła przyjąć na przykład wpłatę
  world.save()
  store.close()
  console.log('Świat zapisany')
  statystyki.zamknij()
  process.exit(0)
}
process.on('SIGINT', close)
process.on('SIGTERM', close)
// Bez tego błąd w jednym miejscu zabrałby ze sobą niezapisane sekundy wszystkich
process.on('uncaughtException', error => {
  console.error('[awaria]', error)
  try {
    world.save()
  } finally {
    process.exit(1)
  }
})
