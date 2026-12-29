import type {Server} from 'node:http'
import type {AddressInfo} from 'node:net'

/** Najwyższy port, z którym `fetch` nie chce rozmawiać („bad port”). Windows bywa ustawiony tak, że losuje już od 1024. */
const ZAKAZANE_DO = 10_080

/** Uruchamia serwer na wolnym porcie i oddaje jego adres */
export async function nasluchuj(server: Server): Promise<string> {
  for (;;) {
    await new Promise<void>(done => server.listen(0, '127.0.0.1', done))
    const {port} = server.address() as AddressInfo
    if (port > ZAKAZANE_DO) return `http://127.0.0.1:${port}`
    await new Promise(done => server.close(done))
  }
}
