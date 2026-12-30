import {MeshDepthMaterial, MeshStandardMaterial} from 'three'
import {dress} from '../kit.ts'
import {zapowiedz} from '../shadery.ts'
import {RUCH, RUCH_SCALE} from './bryla.ts'
import {PHASE_GLSL, WAHACZ} from './wahacz.ts'

/**
 * Materiał świata, który umie jeszcze toczyć koła, zapalać lampy i sadzać pasażerów. Każdy człon to jedna kopia
 * (InstancedMesh) z trzema wektorami:
 *   run  = droga w polach, lampy (przód + 4·tył + 16·numer), 1 = schowaj budkę, 2 = jest maszynista (w ładunku: zapełnienie 0-1)
 *   mood = okopcenie po kraksie 0-1, otwarcie drzwi (znak to burta), zasilanie 0-1, siła wstrząsu
 *   bend = krzywizna łuku, kwadrat połowy rozstawu wózków, światła autobusu (1 stop, 2 lewy, 4 prawy migacz),
 *          pałąki: o ile w prawo wisi drut, a od 5 w górę: 5 + jak bardzo opadły
 * Lampa: 0 zgaszona, 1 biała, 2 czerwona.
 */
export const RUN_SIZE = 4
export const MOOD_SIZE = 4
export const BEND_SIZE = 4

const is = (kind: keyof typeof RUCH): string => `rk == ${RUCH[kind]}.0`

const HEAD = /* glsl */ `
attribute vec4 ruch;
attribute vec4 run, mood;
attribute vec4 bend;
vec2 obrot(vec2 v, vec2 cs) { return vec2(v.x * cs.x - v.y * cs.y, v.x * cs.y + v.y * cs.x); }
`

/** Najpierw kąty, bo obracają się także ścianki, a z nimi światło */
const NORMAL = /* glsl */ `
float rk = ruch.w;
vec3 rp = ruch.xyz / ${RUCH_SCALE}.0;
float numer = floor(run.y / 16.0);
float lampy = run.y - numer * 16.0;
float stan = rp.x > 0.0 ? mod(lampy, 4.0) : floor(lampy / 4.0);
// Korby po obu stronach są przestawione o ćwierć obrotu, inaczej parowóz nie ruszyłby z martwego punktu
float bok = position.z < 0.0 ? 1.5708 : 0.0;
vec2 cs = vec2(1.0, 0.0);
float faza = ${PHASE_GLSL};
bool dookola = ${is('kolo')} || ${is('wahacz')} || ${is('korba')};
if (${is('kolo')}) { float a = -(run.x / rp.y + bok); cs = vec2(cos(a), sin(a)); }
else if (${is('wahacz')}) { float a = rp.z * sin(faza); cs = vec2(cos(a), sin(a)); }
else if (${is('korba')}) { float a = rp.z * faza; cs = vec2(cos(a), sin(a)); }
else if (${is('beben')}) { float a = run.x * 2.4 + uTime * 0.7; cs = vec2(cos(a), sin(a)); }
else if (${is('wiatrak')}) { float a = mod(uTime * 5.0, 6.28318); cs = vec2(cos(a), sin(a)); }
if (dookola) objectNormal.xy = obrot(objectNormal.xy, cs);
else if (${is('beben')}) objectNormal.yz = obrot(objectNormal.yz, cs);
else if (${is('wiatrak')}) objectNormal.xz = obrot(objectNormal.xz, cs);
`

/** Ile towaru widać, decyduje samo zapełnienie, więc wagony z węglem dzielą jedną siatkę, choć każdy wiezie inną ilość */
const LADUNEK = /* glsl */ `
if (${is('sztuka')}) { if (run.w < rp.z) transformed = vec3(0.0, 0.2, 0.0); }
else if (${is('poziom')}) {
  transformed.y -= rp.x * (1.0 - run.w);
  transformed.xz *= mix(rp.yz, vec2(1.0), run.w);
}
else if (${is('kopiec')}) transformed = rp + (transformed - rp) * pow(max(run.w, 0.0001), 0.3333);
else if (${is('slupek')}) transformed.y = rp.y + (transformed.y - rp.y) * run.w;
`

