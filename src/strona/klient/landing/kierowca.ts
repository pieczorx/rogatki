import type {Scene} from 'three'
import {autoModel} from '../../../client/render/auta/index.ts'
import {Actor, type Doing} from '../../../client/render/chars/actor.ts'
import {B} from '../../../client/render/chars/bones.ts'
import type {Cast} from '../../../client/render/chars/cast.ts'
import {mood, talk} from '../../../client/render/chars/moves.ts'
import type {Look} from '../../../shared/characters.ts'
import {Auto} from './klocki.ts'
import {czlowiek, przechodzien} from './stroje.ts'

const {sin, abs, max, PI} = Math

/** Pan Zenek stoi między rogatkami. Sweter ma w szlabany, bo zdążył się przywiązać. */
export const ZENEK = czlowiek('kasz-bulka swet-rogatka jeans-marmurek kska-janusz', {
  body: 'okragla',
  skin: 2,
  face: 3,
  hair: 'wianuszek',
  hairColor: 10,
  beard: 'sumiaste'
})
export const KONDUKTOR = przechodzien('konduktor', {face: 13, hair: 'jez', hairColor: 10, beard: 'sumiaste', body: 'okragla'})
export const MASZYNISTA = czlowiek('dasz-kolej ts-sluzba ogr-maszynista polb-wujas', {
  skin: 3,
  face: 0,
  hair: 'krotkie',
  hairColor: 2,
  beard: 'drwal'
})
export const TOROWIEC = przechodzien('torowiec', {skin: 5, face: 0, beard: 'drwal', body: 'wysoka'})
export const BABCIA = przechodzien('parter', {skin: 1, face: 7, hair: 'trwala', hairColor: 8, body: 'krepa'})
export const WUJEK = przechodzien('dzialka', {face: 1, hair: 'wianuszek', hairColor: 11, body: 'krepa'})

/** Dach tam, gdzie wystaje kierowca, a nie tam, gdzie auto ma bagażnik */
function dachAuta(id: string, kolor: string): number {
  const {position: p} = autoModel(id, kolor, false)
  let dach = 0.15
  for (let i = 0; i < p.length; i += 3) if (abs(p[i]!) < 0.08 && abs(p[i + 2]!) < 0.08) dach = max(dach, p[i + 1]!)
  return dach
}

/** Auto i człowiek wystający z niego przez dach. Inaczej nie miałby gdzie wymachiwać rękami. */
export class Kierowca {
  readonly auto: Auto
  readonly #kto: Actor
  readonly #dach: number

  constructor(scene: Scene, id: string, kolor: string, look: Look) {
    this.auto = new Auto(scene, id, kolor)
    this.#dach = dachAuta(id, kolor)
    this.#kto = new Actor(look, 3)
    // Źrenice błyszczą jak szkło, więc z bliska słońce wybiela całe oko
    const fx = this.#kto.figure.model.geometry.getAttribute('fx').array
    for (let i = 1; i < fx.length; i += 4) if (fx[i]! > 220) fx[i] = 60
  }

  /** Wołać po `auto.ustaw`. `panika` 0 = ręce na dachu, 1 = obie w górze i krzyk. */
  rysuj(cast: Cast, t: number, panika = 1): void {
    const {position: p, rotation, scale} = this.auto.mesh
    const skala = scale.x
    if (skala < 0.3) return
    const skok = abs(sin(t * 4.25)) * 0.022 * panika
    const d: Doing = {x: p.x, y: p.y + (this.#dach - 0.175 + skok) * skala, z: p.z, speed: 0, scale: 0.98 * skala}
    this.#kto.yaw = rotation.y + PI / 2
    this.#kto.freeze(q => {
      const oddech = sin(t * 2.4)
      q.size(B.CHEST, 1 + oddech * 0.012, 1 + oddech * 0.02, 1 + oddech * 0.02)
      // Raz patrzy na pociąg, raz na szlaban, bo jedno z dwojga musi ustąpić
      const patrzy = (sin(t * 1.5) * 0.55 - 0.2) * panika
      q.turn(B.HEAD, sin(t * 1.7) * 0.03, patrzy, sin(t * 4.5) * 0.09 * panika)
      q.turn(B.CHEST, 0, patrzy * 0.25, sin(t * 4.5) * 0.06 * panika)
      // Szeroko na boki, bo wyżej ręce chowają się za głową; każda ręka trochę po swojemu: widać go z drugiego końca wsi
      for (const s of [1, -1] as const) {
        const f = t * 8.5 - (s > 0 ? 0.4 : -0.5)
        q.arm(
          s,
          0.9 * (1 - panika) + 0.15 * panika,
          0.35 + panika * (1.36 + sin(f) * 0.6),
          0.5 * (1 - panika),
          panika * (0.05 + sin(f - 0.8) * 0.45),
          0.25 * (1 - panika)
        )
      }
      mood(q, panika > 0.5 ? 'szok' : 'zwykla', panika > 0.5 ? 0.8 : 1)
      if (panika > 0.5) talk(q, t, 0.9)
    })
    this.#kto.draw(cast, d)
  }
}
