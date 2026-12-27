import type {AnimalArt, Face, Fur} from '../types.ts'

const INK = '#211B2E'
const HOOF = '#3A3548'
const SNOUT = '#EFA08F'
const SNOUT_SHADE = '#CC7468'
const IVORY = '#FFF3D6'

/** Irokez: jeden kształt od czubka szczeciny do grzywki na czole. Zdradza nastrój szybciej niż mina. */
const MANE_UP =
  'M146 90Q132 68 134 44Q150 50 160 62Q156 38 166 20Q180 32 186 50Q190 24 206 8Q214 28 214 48Q226 30 242 24Q244 44 238 62Q252 50 268 48Q268 72 254 90'
const FRINGE = 'Q240 94 228 108Q221 99 215 95Q211 116 200 130Q189 116 185 95Q179 99 172 108Q160 94 146 90z'
const MANE: Record<Face, string> = {
  idle: MANE_UP + FRINGE,
  happy: MANE_UP + FRINGE,
  sad: 'M200 54C214 32 250 34 264 58C280 74 284 96 278 118Q268 100 254 92Q254 108 244 122Q233 104 222 97Q216 120 203 138Q190 120 183 97Q172 104 158 122Q148 108 148 92Q134 98 122 118C116 96 122 74 136 58C150 34 186 32 200 54z',
  shock: `M146 92L132 34L160 56L160 4L183 42L200-12L217 42L240 4L240 56L268 34L254 92${FRINGE}`
}

const GLINT_UP = 'M150 78Q146 68 146 60M174 66Q168 52 170 40M202 62Q198 44 204 28M228 68Q228 52 234 42'
const MANE_GLINT: Record<Face, string> = {
  idle: GLINT_UP,
  happy: GLINT_UP,
  sad: 'M136 86Q142 66 160 54M166 86Q172 70 186 60M264 86Q258 66 240 54M234 86Q228 70 214 60',
  shock: 'M154 78L148 60M175 66L170 36M200 58V20M225 66L230 36'
}

/** Kąt lewego ucha, prawe robi to samo w lustrze */
const EAR_TILT: Record<Face, number> = {idle: 0, happy: -14, sad: -50, shock: -6}

