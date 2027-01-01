// Cała gra na osobnym serwerze próbnym, żeby testy nie bałaganiły w cudzym świecie: ?serwer=4713&graj
import './zabawy-serwer.ts'
import {createApp} from 'vue'
import {waterNear} from '../src/shared/fish.ts'
import {isWater} from '../src/shared/worldgen.ts'
import App from '../src/client/App.vue'
import {party, play} from '../src/client/party.ts'
import {ui} from '../src/client/state.ts'
import {findPath, Stroll} from '../src/client/walk.ts'
import {world} from '../src/client/world.ts'
import '@fontsource-variable/sofia-sans'
import '@fontsource-variable/sofia-sans-extra-condensed'
import '../src/client/style.css'

createApp(App).mount('#app')

const czekaj = (ms: number): Promise<void> => new Promise(r => setTimeout(r, ms))
const ja = (): {x: number; y: number} => (window as unknown as {wykolejka: {self: {x: number; y: number}}}).wykolejka.self

/** Idzie jak gracz, omijając domy i wodę */
async function idz(x: number, y: number): Promise<boolean> {
  const droga = new Stroll()
  const self = ja()
  if (!droga.start(self, {x, y})) return false
  for (let i = 0; i < 1500 && droga.active; i++) {
    droga.step(self, 0.033)
    await czekaj(33)
  }
  return Math.hypot(self.x - x, self.y - y) < 1.2
}

/** Najbliższy brzeg, z którego da się zarzucić wędkę */
function brzeg(): {x: number; y: number} | null {
  const self = ja()
  let naj = null as {x: number; y: number; far: number} | null
  for (let dx = -25; dx <= 25; dx++)
    for (let dy = -25; dy <= 25; dy++) {
      const [x, y, far] = [Math.floor(self.x) + dx + 0.5, Math.floor(self.y) + dy + 0.5, Math.hypot(dx, dy)]
      const lad = !isWater(world.kind(Math.floor(x), Math.floor(y))) && !world.occupied(Math.floor(x), Math.floor(y))
      if (!lad || (naj && far >= naj.far) || !waterNear((tx, ty) => world.kind(tx, ty), x, y)) continue
      if (findPath(self, {x, y})) naj = {x, y, far}
    }
  return naj
}
Object.assign(window, {party, play, ui, world, czekaj, idz, brzeg})
