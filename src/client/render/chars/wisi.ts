import {RZAD} from '../../../shared/zwodzone.ts'
import {B} from './bones.ts'
import type {Figure} from './figure.ts'
import {both, mood} from './moves.ts'
import type {Pose} from './pose.ts'

const {sin, cos, max, min, floor, PI} = Math
const ease = (x: number): number => {
  const t = max(0, min(1, x))
  return t * t * (3 - 2 * t)
}

/** Ręce wyciągnięte w górę i odrobinę przed siebie, bo tam jest krawędź */
const WYCIAG = 2.78
/** Tyle od jezdni jest oś ciała: leży się na brzuchu, a nie w deskach */
const NAD_DESKAMI = 0.07
/** O ile palce zawijają się na krawędzi */
const CHWYT = 1.5

/** Krawędź przęsła w świecie tam, gdzie ktoś ją trzyma */
export interface Krawedz {
  x: number
  y: number
  z: number
  /** W którą stronę jest środek przeprawy; tam patrzy ten, kto leży na przęśle */
  yaw: number
  /** O ile przęsło się już podniosło, w radianach */
  kat: number
}

export interface Zwis {
  /** Stopy, pochylenie i przechył */
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  roll: number
  /** 0 = leży na płask, 1 = wisi pionowo */
  pion: number
  /** Głowa, dla kamery w oczach */
  oczy: {x: number; y: number; z: number}
}

/** Kto w jakim jest kawałku wymachu: cały rząd od góry do dołu kołysze się razem, a każda kolumna po swojemu */
const wymach = (t: number, m: number, pion: number, szarpie: number): number =>
  (sin(t * 2.1 + (m % 8) * 1.9) * 0.085 + sin(t * 5.3 + m) * 0.05 * szarpie) * pion

/**
 * Gdzie jest ciało kogoś, kto trzyma się krawędzi. Leży na przęśle brzuchem do jezdni, głową do krawędzi, a im wyżej idzie
 * przęsło, tym bardziej to leżenie jest wiszeniem. `rzad` 1 i dalej trzyma się kostek tego nad sobą.
 */
export function zwis(fig: Figure, size: number, at: Krawedz, m: number, t: number, szarpie: number): Zwis {
  const pion = sin(min(PI / 2, max(0, at.kat)))
  const pitch = PI / 2 - at.kat
  const roll = wymach(t, m, pion, szarpie)
  const [sy, cy, sp, cp] = [sin(at.yaw), cos(at.yaw), sin(pitch), cos(pitch)]
  // Osie ciała w świecie: w górę wzdłuż przęsła, odchylone o wymach, i brzuchem do jezdni
  const up = [-sin(roll) * cy + cos(roll) * sy * sp, cos(roll) * cp, sin(roll) * sy + cos(roll) * cy * sp] as const
  const przod = [sy * cp, -sp, cy * cp] as const
  const ramie = fig.pivot[B.ARM_L * 3 + 1]!
  const siega = (ramie - (ramie - fig.grip[1]) * cos(WYCIAG)) * size + RZAD * floor(m / 8)
  const w = (h: number, d: number): {x: number; y: number; z: number} => ({
    x: at.x - up[0] * h - przod[0] * d,
    y: at.y - up[1] * h - przod[1] * d,
    z: at.z - up[2] * h - przod[2] * d
  })
  return {
    ...w(siega, NAD_DESKAMI),
    yaw: at.yaw,
    pitch,
    roll,
    pion,
    oczy: w(siega - fig.eye * size, NAD_DESKAMI + 0.06)
  }
}

/** Majta nogami, rozgląda się, a co kilka sekund ześlizguje mu się jedna ręka */
export function zawis(p: Pose, t: number, seed: number, pion: number, szarpie: number): void {
  const beat = t / 5.2 + seed * 0.31
  const n = floor(beat)
  const u = (beat - n) * 5.2
  // Zaraz po złapaniu obie ręce trzymają mocno
  const slizga = t > 3 && pion > 0.8 ? ease(u / 0.18) * ease((1.15 - u) / 0.3) : 0
  const ktora = n % 2 ? 1 : -1
  both(s => {
    const k = s === ktora ? slizga : 0
    p.arm(s, WYCIAG - k * (1.5 + sin(u * 17) * 0.5), 0.06 + k * 0.7, k * 0.3)
    p.turn(s > 0 ? B.FINGERS_L : B.FINGERS_R, 0, 0, -s * CHWYT * (1 - k))
  })
  // Przed sobą ma jezdnię, więc nogi latają tylko do tyłu i na boki
  const zryw = max(szarpie, max(0, sin(t * 0.83 + seed)) ** 2, slizga) * pion
  const tempo = 6.2 + (seed % 3) * 0.5
  both(s => {
    const q = sin(t * tempo + (s > 0 ? 0 : PI))
    p.leg(s, -(0.12 + 0.28 * pion) * (1 + q) - zryw * 0.42 * (1 + q), 0.05 + zryw * 0.16, 0.35 + max(0, q) * 0.5)
  })
  p.turn(B.CHEST, -0.06 * pion, 0, slizga * ktora * 0.16)
  p.turn(B.HEAD, -0.22 + sin(t * 0.9 + seed) * 0.2 * pion, sin(t * 0.62 + seed * 1.3) * 0.75 * pion, slizga * ktora * -0.2)
  mood(p, slizga > 0.2 || pion < 0.95 ? 'szok' : floor(t / 3.7 + seed) % 2 ? 'wysilek' : 'szok', 0.9)
}
