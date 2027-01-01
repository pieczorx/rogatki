import {addressOf} from '../shared/i18n/adresy.ts'
import type {LangId} from '../shared/i18n/jezyki.ts'
import {ORIGIN} from './klucze.ts'
import {type List, sendLetter} from './poczta.ts'

interface Slowa {
  subject: string
  title: string
  lead: string
  button: string
  short: string
  /** Gdy razem z kodem czeka nowe hasło: właściciel adresu ma wiedzieć, na co się zgadza */
  password: string
  warning: string
  foot: string
}

const TEXT: Record<LangId, Slowa> = {
  pl: {
    subject: '{kod} to twój kod do Wykolejki',
    title: 'Szlaban w górę',
    lead: 'Przepisz ten kod w grze:',
    button: 'Albo otwórz grę stąd',
    short: 'Kod działa 10 minut i tylko tam, gdzie o niego poproszono.',
    password: 'Kod ustawi też hasło, które ktoś właśnie wpisał w grze.',
    warning: 'Nikomu go nie podawaj. Nikt z gry o niego nie zapyta, nawet dróżnik.',
    foot: 'To nie twoja prośba? Zignoruj ten list. Bez kodu nikt nigdzie nie wejdzie.'
  },
  en: {
    subject: '{kod} is your Wykolejka code',
    title: 'Barrier up',
    lead: 'Type this code into the game:',
    button: 'Or open the game from here',
    short: 'It lasts 10 minutes, and only works on the device that asked for it.',
    password: 'The code will also set the password somebody has just typed into the game.',
    warning: 'Don’t give it to anyone. Nobody from the game will ever ask, not even the signalman.',
    foot: 'Wasn’t you? Do nothing. We’re told that’s everyone’s favourite. Without the code, nobody gets in.'
  }
}

/** Skrzynki pocztowe znają HTML sprzed ćwierć wieku, stąd tabela i style w atrybutach */
export function letter(lang: LangId, code: string, request: string, password = false): List {
  const t = TEXT[lang]
  const rules = [t.short, t.warning, ...(password ? [t.password] : [])].join(' ')
  // Kod siedzi za krzyżykiem, więc nie trafia ani do nas, ani do dziennika nginx
  const link = `${ORIGIN}${addressOf('gra', lang)}#kod=${request}-${code}`
  const html = `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${t.title}</title></head>
<body style="margin:0;background:#f3ead6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3ead6"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:460px;background:#fffaf0;font-family:Arial,Helvetica,sans-serif;color:#1c2440">
<tr><td style="padding:16px 26px;background:#14284b;color:#ffffff;font-size:22px;font-weight:bold">Wykolejka</td></tr>
<tr><td height="10" style="background:repeating-linear-gradient(115deg,#d8362e 0 22px,#ffffff 22px 44px);font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:26px 26px 6px"><h1 style="margin:0 0 10px;font-size:26px;line-height:1.15">${t.title}</h1>
<p style="margin:0;font-size:17px;line-height:1.4">${t.lead}</p></td></tr>
<tr><td align="center" style="padding:14px 26px"><div style="background:#ffcf33;padding:16px 10px;font-size:38px;line-height:1;font-weight:bold;letter-spacing:9px">${code}</div></td></tr>
<tr><td align="center" style="padding:0 26px 16px;font-size:16px"><a href="${link}" style="color:#1d4fa3">${t.button}</a></td></tr>
<tr><td style="padding:0 26px 24px;font-size:15px;line-height:1.45"><p style="margin:0 0 10px">${rules}</p>
<p style="margin:0;color:#6b6656">${t.foot}</p></td></tr>
</table></td></tr></table></body></html>`
  const text = `${t.title}\n\n${t.lead} ${code}\n\n${t.button}: ${link}\n\n${rules}\n\n${t.foot}\n`
  return {subject: t.subject.replace('{kod}', code), html, text}
}

export const sendCode = (to: string, lang: LangId, code: string, request: string, password = false): Promise<void> =>
  sendLetter(to, letter(lang, code, request, password), `kod-${request}`)
