import type {GlassesId} from '../../../shared/characters.ts'
import type {Svg} from '../types.ts'

const INK = '#211B2E'

/** Ten sam rysunek przy obu oczach, dzięki czemu światło pada na oba z tej samej strony */
const twice = (svg: Svg): Svg => `<g transform="translate(-50 0)">${svg}</g><g transform="translate(50 0)">${svg}</g>`
/** Rysunek prawej strony i jego lustrzane odbicie */
const mirrored = (svg: Svg): Svg => `${svg}<g transform="scale(-1 1)">${svg}</g>`

/** Kolorowa oprawka z konturem po obu stronach */
const frame = (d: string, color: string, width: number): Svg =>
  `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${d}" stroke="${INK}" stroke-width="${width + 10}"/><path d="${d}" stroke="${color}" stroke-width="${width}"/></g>`

const HEART = 'M4 48C-32 22-46 4-42-16C-38-42-6-44 4-20C14-44 46-42 50-16C54 4 40 22 4 48z'
const HEART_LEFT = 'M-4 48C-40 22-54 4-50-16C-46-42-14-44-4-20C6-44 38-42 42-16C46 4 32 22-4 48z'
const CAT_EYE = 'M12-4Q12-32 44-32Q74-32 102-50Q100 2 86 20Q72 37 48 36Q14 34 12-4z'

/** Wierzchołki pulchnej gwiazdy: na przemian czubek i wcięcie, zaczynając od góry */
const STAR = Array.from({length: 10}, (_, i) => {
  const angle = (i * Math.PI) / 5 - Math.PI / 2
  const radius = i % 2 ? 31 : 51
  return [Math.round(Math.cos(angle) * radius), Math.round(Math.sin(angle) * radius)] as const
})
const DISCO = ['#F58FA8', '#8257B0', '#7CC6E8', '#5B3A85', '#F58FA8', '#5B3A85', '#CF5F7F', '#8257B0', '#7CC6E8', '#CF5F7F']
const star = `${STAR.map(([x, y], i) => {
  const [nx, ny] = STAR[(i + 1) % 10]!
  return `<path d="M0 0L${x} ${y}L${nx} ${ny}z" fill="${DISCO[i]}"/>`
}).join('')}`
const STAR_PATH = `M${STAR.map(p => p.join(' ')).join('L')}z`

