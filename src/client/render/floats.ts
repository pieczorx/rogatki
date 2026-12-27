import type {Scene, Sprite} from 'three'
import {label, type LabelStyle, sizeLabel} from './labels.ts'

interface Float {
  sprite: Sprite
  x: number
  y: number
  z: number
  age: number
  life: number
  rise: number
  size: number
  /** Dymek idzie za kimś, kto się rusza */
  follow?: () => {x: number; y: number; z: number} | null
}

/** Napisy, które wyskakują, żyją chwilę i znikają: zarobek, okrzyki, awans */
export class Floats {
  readonly #scene: Scene
  readonly #list: Float[] = []

  constructor(scene: Scene) {
    this.#scene = scene
  }

  add(
    x: number,
    y: number,
    z: number,
    text: string,
    style: LabelStyle,
    o: {life?: number; rise?: number; size?: number; follow?: Float['follow']} = {}
  ): void {
    if (this.#list.length > 40) this.#drop(0)
    const sprite = label(text, style)
    this.#scene.add(sprite)
    this.#list.push({
      sprite,
      x,
      y,
      z,
      age: 0,
      life: o.life ?? 1.8,
      rise: o.rise ?? 1.1,
      size: o.size ?? 1,
      ...(o.follow ? {follow: o.follow} : {})
    })
  }

  say(x: number, y: number, z: number, text: string, life = 2.4): void {
    this.add(x, y, z, text, 'krzyk', {life, rise: 0.25})
  }

  #drop(i: number): void {
    const f = this.#list[i]
    if (!f) return
    this.#scene.remove(f.sprite)
    f.sprite.material.dispose()
    this.#list.splice(i, 1)
  }

  update(dt: number, grow: number): void {
    for (let i = this.#list.length - 1; i >= 0; i--) {
      const f = this.#list[i]!
      f.age += dt
      if (f.age >= f.life) {
        this.#drop(i)
        continue
      }
      const at = f.follow?.() ?? f
      const t = f.age / f.life
      // Wyskok z lekkim przestrzeleniem, a na końcu znikanie
      const pop = f.age < 0.24 ? 1.18 * Math.sin((f.age / 0.24) * 1.9) : 1
      sizeLabel(f.sprite, grow * f.size * Math.max(0.01, pop))
      f.sprite.material.opacity = Math.min(1, (1 - t) * 4)
      f.sprite.position.set(at.x, at.y + f.rise * (1 - (1 - t) ** 2.4), at.z)
    }
  }
}
