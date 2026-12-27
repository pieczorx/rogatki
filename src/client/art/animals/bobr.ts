import type {AnimalArt, Face, Fur} from '../types.ts'

const INK = '#211B2E'
const WHITE_EYES = `<g fill="#FFF" stroke="${INK}" stroke-width="5"><ellipse cx="156" cy="150" rx="19" ry="22"/><ellipse cx="244" cy="150" rx="19" ry="22"/></g>`

const EYES: Record<Face, string> = {
  idle: `${WHITE_EYES}<g fill="${INK}"><circle cx="161" cy="153" r="12.5"/><circle cx="239" cy="153" r="12.5"/></g>
<g fill="#FFF"><circle cx="156" cy="147" r="5"/><circle cx="234" cy="147" r="5"/></g>`,
  happy: `<path d="M134 158Q156 124 178 158M222 158Q244 124 266 158" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`,
  sad: `${WHITE_EYES}<g fill="${INK}"><circle cx="158" cy="158" r="12.5"/><circle cx="242" cy="158" r="12.5"/></g>
<g fill="#FFF"><circle cx="153" cy="153" r="5"/><circle cx="237" cy="153" r="5"/><circle cx="163" cy="164" r="2.5"/><circle cx="247" cy="164" r="2.5"/></g>
<path d="M128 170q-13 20 0 30q13-10 0-30z" fill="#7CC6E8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  shock: `<g fill="#FFF" stroke="${INK}" stroke-width="5"><circle cx="154" cy="144" r="27"/><circle cx="246" cy="144" r="27"/></g>
<g fill="${INK}"><circle cx="154" cy="144" r="7"/><circle cx="246" cy="144" r="7"/></g>`
}

const BROWS: Record<Face, string> = {
  idle: 'M134 118q18-14 40-4M266 118q-18-14-40-4',
  happy: 'M132 114q22-20 44-6M268 114q-22-20-44-6',
  sad: 'M130 126q26-4 44-22M270 126q-26-4-44-22',
  shock: 'M132 104q18-16 38-8M268 104q-18-16-38-8'
}

/** Dwa wielkie siekacze: górna krawędź przy wardze (z boku i pośrodku) i dolna krawędź */
const teeth = (
  side: number,
  middle: number,
  bottom: number
): string => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round" fill="#FFE9C2"><path d="M175 ${side}L200 ${middle}V${bottom - 2}q-1 5-7 5h-9q-6 0-6-6z"/><path d="M225 ${side}L200 ${middle}V${bottom - 2}q1 5 7 5h9q6 0 6-6z"/></g>
<path d="M190 ${side + 1}L197.5 ${side - 1}V${bottom - 1}H191zM214 ${side + 1}h8L219.5 ${bottom - 1}H214z" fill="#F6A94A"/>`

const MOUTH: Record<Face, string> = {
  idle: `${teeth(236, 227, 265)}<path d="M200 214v12q-12 17-40 7M200 226q12 17 40 7" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  happy: `<path d="M148 226q52 16 104 0q-2 51-52 51t-52-51z" fill="#8E2A3E" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M172 267q28-14 56 0q-10 8-28 8t-28-8z" fill="#F58FA8"/>${teeth(232, 234, 257)}<path d="M148 226q52 16 104 0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`,
  sad: `${teeth(242, 236, 263)}<path d="M158 252q12-18 42-16q30-2 42 16" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  shock: `<ellipse cx="200" cy="254" rx="35" ry="26" fill="#8E2A3E" stroke="${INK}" stroke-width="6"/>${teeth(236, 229, 260)}<path d="M170 241q12-13 30-13t30 13" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`
}

const LEFT_ARM = 'M122 290c-34 14-56 50-46 82c8 20 30 26 52 13l3-25c-10 1-15-5-12-17c3-10 13-20 27-29z'
const RIGHT_ARM = 'M278 290c34 14 56 50 46 82c-8 20-30 26-52 13l-3-25c10 1 15-5 12-17c-3-10-13-20-27-29z'

export const bobr: AnimalArt = {
  furs: [
    {main: '#A66E42', dark: '#5E3A25', light: '#F2D3A4'},
    {main: '#75513F', dark: '#412A22', light: '#DDBB98'},
    {main: '#DE9A50', dark: '#8A4F22', light: '#FFE9C2'},
    {main: '#5E8FBF', dark: '#2C4F7C', light: '#E2F0FA'},
    {main: '#C9566E', dark: '#742840', light: '#FFDDE0'},
    {main: '#93B84E', dark: '#4D6B26', light: '#F1F6CF'}
  ],
  anchors: {
    hat: {x: 200, y: 96, scale: 1},
    glasses: {x: 200, y: 150, scale: 0.88},
    outfit: {x: 200, y: 266, scale: 1.06}
  },
  tail: (
    fur: Fur
  ) => `<g transform="translate(338 328) rotate(16)"><path d="M-24 60C-60 30-52-84 0-84C52-84 60 30 24 60L10 110H-14z" fill="${fur.dark}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
<path d="M-38-30L-14-66M-41 4L16-72M-36 34L36-54M-20 50L42-24M4 54L40 12M38-30L14-66M41 4L-16-72M36 34L-36-54M20 50L-42-24M-4 54L-40 12" stroke="${fur.main}" stroke-width="4" stroke-linecap="round"/></g>`,
  body: (fur: Fur) => `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round">
<path d="M104 454q-4-32 44-32t48 32q-4 12-16 6q-8 9-18 2q-12 9-22 1q-12 6-19-2q-13 5-17-7z" fill="${fur.dark}"/><path d="M296 454q4-32-44-32t-48 32q4 12 16 6q8 9 18 2q12 9 22 1q12 6 19-2q13 5 17-7z" fill="${fur.dark}"/>
<path d="M200 246c70 0 110 48 110 112s-40 92-110 92s-110-28-110-92s40-112 110-112z" fill="${fur.main}"/></g>
<path d="M272 288c26 24 34 62 24 98c-10 32-40 54-80 58c56-28 76-86 56-156z" fill="${fur.dark}" opacity=".35"/>
<path d="M200 296c42 0 64 32 64 70s-26 68-64 68s-64-30-64-68s22-70 64-70z" fill="${fur.light}"/>`,
  arms: (fur: Fur, sleeve: string | null) => `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
<path d="M122 354c14-6 30-4 38 4c8 2 8 10 2 12c4 4 2 11-5 11c1 5-5 9-11 7c-8 4-20 4-28-2z" fill="${fur.dark}"/><path d="M278 354c-14-6-30-4-38 4c-8 2-8 10-2 12c-4 4-2 11 5 11c-1 5 5 9 11 7c8 4 20 4 28-2z" fill="${fur.dark}"/>
<path d="${LEFT_ARM}" fill="${sleeve ?? fur.main}"/><path d="${RIGHT_ARM}" fill="${sleeve ?? fur.main}"/></g>`,
  head: (fur: Fur, face: Face) => `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
<path d="M190 70l-4-20l16 11l14-16l2 24c48 6 78 38 80 82c0 10 2 14 8 20c10 10 14 22 12 36c-4 36-54 52-118 52s-114-16-118-52c-2-14 2-26 12-36c6-6 8-10 8-20c2-46 38-78 88-81z" fill="${fur.main}"/></g>
<path d="M300 172c12 10 16 22 14 34c-4 32-46 46-98 48c52-12 86-40 84-82z" fill="${fur.dark}" opacity=".35"/>
<path d="M200 186c20-14 52-10 64 10c12 24-6 46-34 46c-14 0-24-4-30-12c-6 8-16 12-30 12c-28 0-46-22-34-46c12-20 44-24 64-10z" fill="${fur.light}"/>
<path d="${BROWS[face]}" fill="none" stroke="${fur.dark}" stroke-width="14" stroke-linecap="round"/>
${EYES[face]}
${MOUTH[face]}
<path d="M170 190q0-18 30-18t30 18q-2 24-30 26q-28-2-30-26z" fill="${INK}"/><path d="M183 184q9-6 21-4" fill="none" stroke="#8C8798" stroke-width="5" stroke-linecap="round"/>
<g fill="${INK}"><circle cx="146" cy="212" r="3"/><circle cx="156" cy="222" r="3"/><circle cx="254" cy="212" r="3"/><circle cx="244" cy="222" r="3"/></g>
<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M296 109L354 52L365 64L307 121z" fill="#FFC72E"/><path d="M354 52L365 64L374 55Q373 43 362 44z" fill="#F58FA8"/><path d="M296 109L307 121L285 131z" fill="#FFF3D6"/></g>
<g stroke="${INK}" stroke-width="7"><circle cx="114" cy="88" r="25" fill="${fur.dark}"/><circle cx="286" cy="88" r="25" fill="${fur.dark}"/><circle cx="116" cy="91" r="11" fill="${fur.light}" stroke-width="4"/><circle cx="284" cy="91" r="11" fill="${fur.light}" stroke-width="4"/></g>`
}
