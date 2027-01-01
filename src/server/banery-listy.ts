import {queue} from './banery.ts'
import type {Game} from './game.ts'
import {KLUCZE, ORIGIN} from './klucze.ts'
import {LIMITY} from './limity-banerow.ts'
import {type List, sendLetter} from './poczta.ts'

/** Kiedy wyszedł ostatni list i o których banerach już był. W bazie, bo wdrożenie nie jest powodem do następnego listu. */
const NOTE = 'banery-list'
interface Wyslane {
  at: number
  known: number[]
}

/** Sama liczba i adres panelu: ani grafiki, ani słowa o tym, kto ją wgrał */
export function letter(waiting: number): List {
  const link = `${ORIGIN}/admin/banery`
  const title = 'Szlaban w dół, banery stoją'
  const lead = `Do obejrzenia: ${waiting}`
  const foot = 'Ten list przychodzi najwyżej raz na kwadrans i tylko wtedy, gdy doszło coś nowego.'
  return {
    subject: `Banery do obejrzenia: ${waiting}`,
    html: `<!doctype html>
<html lang="pl">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title></head>
<body style="margin:0;padding:24px;background:#fffaf0;font-family:Arial,Helvetica,sans-serif;color:#1c2440">
<h1 style="margin:0 0 10px;font-size:24px">${title}</h1>
<p style="margin:0 0 14px;font-size:18px">${lead}</p>
<p style="margin:0 0 18px;font-size:18px"><a href="${link}" style="color:#1d4fa3">${link}</a></p>
<p style="margin:0;font-size:15px;color:#6b6656">${foot}</p>
</body></html>`,
    text: `${title}\n\n${lead}\n${link}\n\n${foot}\n`
  }
}

/** Jeden list o wszystkim, co czeka, gdy do kolejki doszło coś, o czym jeszcze nie pisaliśmy */
export async function remind(g: Game, now = Date.now()): Promise<void> {
  if (!KLUCZE.admin || !KLUCZE.adminMail || !KLUCZE.resend || !KLUCZE.mail) return
  const waiting = queue(g).map(b => b.id)
  const last = g.world.noted<Wyslane>(NOTE, {at: 0, known: []})
  // Obejrzany baner z nową grafiką to znowu coś nowego
  const known = last.known.filter(id => waiting.includes(id))
  const due = now - last.at >= LIMITY.listCoMs && waiting.some(id => !known.includes(id))
  if (!due) {
    if (known.length < last.known.length) g.world.note(NOTE, {...last, known})
    return
  }
  // Czas zapisany przed wysłaniem: nieudany list próbuje znowu za kwadrans, a nie co minutę
  g.world.note(NOTE, {at: now, known})
  try {
    await sendLetter(KLUCZE.adminMail, letter(waiting.length), `banery-${now}`)
    g.world.note(NOTE, {at: now, known: waiting})
  } catch (error) {
    console.error('[banery] list', error instanceof Error ? error.message : error)
  }
}

export function remindOften(game: () => Game): void {
  setInterval(() => void remind(game()), 60_000).unref()
}
