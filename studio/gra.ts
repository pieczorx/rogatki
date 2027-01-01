import {createApp} from 'vue'
import '@fontsource-variable/sofia-sans'
import '@fontsource-variable/sofia-sans-extra-condensed'
import {Play} from '../src/client/game.ts'
import {connect} from '../src/client/net.ts'
import {useKey} from '../src/client/profile.ts'
import {ui} from '../src/client/state.ts'
import {Stroll} from '../src/client/walk.ts'

// Sama gra, do szybkich zdjęć świata. ?klucz=… wchodzi postacią, którą ktoś wcześniej przygotował w bazie, a ?panele=1 dodaje interfejs.
const q = new URLSearchParams(location.search)
const klucz = q.get('klucz')
if (klucz) useKey(klucz)
void document.fonts.load('700 24px "Sofia Sans Extra Condensed Variable"', 'ĄĆĘŁŃÓŚŹŻabc').then(async () => {
  const play = new Play(document.querySelector<HTMLCanvasElement>('#c')!)
  Object.assign(window, {wykolejka: {...play.debug, Stroll}})
  connect()
  if (!q.has('panele')) return
  await import('../src/client/style.css')
  const {default: Interfejs} = await import('../src/client/ui/Interfejs.vue')
  while (ui.phase !== 'gra') await new Promise(r => setTimeout(r, 50))
  createApp(Interfejs).mount(document.body.appendChild(document.createElement('div')))
})
