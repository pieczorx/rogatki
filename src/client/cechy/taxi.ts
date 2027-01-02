import {tr} from '../../shared/i18n/tlumacz.ts'
import type {TaxiInfo} from '../../shared/taksowka.ts'
import {audio} from '../audio/audio.ts'
import {nawiguj, nawigujDo} from '../podroz.ts'
import {act, phone, ui} from '../state.ts'
import {taxi as wybor, nazwaKursu} from '../taxi.ts'
import {trop} from '../trop.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Z tylu pól da się otworzyć drzwi */
const PRZY_DRZWIACH = 2
/** Dalej od celu niż tyle ostatni kawałek pokazuje nawigacja */
const TRZEBA_DOJSC = 6

/** Taksówka: drzwi, klakson i ostatni kawałek drogi na piechotę */
export const taxi: NowaCecha = ({self}) => {
  let przedtem: TaxiInfo | null = null
  let nazwa: string | null = null

  /** Kierowca wysadził przed celem, bo dalej nie ma drogi, więc resztę pokazuje strzałka */
  function poKursie({cel, stan}: TaxiInfo): void {
    if (stan !== 'wiezie' || trop.nawigacja || Math.hypot(cel.x - self.x, cel.y - self.y) < TRZEBA_DOJSC) return
    const kto = wybor.cel?.znajomy
    if (nazwa && kto !== undefined) nawigujDo(kto)
    else nawiguj(cel.x, cel.y, nazwa)
  }

  return {
    offers() {
      const {me} = ui
      if (!me || me.riding !== null || me.auto !== null || me.statek !== null || ui.tool) return []
      for (const a of world.autos.values()) {
        const d = a.info.driver
        if (d?.kind !== 'taksowkarz' || !d.dla || Math.abs(a.v) > 0.5 || Math.hypot(a.x - self.x, a.y - self.y) > PRZY_DRZWIACH) continue
        const moja = d.dla === me.id
        const znajomy = phone.state?.friends.find(f => f.id === d.dla)
        if (!moja && !znajomy) continue
        const text = moja ? tr('Wsiądź do taksówki') : tr('Jedź taksówką z: {kto}', {kto: znajomy!.name})
        return [{id: `taxi${a.info.id}`, icon: 'taxi', text, run: () => void act({t: 'wsiadz-auto', auto: a.info.id})}]
      }
      return []
    },
    update() {
      const teraz = ui.me?.taxi ?? null
      if (teraz === przedtem) return
      if (teraz) nazwa = nazwaKursu()
      if (teraz?.stan === 'podjezdza' && !przedtem) audio.play('telefon', {volume: 0.6})
      if (teraz?.stan === 'pasy' && przedtem?.stan !== 'pasy') audio.play('drzwi-auta', {volume: 0.7})
      if (!teraz && przedtem) poKursie(przedtem)
      przedtem = teraz
    },
    effect(e) {
      if (e.t === 'klakson') audio.at('klakson', e.x, e.y, {volume: 0.7})
    }
  }
}