const PLACE = /* glsl */ `
bool schowane = ${is('budka')} && run.z > 0.5;
${LADUNEK}
if (dookola) transformed.xy = rp.xy + obrot(transformed.xy - rp.xy, cs);
else if (${is('korbowod')}) {
  float a = ${WAHACZ.swing} * sin(faza);
  transformed.xy += mix(rp.y * vec2(cos(faza) - 1.0, sin(faza)), rp.x * vec2(cos(a) - 1.0, sin(a)), rp.z);
}
else if (${is('drag')}) {
  float a = run.x / rp.y + bok;
  transformed.x += rp.x * (cos(a) - 1.0);
  transformed.y -= rp.x * sin(a) * (1.0 - rp.z);
}
else if (${is('beben')}) transformed.yz = vec2(rp.y, 0.0) + obrot(transformed.yz - vec2(rp.y, 0.0), cs);
else if (${is('wiatrak')}) transformed.xz = rp.xz + obrot(transformed.xz - rp.xz, cs);
else if (${is('oko')} || ${is('powieka')}) {
  float mrug = fract(uTime * 0.19 + numer * 0.37);
  bool patrzy = stan == 1.0 && mrug > 0.035;
  schowane = schowane || (${is('oko')} ? !patrzy : patrzy);
}
else if (${is('pasazer')}) {
  schowane = schowane || run.w < rp.z;
  transformed.y += sin(uTime * 1.7 + rp.z * 40.0 + position.x * 9.0) * 0.0022;
}
else if (${is('drzwi')}) { if (position.z * mood.y > 0.0) transformed.x += rp.x * abs(mood.y); }
if (schowane) transformed = vec3(0.0, 0.2, 0.0);
else {
  // Koła i wózki idą po łuku, a pudło zostaje proste. Koło przesuwa się całe, więc liczy się jego oś.
  if (${is('kolo')} || ${is('drag')} || ${is('wozek')}) {
    float gdzie = ${is('kolo')} ? rp.x : transformed.x;
    transformed.z += bend.x * 0.5 * (gdzie * gdzie - bend.y);
  }
  if (${is('kolo')} && rp.z > 0.5) {
    float a = clamp(bend.x * 0.75, -0.5, 0.5);
    vec2 os = vec2(rp.x, transformed.z < 0.0 ? -0.13 : 0.13);
    transformed.xz = os + obrot(transformed.xz - os, vec2(cos(a), sin(a)));
  }
  else if (${is('palak')}) {
    float t = (transformed.y - rp.x) / (rp.y - rp.x);
    float opad = clamp(bend.w - 5.0, 0.0, 1.0);
    transformed.z += t * (bend.w < 4.0 ? bend.w + bend.x * 0.5 * (transformed.x * transformed.x - bend.y) : 0.0);
    transformed.y = mix(transformed.y, rp.x + 0.012 + t * 0.02, opad);
  }
  transformed.y += mood.w * sin(uTime * 41.0 + position.x * 3.0) * 0.012 * smoothstep(0.1, 0.4, position.y);
}
`

const COLOR = /* glsl */ `
if (${is('biala')}) {
  vColor.rgb = stan == 1.0 ? vec3(1.0, 0.93, 0.72) : vec3(0.2, 0.23, 0.26);
  vFx.x = stan == 1.0 ? 1.0 : 0.0;
} else if (${is('czerwona')}) {
  vColor.rgb = stan == 2.0 ? vec3(1.0, 0.07, 0.03) : vec3(0.24, 0.015, 0.015);
  vFx.x = stan == 2.0 ? 0.95 : 0.0;
} else if (${is('stop')}) {
  bool hamuje = mod(bend.z, 2.0) > 0.5;
  vColor.rgb = hamuje ? vec3(1.0, 0.1, 0.05) : vec3(0.24, 0.015, 0.015);
  vFx.x = hamuje ? 1.0 : 0.0;
} else if (${is('migacz')}) {
  bool swieci = mod(floor(bend.z / (rp.z > 0.0 ? 4.0 : 2.0)), 2.0) > 0.5 && fract(uTime * 1.4) < 0.55;
  vColor.rgb = swieci ? vec3(1.0, 0.5, 0.05) : vec3(0.32, 0.12, 0.02);
  vFx.x = swieci ? 1.0 : 0.0;
} else if (${is('lampka')}) {
  float mig = fract(rp.z * 0.27 + floor(uTime * 2.2) * 0.25);
  vFx.x = mig < 0.55 ? 0.95 : 0.0;
  if (mig >= 0.55) vColor.rgb *= 0.35;
} else if (${is('duch')}) {
  vFx.x = 0.61 + 0.06 * sin(uTime * 1.3 + position.x * 5.0);
} else if (vFx.x > 0.0 && vFx.x < 0.501) {
  vFx.x *= mood.z;
}
vColor.rgb *= 1.0 - mood.x * (0.45 + 0.3 * sin(position.x * 9.0 + position.y * 13.0 + numer));
`

function vehicleMaterial(): MeshStandardMaterial {
  const material = dress(new MeshStandardMaterial({vertexColors: true, roughness: 0.86, metalness: 0}))
  const world = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    // `dress` najpierw, bo kolory lamp muszą nadpisać to, co policzył dla pór roku
    world.call(material, shader, renderer)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${HEAD}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${NORMAL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${PLACE}`)
      .replace('#include <project_vertex>', `${COLOR}\n#include <project_vertex>`)
  }
  material.customProgramCacheKey = () => 'pojazd'
  return material
}

export const VEHICLE = vehicleMaterial()
zapowiedz('pojazd', VEHICLE, 'kopie')

/** Cień ładunku: bez tego pół wagonu węgla rzucałoby cień całego i samo w nim leżało */
export const CIEN_LADUNKU = new MeshDepthMaterial()
CIEN_LADUNKU.onBeforeCompile = shader => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 ruch;\nattribute vec4 run;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat rk = ruch.w;\nvec3 rp = ruch.xyz / ${RUCH_SCALE}.0;\n${LADUNEK}`)
}
CIEN_LADUNKU.customProgramCacheKey = () => 'cien-ladunku'
zapowiedz('ladunek', VEHICLE, 'kopie', CIEN_LADUNKU)
