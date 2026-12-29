import {BufferAttribute, BufferGeometry, Color, InstancedMesh, type Material, Mesh} from 'three'
import {SIEC, WORLD} from './kit.ts'

/** Shader zależy od tego, jakie dane niesie siatka, choć tu nie ma ani jednego wierzchołka */
const PUSTA = new BufferGeometry()
for (const name of ['position', 'normal', 'color']) PUSTA.setAttribute(name, new BufferAttribute(new Float32Array(), 3))
const wzorce = new Map<string, Mesh>()

/**
 * Mówi, że rzecz z tym materiałem wejdzie na scenę dopiero w trakcie gry. Karta kompiluje shadery równolegle, ale tylko
 * zamówione razem, a każdy z osobna zatrzymałby klatkę na kilkadziesiąt milisekund.
 */
export function zapowiedz(name: string, material: Material, rodzaj: 'sztuka' | 'kopie' | 'barwne' | 'paczka' = 'sztuka'): void {
  if (wzorce.has(name)) return
  const mesh = rodzaj === 'kopie' || rodzaj === 'barwne' ? new InstancedMesh(PUSTA, material, 1) : new Mesh(PUSTA, material)
  if (mesh instanceof InstancedMesh && rodzaj === 'barwne') mesh.setColorAt(0, new Color())
  if (rodzaj === 'paczka') Object.assign(mesh, {isBatchedMesh: true, _colorsTexture: null})
  wzorce.set(name, mesh)
}

zapowiedz('swiat', WORLD)
zapowiedz('swiat-kopie', WORLD, 'kopie')
zapowiedz('swiat-barwne', WORLD, 'barwne')
zapowiedz('siec', SIEC)

/** Po jednej pustej siatce na każdy zapowiedziany materiał */
export const zapowiedziane = (): Mesh[] => [...wzorce.values()]
