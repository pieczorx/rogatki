import {KLUCZE} from './klucze.ts'

/** Testy podstawiają tu własny adres */
export const POCZTA = {resend: 'https://api.resend.com/emails'}

export interface List {
  subject: string
  html: string
  text: string
}

/** Wysyła przez Resend. `key` pilnuje, żeby ten sam list nie poszedł dwa razy. W błędzie nie ma adresu, bo błąd trafia do dziennika. */
export async function sendLetter(to: string, letter: List, key: string): Promise<void> {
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
