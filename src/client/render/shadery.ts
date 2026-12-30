import {BackSide, BufferAttribute, BufferGeometry, Color, InstancedMesh, type Material, Mesh, MeshDepthMaterial, type Object3D} from 'three'
import {SIEC, WORLD} from './kit.ts'

/** Shader zależy od tego, jakie dane niesie siatka, choć tu nie ma ani jednego wierzchołka */
const PUSTA = new BufferGeometry()
for (const name of ['position', 'normal', 'color']) PUSTA.setAttribute(name, new BufferAttribute(new Float32Array(), 3))
/** Woda i pogoda liczą wszystko w shaderze i mają same położenia */
const GOLA = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(), 3))
const wzorce = new Map<string, Mesh>()

/**
 * Mówi, że rzecz z tym materiałem wejdzie na scenę dopiero w trakcie gry. Karta kompiluje shadery równolegle, ale tylko
 * zamówione razem, a każdy z osobna zatrzymałby klatkę na kilkadziesiąt milisekund.
 */
export function zapowiedz(
  name: string,
  material: Material,
  rodzaj: 'sztuka' | 'gola' | 'kopie' | 'barwne' | 'paczka' = 'sztuka',
  cien?: Material
): void {
  const siatka = rodzaj === 'gola' ? GOLA : PUSTA
  const mesh = rodzaj === 'kopie' || rodzaj === 'barwne' ? new InstancedMesh(siatka, material, 1) : new Mesh(siatka, material)
  if (mesh instanceof InstancedMesh && rodzaj === 'barwne') mesh.setColorAt(0, new Color())
  if (rodzaj === 'paczka') Object.assign(mesh, {isBatchedMesh: true, _colorsTexture: null})
  mesh.castShadow = rodzaj !== 'gola'
  if (cien) mesh.customDepthMaterial = cien
  wzorce.set(name, mesh)
}

zapowiedz('swiat', WORLD)
zapowiedz('swiat-kopie', WORLD, 'kopie')
zapowiedz('swiat-barwne', WORLD, 'barwne')
zapowiedz('siec', SIEC)

/** Po jednej pustej siatce na każdy zapowiedziany materiał */
export const zapowiedziane = (): Mesh[] => [...wzorce.values()]

const CIEN = new MeshDepthMaterial({side: BackSide})

/** Czym three narysuje cień tej rzeczy */
export function cienia(o: Object3D): Material | null {
  if (!(o instanceof Mesh) || !o.castShadow) return null
  const material = (o.customDepthMaterial as Material | undefined) ?? CIEN
  material.side = BackSide
  return material
}
