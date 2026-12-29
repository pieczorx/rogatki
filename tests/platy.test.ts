import {Mesh, PerspectiveCamera, SphereGeometry} from 'three'
import {beforeEach, describe, expect, it} from 'vitest'
import {env} from '../src/client/render/env.ts'
import {Plat, przytnij} from '../src/client/render/plat.ts'

/** Dom o boku dwóch pól i podanej wysokości, na osobnym kawałku mapy */
function dom(x: number, z: number, high: number): Plat {
  const m = new Mesh(new SphereGeometry(1, 6, 4))
  m.position.set(x, high / 2, z)
  m.scale.y = high / 2
  const p = new Plat()
  p.postaw(m)
  return p
}

describe('kawałki mapy poza kadrem', () => {
  // Kamera jak w grze: z góry, skośnie, 30 pól od gracza
  const camera = new PerspectiveCamera(30, 16 / 9, 9, 1000)
  camera.position.set(0, 21, 21)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  beforeEach(() => void env.sun.value.set(0, 1, 0))

  it('zostaje to, co widać, a znika to, co za plecami i z boku', () => {
    const [tu, zaPlecami, zBoku] = [dom(0, 0, 3), dom(0, 60, 3), dom(70, 0, 3)]
    przytnij([tu, zaPlecami, zBoku], camera)
    expect([tu, zaPlecami, zBoku].map(p => p.visible)).toEqual([true, false, false])
  })

  it('wieżowiec poza kadrem zostaje, dopóki rzuca w kadr cień', () => {
    const wieza = dom(24, 0, 20)
    przytnij([wieza], camera)
    expect(wieza.visible).toBe(false)
    // Słońce nisko po prawej: cień kładzie się w lewo, przez środek ekranu
    env.sun.value.set(0.9, 0.44, 0).normalize()
    przytnij([wieza], camera)
    expect(wieza.visible).toBe(true)
    env.sun.value.x *= -1
    przytnij([wieza], camera)
    expect(wieza.visible).toBe(false)
  })

  it('pod napisami nie ma świata, a pusty kawałek nie wchodzi na scenę wcale', () => {
    const tu = dom(0, 0, 3)
    const pusty = new Plat()
    przytnij([tu, pusty], camera)
    expect([tu.visible, pusty.visible]).toEqual([true, false])
    przytnij([tu], null)
    expect(tu.visible).toBe(false)
  })
})
