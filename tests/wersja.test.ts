import {once} from 'node:events'
import {createServer} from 'node:http'
import type {AddressInfo} from 'node:net'
import {io, type Socket} from 'socket.io-client'
import * as parser from 'socket.io-msgpack-parser'
import {afterEach, describe, expect, it} from 'vitest'
import {Hub} from '../src/server/hub.ts'
import {Store} from '../src/server/store.ts'
import {World} from '../src/server/world.ts'

const sprzatanie: (() => unknown)[] = []
afterEach(() => sprzatanie.splice(0).forEach(f => f()))

/** Co usłyszała karta z taką wersją gry, zanim ją wpuszczono albo rozłączono */
async function wejscie(serwera: string, karty?: string): Promise<string[]> {
  const http = createServer()
  const hub = new Hub(http, new World(new Store(':memory:'), 7), serwera)
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  const auth = karty === undefined ? {} : {wersja: karty}
  const s: Socket = io(`http://127.0.0.1:${(http.address() as AddressInfo).port}`, {
    transports: ['websocket'],
    parser,
    auth,
    reconnection: false
  })
  sprzatanie.push(
    () => s.disconnect(),
    () => hub.io.close()
  )
  const slychac: string[] = []
  s.on('connect', () => s.emit('wejdz', 'klucz-karty-do-testu-wersji', {name: 'Zenek', look: {}, country: 'pl'}))
  return new Promise(resolve => {
    s.on('nowa-wersja', () => slychac.push('nowa-wersja'))
    s.on('witaj', () => resolve([...slychac, 'witaj']))
    s.on('disconnect', powod => resolve([...slychac, powod]))
  })
}

describe('wersja gry', () => {
  it('ta sama wersja wchodzi do gry', async () => {
    expect(await wejscie('b', 'b')).toEqual(['witaj'])
  })

  it('stara karta słyszy o nowej wersji i zostaje rozłączona, zanim cokolwiek pomyli', async () => {
    expect(await wejscie('b', 'a')).toEqual(['nowa-wersja', 'io server disconnect'])
    // Karta sprzed sprawdzania wersji nic o sobie nie mówi, a na rozłączenie przez serwer prosi o odświeżenie strony
    expect(await wejscie('b')).toEqual(['nowa-wersja', 'io server disconnect'])
  })

  it('wersja robocza wpuszcza każdego', async () => {
    expect(await wejscie('', 'a')).toEqual(['witaj'])
  })
})
