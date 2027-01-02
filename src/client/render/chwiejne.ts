import {type BufferGeometry, Mesh} from 'three'
import {type Shape, WORLD} from './kit.ts'
import type {Ruchoma} from './ruchome.ts'

/**
 * Części budynków, które stoją jak cała reszta, dopóki ktoś ich nie rozrusza: wieża, pieróg, ręka syrenki. Każda jest osobną
 * siatką, żeby easter egg mógł ją przechylić, a domy wokół zostały sklejone w jedną.
 */
export const chwiejne = new Map<number, Mesh>()
const siatki = new WeakMap<Shape, BufferGeometry>()

export function chwiejna(budynek: number, {part, x, y, z, turn}: Ruchoma): Mesh {
  let g = siatki.get(part.shape)
  if (!g) siatki.set(part.shape, (g = part.shape.build()))
  const mesh = new Mesh(g, WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.position.set(x, y, z)
  mesh.rotation.y = turn
  // Od tego ustawienia liczy się każde przechylenie
  mesh.userData.turn = turn
  chwiejne.set(budynek, mesh)
  return mesh
}
