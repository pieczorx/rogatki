import {odstap, wznow, zrezygnuj} from '../bilet.ts'
import {mojBilet} from '../bilet-stan.ts'
import {uzyjKodu} from '../kody.ts'
import {otwarte} from '../klucze.ts'
import {Hamulec, skad} from './hamulec.ts'
import {body, json, type Prosba, type Trasa} from './index.ts'

const HOUR = 60 * 60_000
/** Liczą się tylko nietrafione kody, więc cała klasa z jednej sieci może użyć tego samego kodu ze streamu */
const zgadywanie = new Hamulec(8, HOUR)
const zgadywanieZMiejsca = new Hamulec(25, HOUR)

const no = ({res}: Prosba, status: number, error: string): true => {
  json(res, status, {error})
  return true
}

/** /api/bilet/… : rezygnacja, wznowienie, odstąpienie od umowy i kody. Kupuje się w zwykłej kasie. */
export const bilet: Trasa = async ask => {
  const {req, res, game: g, player: p} = ask
  const [, what] = /^\/api\/bilet\/(rezygnuj|wznow|odstap|kod)$/.exec(ask.url.pathname) ?? []
  if (!what || req.method !== 'POST') return false
  if (!p) return no(ask, 401, 'Najpierw wejdź do gry')
  if (what === 'kod') return redeem(ask)
  const why = what === 'wznow' ? await wznow(g, p) : what === 'odstap' ? odstap(g, p) : zrezygnuj(g, p)
  // Także po odmowie: nieudane wznowienie też coś zapisuje
  g.world.save()
  if (why) return no(ask, 409, why)
  json(res, 200, {bilet: mojBilet(g, p.id)})
  return true
}

async function redeem(ask: Prosba): Promise<true> {
  const {req, res, game: g} = ask
  const p = ask.player!
  // Bez kasy bilet nic by nie dał, więc szkoda kodu
  if (!otwarte().bilet) return no(ask, 404, 'Biletów na razie tu nie ma')
  const [who, from] = [String(p.id), skad(req)]
  if (!zgadywanie.wolno(who) || !zgadywanieZMiejsca.wolno(from)) return no(ask, 429, 'Za dużo nietrafionych kodów. Spróbuj za godzinę.')
  const {code} = (JSON.parse(String(await body(req, 1024))) ?? {}) as Record<string, unknown>
  const done = uzyjKodu(g, p, code)
  if ('error' in done) {
    if (!done.zgadl) {
      zgadywanie.bierz(who)
      zgadywanieZMiejsca.bierz(from)
    }
    return no(ask, 409, done.error)
  }
  g.world.save()
  json(res, 200, {bilet: mojBilet(g, p.id), months: done.months})
  return true
}
