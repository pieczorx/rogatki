import {type IUniform, type MeshStandardMaterial, Vector4} from 'three'

/**
 * Liście tuż przed oczami. Z góry nikomu nie przeszkadzają, a z wysokości twarzy jeden krzak zasłania cały świat,
 * więc to, co rośnie między kamerą a głową postaci i zaraz obok, przygasa ziarnem, a pień i ściana zostają.
 */
const oko: {uOko: IUniform<Vector4>; uGlowa: IUniform<Vector4>} = {
  /** Miejsce kamery i jak bardzo patrzymy z oczu, 0-1 */
  uOko: {value: new Vector4()},
  /** Głowa postaci i promień, od którego liść jest już cały */
  uGlowa: {value: new Vector4(0, 0, 0, 1)}
}

/** Z oczu przygasa pół pokoju dookoła, a zza pleców tylko to, co wisi na linii od kamery do postaci */
const [Z_OCZU, ZZA_PLECOW] = [1.05, 0.6]

type Punkt = {x: number; y: number; z: number}

export function odslon(kamera: Punkt | null, glowa: Punkt | null, ile: number): void {
  oko.uOko.value.w = kamera ? ile : 0
  if (!kamera) return
  oko.uOko.value.set(kamera.x, kamera.y, kamera.z, ile)
  const {x, y, z} = glowa ?? kamera
  oko.uGlowa.value.set(x, y, z, glowa ? ZZA_PLECOW : Z_OCZU)
}

const HEAD = 'uniform vec4 uOko, uGlowa;'

/** `wszystko` = w tym materiale są same rośliny, więc przygasa też gałąź, a łan tylko przy samej twarzy */
const body = (wszystko: boolean): string => /* glsl */ `
if (uOko.w > 0.0) {
  float gatunek = floor(floor(vFx.w * 255.0 + 0.5) / 32.0);
  if (${wszystko ? 'true' : 'gatunek == 1.0 || gatunek == 5.0 || gatunek == 3.0'}) {
    vec3 ku = uGlowa.xyz - uOko.xyz;
    vec3 od = vSpot - uOko.xyz;
    float dal = distance(od, ku * clamp(dot(od, ku) / max(0.0001, dot(ku, ku)), 0.0, 1.0));
    float zasieg = uGlowa.w * (gatunek == 4.0 ? 0.4 : 1.0);
    float caly = smoothstep(zasieg * 0.34, zasieg, dal);
    float ziarno = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (ziarno * uOko.w > caly) discard;
  }
}
`

export const przygasza = (shader: {uniforms: Record<string, IUniform>; fragmentShader: string}, wszystko: boolean): void => {
  Object.assign(shader.uniforms, oko)
  // vSpot jest zadeklarowany dalej, przez sam materiał świata
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${HEAD}`)
    .replace('#include <color_fragment>', `#include <color_fragment>\n${body(wszystko)}`)
}

/** Uczy gotowy materiał świata, że liście przed oczami przygasają */
export function przygaszaj(material: MeshStandardMaterial): void {
  const before = material.onBeforeCompile
  const key = material.customProgramCacheKey
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    przygasza(shader, false)
  }
  material.customProgramCacheKey = () => `${key.call(material)}-liscie`
}
