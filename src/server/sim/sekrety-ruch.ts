import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {podjechal, rusza, stepLudzie} from './sekrety/ludzie.ts'
import {naPrzystanku, odPrzystanku, stepMokro, stepPociagi, stepPotem, stepSlizg} from './sekrety/pociagi.ts'
import {stepPogodaSekrety} from './sekrety/pogoda.ts'
import {stepRezyser} from './sekrety/rezyser.ts'
import {stepScenki} from './sekrety/scenki.ts'
import {stepZwierzeta, zwierzetaNaPeronie} from './sekrety/zwierzeta.ts'

// Wejście do easter eggów z dziennika: pociągi i auta, ludzie, zwierzęta, pogoda. Reszta gry woła tylko to, co jest tutaj
// i w `sekrety/`, a one niczego w grze nie zmieniają poza tym, co widać.

export function stepSekretyRuchu(g: Game): void {
  stepPotem(g)
  if (!g.sessions.size) return
  if (g.tick % 5 === 1) {
    stepMokro(g)
    stepSlizg(g)
  }
  const rata = g.tick % 10
  if (rata === 5) stepScenki(g)
  else if (rata === 7) {
    stepPociagi(g)
    stepLudzie(g)
  } else if (rata === 8) {
    stepZwierzeta(g)
    stepPogodaSekrety(g)
  } else if (rata === 9) stepRezyser(g)
}

/** Pociąg stanął i otwiera drzwi */
export function przyjazdZSekretem(g: Game, t: Train, s: Station): void {
  naPrzystanku(g, t, s)
  podjechal(g, t, s)
  zwierzetaNaPeronie(g, t, s)
}
export function odjazdZSekretem(g: Game, t: Train, s: Station): void {
  odPrzystanku(g, t)
  rusza(g, t, s)
}
