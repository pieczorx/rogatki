import {randomBytes, scrypt, timingSafeEqual} from 'node:crypto'
import {HASLO} from '../shared/konto.ts'
import {POPULARNE} from './popularne-hasla.ts'

/**
 * Hasła do kont. Samego hasła nie ma nigdzie: ani w bazie, ani w dzienniku, ani w błędach, które stąd wychodzą. Zostaje
 * skrót scrypt z osobną solą.
 *
 * Skrót liczy się w osobnym wątku, więc takt gry na niego nie czeka. Zajmuje jednak na chwilę 32 MB, a cały serwer ma 900
 * (deploy/compose.yml), dlatego naraz liczą się najwyżej dwa, a reszta stoi w krótkiej kolejce.
 */

/**
 * Tyle każe liczyć OWASP przy 32 MB. Skrót pamięta własny koszt, więc wolno go tu podnieść w każdej chwili: stare hasła
 * działają dalej, a przy najbliższym logowaniu dostają nowy skrót. Testy liczą taniej.
 */
export const KOSZT = {log: 15, r: 8, p: 3}
const BAJTOW = 32
const NARAZ = 2
const KOLEJKA = 16

type Koszt = typeof KOSZT

let liczy = 0
const czekaja: (() => void)[] = []

/** Kolejka pełna: lepiej od razu odmówić, niż trzymać ludzi bez odpowiedzi */
export const zajete = (): boolean => czekaja.length >= KOLEJKA

async function policz(haslo: string, sol: Buffer, {log, r, p}: Koszt): Promise<Buffer> {
  if (liczy < NARAZ) liczy++
  else await new Promise<void>(wchodzi => czekaja.push(wchodzi))
  try {
    const N = 2 ** log
    return await new Promise((tak, nie) => {
      // Ta sama litera bywa zapisana na dwa sposoby, zależnie od klawiatury i systemu
      scrypt(haslo.normalize('NFKC'), sol, BAJTOW, {N, r, p, maxmem: 256 * N * r}, (error, key) => (error ? nie(error) : tak(key)))
    })
  } finally {
    // Następny z kolejki bierze zwolnione miejsce, więc licznik się nie zmienia
    const nastepny = czekaja.shift()
    if (nastepny) nastepny()
    else liczy--
  }
}

const zapis = ({log, r, p}: Koszt, sol: Buffer, skrot: Buffer): string =>
  ['scrypt', log, r, p, sol.toString('base64url'), skrot.toString('base64url')].join(':')

function odczytaj(text: string): {koszt: Koszt; sol: Buffer; skrot: Buffer} | null {
  const [, log, r, p, sol, skrot] = /^scrypt:(\d+):(\d+):(\d+):([\w-]+):([\w-]{43})$/.exec(text) ?? []
  if (!sol || !skrot) return null
  return {koszt: {log: Number(log), r: Number(r), p: Number(p)}, sol: Buffer.from(sol, 'base64url'), skrot: Buffer.from(skrot, 'base64url')}
}

/** To, co trafia do bazy */
export async function zaszyfruj(haslo: string): Promise<string> {
  const sol = randomBytes(16)
  const koszt = {...KOSZT}
  return zapis(koszt, sol, await policz(haslo, sol, koszt))
}

/** Gdy konta nie ma albo nie ma ono hasła, liczy się tak samo długo, tylko nigdy nie pasuje. Z czasu nic więc nie wynika. */
export async function pasuje(haslo: string, zapisane: string | undefined): Promise<boolean> {
  const znane = zapisane === undefined ? null : odczytaj(zapisane)
  const {koszt, sol, skrot} = znane ?? {koszt: {...KOSZT}, sol: randomBytes(16), skrot: randomBytes(BAJTOW)}
  return timingSafeEqual(await policz(haslo, sol, koszt), skrot) && znane !== null
}

/** Skrót policzony taniej niż dzisiejsze */
export const przestarzaly = (zapisane: string): boolean => !zapisane.startsWith(`scrypt:${KOSZT.log}:${KOSZT.r}:${KOSZT.p}:`)

/** Dlaczego takie hasło nie przejdzie; null, gdy przejdzie. Cyfr i znaków nie wymagamy, bo długość daje więcej. */
export function slabe(haslo: string, maile: readonly string[]): string | null {
  // Liczą się znaki, a nie to, ile miejsca zajmują: emotka to jeden
  const {length} = [...haslo]
  if (length < HASLO.min) return 'Hasło ma za mało znaków. Potrzeba co najmniej ośmiu.'
  if (length > HASLO.max) return 'Hasło jest za długie. Zmieści się 128 znaków.'
  const male = haslo.normalize('NFKC').toLowerCase().trim()
  if (maile.some(mail => male === mail || male === mail.split('@')[0]))
    return 'Hasło nie może być twoim adresem. Od niego zacznie każdy, kto zgaduje.'
  if (POPULARNE.has(male) || /^(.)\1*$/su.test(male)) return 'To hasło zna pół internetu. Wymyśl inne, na przykład kilka słów.'
  return null
}
