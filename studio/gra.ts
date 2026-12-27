import '@fontsource-variable/sofia-sans-extra-condensed'
import {Play} from '../src/client/game.ts'
import {connect} from '../src/client/net.ts'

// Sama gra, bez paneli: do szybkich zdjęć świata
void document.fonts.load('700 24px "Sofia Sans Extra Condensed Variable"', 'ĄĆĘŁŃÓŚŹŻabc').then(() => {
  const play = new Play(document.querySelector<HTMLCanvasElement>('#c')!)
  Object.assign(window, {rogatki: play.debug})
  connect()
})