/** Układ: (0,0) = punkt między oczami, oczy na x = ±50, każde ma promień około 27. */
export const GLASSES_ART: Partial<Record<GlassesId, Svg>> = {
  lotnik: `${mirrored(`<path d="M84-17L108-21V7L84 15z" fill="#8F5A2C" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M94-12L103-13.5M94 8L103 5.5" stroke="#C98A4B" stroke-width="3" stroke-linecap="round"/>`)}
<path d="M-12-9h24v18h-24z" fill="#8F5A2C" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
${twice(`<circle r="30" fill="#7CC6E8" opacity=".3"/><path d="M-20 6L4-22M-10 14L16-16" stroke="#FFF" stroke-width="5" stroke-linecap="round" opacity=".75"/>
${frame('M-37 0A37 37 0 1 1 37 0A37 37 0 1 1-37 0z', '#FFC72E', 10)}
<path d="M36-8A37 37 0 0 1-12 35" fill="none" stroke="#E09A12" stroke-width="10"/><path d="M-35-12A37 37 0 0 1-20-31" fill="none" stroke="#FFF3D6" stroke-width="4" stroke-linecap="round"/>
<path d="M0-37v.1M0 37v.1M37 0v.1M-37 0v.1" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`)}`,

  sloneczne: `${mirrored(`<path d="M90-22L112-28" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>`)}
<path d="M-16-18Q0-28 16-18" fill="none" stroke="${INK}" stroke-width="11"/>
${mirrored(`<path d="M8-30Q52-42 100-32Q104-30 102-24L97 6Q90 38 54 38Q18 38 12 4L6-24Q5-29 8-30z" fill="${INK}"/><path d="M17-20Q54-30 91-22L87 4Q81 29 54 29Q27 29 21 4z" fill="#3A3548"/><path d="M23 8Q54 0 86 8Q79 29 54 29Q29 29 23 8z" fill="#5B3A85"/>`)}
${twice('<path d="M-14 8L2-21H14L-4 14z" fill="#E3E9F0" opacity=".9"/><path d="M6 11L23-21H28L12 14z" fill="#E3E9F0" opacity=".9"/>')}`,

  serca: `${mirrored(`<path d="M100-14L114-20" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M100-14L113-19.5" stroke="#CF5F7F" stroke-width="5" stroke-linecap="round"/>`)}
<g transform="translate(-50 0)"><path d="${HEART_LEFT}" fill="#F58FA8" opacity=".32"/>${frame(HEART_LEFT, '#F58FA8', 9)}<path d="M42-16C46 4 32 22-4 48" fill="none" stroke="#CF5F7F" stroke-width="9" stroke-linecap="round"/><path d="M-48-20Q-44-34-31-35" fill="none" stroke="#FFF" stroke-width="4" stroke-linecap="round"/></g>
<g transform="translate(50 0)"><path d="${HEART}" fill="#F58FA8" opacity=".32"/>${frame(HEART, '#F58FA8', 9)}<path d="M50-16C54 4 40 22 4 48" fill="none" stroke="#CF5F7F" stroke-width="9" stroke-linecap="round"/><path d="M-40-20Q-36-34-23-35" fill="none" stroke="#FFF" stroke-width="4" stroke-linecap="round"/></g>`,

  monokl: `<g fill="none" stroke-linecap="round"><path d="M86 16C112 34 88 62 102 88" stroke="${INK}" stroke-width="11"/><path d="M86 16C112 34 88 62 102 88" stroke="#FFC72E" stroke-width="5" stroke-dasharray="4 7"/></g>
<g stroke="${INK}" stroke-width="5"><circle cx="102" cy="92" r="6" fill="#E09A12"/><circle cx="102" cy="113" r="17" fill="#FFC72E"/><circle cx="102" cy="113" r="10" fill="#FFF3D6" stroke-width="3"/><path d="M102 107v6l5 3" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>
<circle cx="50" r="34" fill="#E3E9F0" opacity=".35"/><path d="M28 6L54-24M40 14L68-18" stroke="#FFF" stroke-width="5" stroke-linecap="round" opacity=".85"/>
${frame('M14 0A36 36 0 1 1 86 0A36 36 0 1 1 14 0z', '#FFC72E', 8)}
<path d="M86-6A36 36 0 0 1 38 34" fill="none" stroke="#E09A12" stroke-width="8"/><path d="M16-12A36 36 0 0 1 30-30" fill="none" stroke="#FFF3D6" stroke-width="4" stroke-linecap="round"/>`,

  babcia: `${mirrored(`<g fill="none" stroke-linecap="round"><path d="M104-40C130-14 126 40 100 74" stroke="${INK}" stroke-width="12" stroke-dasharray="0 11"/><path d="M104-40C130-14 126 40 100 74" stroke="#FFF3D6" stroke-width="7" stroke-dasharray="0 11"/></g>`)}
<path d="M-14-10Q0-20 14-10" fill="none" stroke="${INK}" stroke-width="16"/><path d="M-14-10Q0-20 14-10" fill="none" stroke="#8257B0" stroke-width="7"/>
${mirrored(`<path d="${CAT_EYE}" fill="#E3E9F0" opacity=".3"/>${frame(CAT_EYE, '#8257B0', 9)}<path d="M86-41L102-50L99-30" fill="none" stroke="#5B3A85" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>
<g fill="#FFF3D6" stroke="${INK}" stroke-width="3"><circle cx="98" cy="-43" r="6"/><circle cx="82" cy="-38" r="4.5"/><circle cx="69" cy="-34" r="3.5"/></g>`)}
${twice('<path d="M-20 8L0-20M-9 16L14-14" stroke="#FFF" stroke-width="5" stroke-linecap="round" opacity=".8"/>')}`,

  opaska: `<g fill="none" stroke-linecap="round"><path d="M16-20Q-40-54-99-56M92-22L107-29" stroke="${INK}" stroke-width="15"/><path d="M16-20Q-40-54-99-56M92-22L107-29" stroke="#E5383B" stroke-width="6"/></g>
<path d="M6-24Q50-44 98-26Q104-22 101-12Q92 26 60 40Q52 43 45 39Q12 22 4-14Q3-22 6-24z" fill="#3A3548" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
<path d="M16-16Q50-31 88-19" fill="none" stroke="#727F93" stroke-width="4" stroke-linecap="round"/>
<path d="M36-6L30-22L45-14Q52-16 59-14L74-22L68-6Q74 2 70 10Q67 15 62 16V25H42V16Q37 15 34 10Q30 2 36-6z" fill="#FFF3D6" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
<g fill="${INK}"><ellipse cx="44" cy="4" rx="5" ry="6"/><ellipse cx="60" cy="4" rx="5" ry="6"/><path d="M52 10l3 5h-6z"/></g><path d="M49 19v6M55 19v6" stroke="${INK}" stroke-width="3"/>`,

  kino: `${mirrored(`<path d="M102-38L114-31V-9L102-2z" fill="#D9C7A0" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`)}
<path d="M-86-26h68v54h-68z" fill="#E5383B" opacity=".5"/><path d="M18-26h68v54h-68z" fill="#4B9CC4" opacity=".55"/>
<path d="M-78 4L-54-24h14l-30 36zM26 4L50-24h14L34 12z" fill="#FFF" opacity=".5"/>
<path fill-rule="evenodd" d="M-104-48H104Q108-48 107-42L99 34Q98 42 90 42H28Q18 42 14 32Q0 8-14 32Q-18 42-28 42H-90Q-98 42-99 34L-107-42Q-108-48-104-48zM-86-22L-83 28H-22L-18-22zM86-22L83 28H22L18-22z" fill="#FFF3D6" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
<path d="M-101-45H101L99-29H-99z" fill="#3A3548"/><path d="M-86-37H90" stroke="#FFF3D6" stroke-width="7" stroke-dasharray="9 10"/>`,

  gwiazdy: `${mirrored(`<path d="M92-12L114-20" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M92-12L113-19.5" stroke="#E09A12" stroke-width="5" stroke-linecap="round"/>`)}
<g transform="translate(-52 0)">${star}${frame(STAR_PATH, '#FFC72E', 8)}</g><g transform="translate(52 0)">${star}${frame(STAR_PATH, '#FFC72E', 8)}</g>
<path d="M-68-24q3 11 13 13q-10 3-13 14q-3-11-13-14q10-2 13-13zM66-4q2 8 10 10q-8 2-10 10q-2-8-10-10q8-2 10-10z" fill="#FFF"/>`
}
