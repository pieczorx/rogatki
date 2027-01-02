import {watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {bezMiejsca, otworzMoje} from '../banery.ts'
import {zalozKonto} from '../konto.ts'
import {bezKonta, przerwa, reklama, sprobuj} from '../reklamy.ts'
import {Billboardy} from '../render/billboardy.ts'
import {acted, openPanel, ui, wheel} from '../state.ts'
import {uslugi} from '../uslugi.ts'
import {world} from '../world.ts'
import {crash} from '../wypadek.ts'
import type {NowaCecha} from './cecha.ts'

/** Co ile ms patrzymy, czy gracz na coś czeka */
const CO = 200
/** Bliżej niż tyle pól od środka przejazdu stoi się już na torach */
const NA_TORACH = 1.1
const PRZED_SZLABANEM = 4.5

/** Wypatruje chwil, w których gracz i tak czeka, i podsuwa je reklamom */
export const reklamy: NowaCecha = ({scene, view, self}) => {
  const billboardy = new Billboardy(scene)
  if (import.meta.env.DEV) Object.assign(window, {billboardy})
  /** Kto ma już zapłacony baner bez miejsca, ten szuka jego, a nie kasy */
  const miejsceNaBaner = (): void => (bezMiejsca.value.length ? otworzMoje() : openPanel({kind: 'baner', id: 0, type: 'baner-tablica'}))
  let nastepne = 0
  let jechal = false
  /** Prowadzony pociąg już ruszył: kto dopiero usiadł za sterem, chce jechać, a nie oglądać */
  let wTrasie = false

  acted(a => {
    if (a.t === 'laweta') przerwa('laweta')
  })
  // Postać wstaje już u siebie
  watch(
    () => crash.on,
    trwa => {
      if (!trwa) przerwa('szpital')
    }
  )

  const podSzlabanem = (): boolean =>
    ui.me?.riding === null &&
    !self.moving &&
    view.crossings.ringing.some(c => {
      const far = Math.hypot(c.x - self.x, c.y - self.y)
      return far > NA_TORACH && far < PRZED_SZLABANEM
    })

  /** Wiezie nas ktoś inny, i to właśnie teraz */
  const jedzie = (): boolean => {
    const {me, drive} = ui
    if (wheel.auto) return !wheel.auto.driver && Math.abs(wheel.auto.speed) > 0.5
    return me?.riding != null && !drive && world.trains.get(me.riding)?.status === 'jazda'
  }

  return {
    offers() {
      const teraz = performance.now()
      const {me} = ui
      if (uslugi.banery && me?.riding === null && me.auto === null && billboardy.near(self.x, self.y, 1.7))
        return [
          {
            id: 'billboard',
            icon: 'olowek',
            text: bezMiejsca.value.length ? tr('Postaw swój baner') : tr('Tu może być twój baner'),
            run: miejsceNaBaner
          }
        ]
      if (ui.me?.bezReklam)
        return reklama.konto > teraz && bezKonta()
          ? [{id: 'konto', icon: 'klodka', text: tr('Załóż konto, a zakup nie przepadnie'), run: zalozKonto}]
          : []
      return reklama.propozycja > teraz
        ? [{id: 'reklamy', icon: 'zamknij', text: tr('Wyłącz reklamy na zawsze'), run: () => openPanel({kind: 'reklamy'})}]
        : []
    },

    /** Billboard z żartem jest też zaproszeniem dla kogoś, kto ma własny */
    select(at) {
      if (!uslugi.banery || !billboardy.near(at.x, at.y, 0.9) || Math.hypot(at.x - self.x, at.y - self.y) > 14) return false
      miejsceNaBaner()
      return true
    },

    update({now}) {
      billboardy.update()
      if (now < nastepne) return
      nastepne = now + CO
      const teraz = jedzie()
      if (teraz && !jechal) przerwa('podroz')
      jechal = teraz
      wTrasie = ui.drive !== null && (wTrasie || ui.drive.speed > 0)
      if (wheel.pump !== null) przerwa('tankowanie')
      else if (wTrasie && ui.drive?.speed === 0 && world.trains.get(ui.drive.train)?.status === 'stacja') przerwa('postoj')
      else if (podSzlabanem()) przerwa('szlaban')
      sprobuj()
    }
  }
}
