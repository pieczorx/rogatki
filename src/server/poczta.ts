import {Hamulec} from './api/hamulec.ts'
import {KLUCZE} from './klucze.ts'

/** Testy i atrapy podstawiają tu własny adres */
export const POCZTA = {resend: 'https://api.resend.com/emails'}

/** Tyle listów na dobę wysyła cały serwer, obojętnie do kogo. Darmowy Resend daje sto. */
const naDobe = new Hamulec(Number(process.env.MAIL_NA_DOBE) || 95, 24 * 60 * 60_000)
export const canSend = (): boolean => naDobe.wolno('')

export interface List {
  subject: string
  html: string
  text: string
}

/** Wysyła przez Resend. `key` pilnuje, żeby ten sam list nie poszedł dwa razy. W błędzie nie ma adresu, bo błąd trafia do dziennika. */
export async function sendLetter(to: string, letter: List, key: string): Promise<void> {
  if (!naDobe.bierz('')) throw new Error('Dzisiejsza porcja listów już wyszła')
  const answer = await fetch(POCZTA.resend, {
    method: 'POST',
    headers: {authorization: `Bearer ${KLUCZE.resend}`, 'content-type': 'application/json', 'idempotency-key': key},
    body: JSON.stringify({from: KLUCZE.mail, to: [to], ...letter}),
    signal: AbortSignal.timeout(8000)
  })
  if (answer.ok) return
  const {name} = (await answer.json().catch(() => ({}))) as {name?: string}
  throw new Error(`Resend odpowiada ${answer.status} ${String(name ?? '').slice(0, 60)}`)
}
