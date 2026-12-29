import '@fontsource-variable/sofia-sans-extra-condensed'
import {Play} from '../src/client/game.ts'
import {connect} from '../src/client/net.ts'
import {useKey} from '../src/client/profile.ts'
import {Stroll} from '../src/client/walk.ts'

// Sama gra, bez paneli: do szybkich zdjęć świata. ?klucz=… wchodzi postacią, którą ktoś wcześniej przygotował w bazie.
const klucz = new URLSearchParams(location.search).get('klucz')
if (klucz) useKey(klucz)
void document.fonts.load('700 24px "Sofia Sans Extra Condensed Variable"', 'ĄĆĘŁŃÓŚŹŻabc').then(() => {
  const play = new Play(document.querySelector<HTMLCanvasElement>('#c')!)
  Object.assign(window, {rogatki: {...play.debug, Stroll}})
  connect()
})