const EYES: Record<Face, string> = {
  idle: `<g fill="#FFF" stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M128 148Q152 142 173 152A23 25 0 1 1 128 148z"/><path d="M272 148Q248 142 227 152A23 25 0 1 0 272 148z"/></g>
<g fill="${INK}"><circle cx="154" cy="162" r="15"/><circle cx="246" cy="162" r="15"/></g>
<g fill="#FFF"><circle cx="149" cy="157" r="5.5"/><circle cx="241" cy="157" r="5.5"/><circle cx="160" cy="169" r="3"/><circle cx="252" cy="169" r="3"/></g>
<g fill="#F58FA8" opacity=".55"><ellipse cx="118" cy="190" rx="14" ry="9"/><ellipse cx="282" cy="190" rx="14" ry="9"/></g>`,
  happy: `<g fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"><path d="M128 164Q150 134 172 164"/><path d="M228 164Q250 134 272 164"/></g>
<g fill="#F58FA8" opacity=".8"><ellipse cx="120" cy="188" rx="17" ry="11"/><ellipse cx="280" cy="188" rx="17" ry="11"/></g>`,
  sad: `<g fill="#FFF" stroke="${INK}" stroke-width="5"><ellipse cx="150" cy="162" rx="25" ry="26"/><ellipse cx="250" cy="162" rx="25" ry="26"/></g>
<g fill="${INK}"><circle cx="152" cy="162" r="18"/><circle cx="248" cy="162" r="18"/></g>
<g fill="#FFF"><circle cx="146" cy="154" r="7"/><circle cx="242" cy="154" r="7"/><circle cx="160" cy="168" r="3.5"/><circle cx="256" cy="168" r="3.5"/></g>
<path d="M127 174q11 8 23 5t23-3q-6 12-23 12t-23-14zM273 174q-11 8-23 5t-23-3q6 12 23 12t23-14z" fill="#7CC6E8"/>
<path d="M118 188q-15 22 0 33q15-11 0-33z" fill="#7CC6E8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  shock: `<g fill="#FFF" stroke="${INK}" stroke-width="5"><circle cx="150" cy="156" r="28"/><circle cx="250" cy="156" r="28"/></g>
<g fill="${INK}"><circle cx="152" cy="156" r="7"/><circle cx="248" cy="156" r="7"/></g>`
}

/** Zwykła mina: groźne brwi nad bardzo łagodnymi oczami */
const BROWS: Record<Face, string> = {
  idle: 'M116 134Q144 122 174 139M284 134Q256 122 226 139',
  happy: 'M120 124Q144 104 172 118M280 124Q256 104 228 118',
  sad: 'M116 144Q146 138 168 116M284 144Q254 138 232 116',
  shock: 'M116 124Q136 98 166 110M284 124Q264 98 234 110'
}

const MOUTH: Record<Face, string> = {
  idle: `<path d="M164 250Q182 264 200 254Q220 266 242 246" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  happy: `<path d="M158 238Q200 250 242 238Q240 276 200 276T158 238z" fill="#8E2A3E" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M177 267Q200 248 223 267Q214 273 200 273T177 267z" fill="#F58FA8"/>`,
  sad: `<path d="M166 260q8-13 17-7t17 0t17 0t17 7" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  shock: `<path d="M180 256Q180 240 200 240T220 256Q220 275 200 275T180 256z" fill="#8E2A3E" stroke="${INK}" stroke-width="6"/>`
}

const NOSTRILS: Record<Face, [number, number]> = {idle: [6, 10], happy: [7, 8], sad: [5, 9], shock: [9, 13]}

/** Lewe ucho jest całe, prawe ma wyszczerbiony brzeg */
const ear = (
  fur: Fur,
  torn: boolean
): string => `<path d="M104 134${torn ? 'C94 126 86 116 80 104L98 94L70 80C66 64 66 48 70 32' : 'C74 108 62 70 70 32'}C108 36 142 58 156 96z" fill="${fur.main}"/>
<path d="M${torn ? '114 114C110 108 108 102 108 96L104 84L88 74C86 68 85 64 85 58' : '108 114C94 98 85 80 85 58'}C104 62 122 76 132 95z" fill="${fur.dark}" stroke-width="4"/>
<path d="M68 58Q58 44 58 30Q64 32 68 36Q66 20 74 6Q84 18 86 32Q92 28 100 30Q98 42 90 50Q78 50 68 58z" fill="${fur.dark}"/>`

const TAIL = 'M270 428C330 442 367 414 357 350'

export const dzik: AnimalArt = {
  furs: [
    {main: '#9C6E4D', dark: '#4B3029', light: '#EFD5AC'},
    {main: '#7F8B9E', dark: '#363B55', light: '#E6EAEE'},
    {main: '#DB8550', dark: '#79342A', light: '#FFE4BE'},
    {main: '#F0A9B4', dark: '#99405F', light: '#FFECE4'},
    {main: '#9A78BC', dark: '#46306B', light: '#F0E1F6'},
    {main: '#52A0A6', dark: '#1F4860', light: '#DAF2E7'}
  ],
  anchors: {
    hat: {x: 200, y: 98, scale: 1.02},
    glasses: {x: 200, y: 160, scale: 0.94},
    outfit: {x: 200, y: 270, scale: 1.08}
  },
  tail: (
    fur: Fur
  ) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${TAIL}" stroke="${INK}" stroke-width="26"/><path d="${TAIL}" stroke="${fur.main}" stroke-width="13"/>
<path d="M345 360Q327 336 333 306Q345 310 351 320Q353 296 369 280Q379 296 377 314Q383 310 390 312Q391 344 369 362Q357 368 345 360z" fill="${fur.dark}" stroke="${INK}" stroke-width="7"/>
<path d="M357 348Q351 334 355 324M369 344Q371 326 370 308" stroke="${fur.main}" stroke-width="4" opacity=".7"/></g>`,
  body: (fur: Fur) => `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round">
<path d="M124 420h60l8 34q1 11-10 11h-16l-10-18l-10 18h-20q-12 0-11-11z" fill="${HOOF}"/><path d="M276 420h-60l-8 34q-1 11 10 11h16l10-18l10 18h20q12 0 11-11z" fill="${HOOF}"/>
<path d="M200 248c68 0 104 46 104 110s-36 88-104 88s-104-24-104-88s36-110 104-110z" fill="${fur.main}"/></g>
<path d="M276 306c18 24 22 52 14 80c-8 32-36 50-74 54c48-26 68-74 60-134z" fill="${fur.dark}" opacity=".35"/>
<path d="M200 433C154 406 136 376 141 346C146 312 184 306 200 332C216 306 254 312 259 346C264 376 246 406 200 433z" fill="${fur.light}"/>
<path d="M126 455l1-5M218 455l-1-5" stroke="#8C8798" stroke-width="5" stroke-linecap="round"/>`,
  arms: (fur: Fur, sleeve: string | null) => `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
<path d="M66 378c-7 14-6 30 0 40q12 7 21 1l6-16l6 16q12 4 20-4c4-13 3-26-3-37z" fill="${HOOF}"/><path d="M334 378c7 14 6 30 0 40q-12 7-21 1l-6-16l-6 16q-12 4-20-4c-4-13-3-26 3-37z" fill="${HOOF}"/>
<path d="M122 286c-42 12-66 54-58 94c8 14 44 14 54 0c-2-24 8-42 28-58z" fill="${sleeve ?? fur.main}"/><path d="M278 286c42 12 66 54 58 94c-8 14-44 14-54 0c2-24-8-42-28-58z" fill="${sleeve ?? fur.main}"/></g>
${sleeve ? '' : `<path d="M66 358l10 12l9-14l9 15l10-14l12 8l1 14c-10 11-40 11-50 0z" fill="${fur.dark}"/><path d="M334 358l-10 12l-9-14l-9 15l-10-14l-12 8l-1 14c10 11 40 11 50 0z" fill="${fur.dark}"/>`}
<path d="M72 408q-4-7-3-14M288 408q-4-7-3-14" fill="none" stroke="#8C8798" stroke-width="4" stroke-linecap="round"/>`,
  head: (fur: Fur, face: Face) => `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round">
<g transform="rotate(${EAR_TILT[face]} 130 112)">${ear(fur, false)}</g><g transform="translate(400 0) scale(-1 1) rotate(${EAR_TILT[face]} 130 112)">${ear(fur, true)}</g>
<path d="M200 66C250 66 286 92 296 134Q302 154 304 172Q314 186 332 194Q320 204 306 204Q312 220 326 230Q310 238 294 232Q294 246 302 258Q284 260 268 252C250 272 228 280 200 280S150 272 132 252Q116 260 98 258Q106 246 106 232Q90 238 74 230Q88 220 94 204Q80 204 68 194Q86 186 96 172Q98 154 104 134C114 92 150 66 200 66z" fill="${fur.main}"/></g>
<path d="M258 80Q292 104 297 174q9 14 20 20q-10 6-20 4q6 18 13 29q-12 4-24-1q2 14 5 26q-12 0-24-8C290 200 288 130 258 80z" fill="${fur.dark}" opacity=".32"/>
<path d="M200 184C246 184 276 198 290 222Q274 226 270 240C256 264 232 272 200 272S144 264 130 240Q126 226 110 222C124 198 154 184 200 184z" fill="${fur.light}"/>
${EYES[face]}
<path d="${BROWS[face]}" fill="none" stroke="${fur.dark}" stroke-width="15" stroke-linecap="round"/>
<path d="${MANE[face]}" fill="${fur.dark}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
<path d="${MANE_GLINT[face]}" fill="none" stroke="${fur.main}" stroke-width="5" stroke-linecap="round" opacity=".7"/>
${MOUTH[face]}
<g fill="${IVORY}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M164 250C147 250 136 236 140 206C147 220 154 226 166 230z"/><path d="M236 250C250 250 260 240 262 224L255 227L251 218C246 225 242 228 234 230z"/></g>
<ellipse cx="200" cy="207" rx="45" ry="30" fill="${SNOUT}" stroke="${INK}" stroke-width="7"/>
<path d="M241 205c2 18-17 29-41 29c-16 0-30-5-37-12c30 8 66 4 78-17z" fill="${SNOUT_SHADE}"/>
<path d="M170 193q10-8 24-9" fill="none" stroke="#FFD9CC" stroke-width="5" stroke-linecap="round"/>
<g fill="${INK}"><ellipse cx="183" cy="207" rx="${NOSTRILS[face][0]}" ry="${NOSTRILS[face][1]}" transform="rotate(12 183 207)"/><ellipse cx="217" cy="207" rx="${NOSTRILS[face][0]}" ry="${NOSTRILS[face][1]}" transform="rotate(-12 217 207)"/></g>`
}
