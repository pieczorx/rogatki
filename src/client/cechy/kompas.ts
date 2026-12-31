import {Mesh} from 'three'
import {townRank} from '../../shared/balance.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {nameQuote} from '../../shared/nazwy.ts'
import {audio} from '../audio/audio.ts'
import {WORLD} from '../render/kit.ts'
import {flag, pointer} from '../render/models/trop.ts'
import {sprawy} from '../misje.ts'
import {openPanel, serverNow, toast, ui} from '../state.ts'
import {przyNogach} from '../prowadzenie.ts'
import {koniecKroku, strzalka as dokadStrzalka} from '../podroz.ts'
import {igla, NA_MIEJSCU, trop, wczytajTrop, zdejmijZnacznik} from '../trop.ts'
import {mojeMiejsce} from '../ui/pamiec.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Dalej niż tyle pól świat już się nie rysuje i chorągiewka wisiałaby w pustce */
const WIDAC = 80
/** Propozycja nazwania wsi pada raz i zaraz ustępuje miejsca. Potem nazwę zmienia się w panelu miejscowości. */
const PROPOZYCJA_MS = 30_000

/** Własny znacznik w świecie, obrót dla kompasu i propozycja nazwania pierwszej wsi */
export const kompas: NowaCecha = ({scene}) => {
  const choragiewka = new Mesh(flag().build(), WORLD)
  const strzalka = new Mesh(pointer().build(), WORLD)
  choragiewka.castShadow = true
  choragiewka.visible = strzalka.visible = false
  scene.add(choragiewka, strzalka)
  /** Kto postawi znacznik pod nogami, ten chce nim coś zaznaczyć, a nie od razu dojść na miejsce */
  let odszedl = false
  let ktory = trop.znacznik

  return {
    offers() {
      const {nazwij} = trop
      if (!nazwij || ui.tool || ui.panel || ui.me?.riding != null) return []
      const t = world.towns.get(nazwij.town)
      if (!t || t.owner !== ui.me?.id || (nazwij.until && serverNow() > nazwij.until)) {
        trop.nazwij = null
        return []
      }
      const {cost: cena} = nameQuote({co: 'miasto', population: t.population}, t, serverNow())
      // Po zakupach zwykle jest pusto w kieszeni: propozycja czeka, aż będzie za co, a cenę mówi od razu
      if (ui.me.money < cena) return []
      nazwij.until ??= serverNow() + PROPOZYCJA_MS
      // Przysiółek też przyjmie, że jest wsią; miastem robi się dopiero miasteczko
      const wies = townRank(t.population) < 2
      return [
        {
          id: 'nazwij',
          icon: 'olowek',
          text: cena
            ? wies
              ? tr('Nazwij swoją wieś: {cena:zl}', {cena})
              : tr('Nazwij swoje miasto: {cena:zl}', {cena})
            : tr('Nazwij swoją wieś za darmo'),
          run: () => {
            trop.nazwij = null
            openPanel({kind: 'miasto', id: t.id, pisz: true})
          }
        }
      ]
    },

    update(f) {
      wczytajTrop()
      igla.turned = f.stage.turned
      const {znacznik} = trop
      const {me} = ui
      choragiewka.visible = strzalka.visible = false
      if (!znacznik || !me) return
      if (ktory !== znacznik) {
        ktory = znacznik
        odszedl = false
      }
      const {x: px, y: py} = mojeMiejsce()
      const {nawigacja} = trop
      // W trakcie nawigacji chorągiewka stoi tam, gdzie kończy się ten krok, a koniec drogi ogłasza podroz.ts
      const {x, y} = (nawigacja && koniecKroku()) ?? {x: znacznik.x + 0.5, y: znacznik.y + 0.5}
      const ile = Math.hypot(x - px, y - py)
      if (nawigacja) odszedl = false
      else if (ile > NA_MIEJSCU * 3) odszedl = true
      else if (odszedl && ile < NA_MIEJSCU) {
        zdejmijZnacznik()
        audio.play('ui-klik')
        toast(tr('Na miejscu. Znacznik zwinięty.'), 'dobrze')
        return
      }
      if (ile < WIDAC) {
        choragiewka.visible = true
        choragiewka.position.set(x, world.ground(x, y), y)
        choragiewka.rotation.y = Math.sin(f.now / 700) * 0.22
        // Z daleka rośnie, żeby było ją widać nad dachami
        choragiewka.scale.setScalar(Math.max(1, f.grow, ile / 16))
      }
      if (sprawy.cel !== 'znacznik' || me.riding !== null || (!nawigacja && ile < NA_MIEJSCU + 1)) return
      const na = nawigacja ? dokadStrzalka() : {x, y}
      if (!na) return
      const kat = Math.atan2(na.y - py, na.x - px)
      // Wokół auta trzeba objechać maskę
      const r = (me.auto !== null || me.statek !== null ? 2.4 : 1.35) + Math.sin(f.now / 200) * 0.07
      strzalka.visible = true
      przyNogach({x: px, y: py}, kat, r, 0.17).decompose(strzalka.position, strzalka.quaternion, strzalka.scale)
    }
  }
}
