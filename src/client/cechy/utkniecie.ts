import {tr} from '../../shared/i18n/tlumacz.ts'
import {ui} from '../state.ts'
import {utkniecie as stan, wyciagnij} from '../utkniecie.ts'
import type {NowaCecha} from './cecha.ts'

/** Tyle trzeba się szarpać w miejscu, żeby gra sama zaproponowała pomoc */
const SZARPIE_S = 2.5
/** Zapas na drogę wiadomości po odliczaniu */
const ZAPAS_MS = 2500
/** Tyle sekund propozycja wisi, choć gracz puścił klawisz, żeby dało się ją kliknąć */
const WISI_S = 8

/** W pojeździe propozycja zabierałaby klawisz wsiadania i wysiadania, a serwer i tak by odmówił */
const naNogach = (): boolean => ui.me?.riding === null && ui.me.auto === null && ui.me.statek === null

/** Kto naciska klawisze, a stoi w miejscu, dostaje pod rękę przycisk, zanim zacznie szukać go w menu */
export const utkniecie: NowaCecha = ({self}) => {
  let stoi = 0
  let wisi = 0
  let ostatnio = {x: 0, y: 0}
  return {
    move(dt, {x, y}) {
      const ruszyl = Math.hypot(self.x - ostatnio.x, self.y - ostatnio.y) > dt * 0.25
      ostatnio = {x: self.x, y: self.y}
      wisi = Math.max(0, wisi - dt)
      if (ruszyl) wisi = 0
      stoi = Math.hypot(x, y) > 0.3 && !ruszyl ? stoi + dt : 0
      if (stoi > SZARPIE_S) wisi = WISI_S
      return false
    },
    offers() {
      if (!wisi || stan.do || ui.tool || !naNogach()) return []
      return [{id: 'utkniecie', icon: 'wysiadz', text: tr('Nie mogę się ruszyć'), run: () => void wyciagnij()}]
    },
    update({now}) {
      if (stan.do && (now > stan.do + ZAPAS_MS || Math.hypot(self.x - stan.x, self.y - stan.y) > 0.6)) stan.do = 0
    }
  }
}
