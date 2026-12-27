import type {AnimalArt, Face, Fur} from '../types.ts'

const INK = '#211B2E'
const PINK = '#F58FA8'
const PINK_DARK = '#CF5F7F'
const PINK_LIGHT = '#FFC9D3'

const half = (n: number): number => Math.round(n * 2) / 2

/** Promienie nosa gwiaździstego. Kret prawie nie widzi, więc pół mimiki robi nosem. */
function rays(length: number, droop: number): string {
  let path = ''
  for (const angle of [-72, -36, 0, 36, 72, 108, 144, 180, 216, 252]) {
    const x = Math.cos((angle * Math.PI) / 180) * length
    const y = Math.sin((angle * Math.PI) / 180) * length
    path += `M200 197Q${half(200 + x * 0.7)} ${half(197 + y * 0.7)} ${half(200 + x)} ${half(197 + y + droop)}`
  }
  return path
}

const NOSE: Record<Face, string> = {idle: rays(31, 0), happy: rays(33, -5), sad: rays(29, 11), shock: rays(38, 0)}

const EYES: Record<Face, (fur: Fur) => string> = {
  idle: fur => `<g fill="#FFF" stroke="${INK}" stroke-width="5"><circle cx="155" cy="150" r="16"/><circle cx="245" cy="150" r="16"/></g>
<g fill="${INK}"><circle cx="158" cy="153" r="9"/><circle cx="242" cy="153" r="9"/></g>
<g fill="#FFF"><circle cx="155" cy="151" r="3.5"/><circle cx="239" cy="151" r="3.5"/></g>
<path d="M137 145a18 18 0 0 1 36 0zM227 145a18 18 0 0 1 36 0z" fill="${fur.main}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`,
  happy: () =>
    `<path d="M138 158Q155 132 172 158M228 158Q245 132 262 158" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M138 158Q155 132 172 158M228 158Q245 132 262 158" fill="none" stroke="#FFF" stroke-width="8" stroke-linecap="round"/>`,
  sad: () => `<g fill="#FFF" stroke="${INK}" stroke-width="5"><circle cx="155" cy="153" r="17"/><circle cx="245" cy="153" r="17"/></g>
<g fill="${INK}"><circle cx="156" cy="158" r="10.5"/><circle cx="244" cy="158" r="10.5"/></g>
<g fill="#FFF"><circle cx="152" cy="154" r="4"/><circle cx="240" cy="154" r="4"/><circle cx="160" cy="162" r="2"/><circle cx="248" cy="162" r="2"/></g>
<path d="M268 170q-13 20 0 30q13-10 0-30z" fill="#7CC6E8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  shock: () => `<g fill="#FFF" stroke="${INK}" stroke-width="5"><circle cx="152" cy="148" r="23"/><circle cx="248" cy="148" r="23"/></g>
<g fill="${INK}"><circle cx="152" cy="148" r="5"/><circle cx="248" cy="148" r="5"/></g>`
}

const BROWS: Record<Face, string> = {
  idle: 'M134 119q18-10 37 0M266 119q-18-10-37 0',
  happy: 'M131 126q20-20 41-8M269 126q-20-20-41-8',
  sad: 'M132 129q22-4 39-20M268 129q-22-4-39-20',
  shock: 'M134 115q15-13 33-7M266 115q-15-13-33-7'
}

const MOUTH: Record<Face, string> = {
  idle: `<path d="M172 243q28 18 54-3" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`,
  happy: `<path d="M158 238q42 14 84 0q-3 40-42 40t-42-40z" fill="#8E2A3E" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M178 268q22-15 44 0q-9 7-22 7t-22-7z" fill="${PINK}"/><path d="M188 247h24v9q-12 4-24 0z" fill="#FFF"/>`,
  sad: `<path d="M172 256q8-11 15-4t13 0t13 0t15 4" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  shock: `<ellipse cx="200" cy="261" rx="17" ry="15" fill="#8E2A3E" stroke="${INK}" stroke-width="6"/>`
}

/** Lewa łapa-łopata: szeroka dłoń i cztery pazury na końcach palców. Prawa powstaje przez odbicie. */
const PAW = `<g transform="translate(78 330) rotate(-56) scale(1.1)" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round"><path d="M-13 34C-30 30-37 14-35.5-.5A13 13 0 0 1-23-21.5A13 13 0 0 1 0-30A13 13 0 0 1 23-21.5A13 13 0 0 1 35.5-.5C37 14 30 30 13 34z" fill="${PINK}" stroke-width="6.5"/>
<path d="M35.5 0C36 14 30 30 13 34L-6 33C12 28 26 16 25-6z" fill="${PINK_DARK}" stroke="none"/><ellipse cx="-3" cy="10" rx="17" ry="13" fill="${PINK_LIGHT}" stroke="none"/><path d="M-23-21L-18-12M0-29V-18M23-21L18-12" fill="none" stroke-width="4"/>
${[-60, -20, 20, 60].map(a => `<path d="M-8-32C-9-45-5-53 0-59C5-53 9-45 8-32Q0-25-8-32z" transform="translate(0 4) rotate(${a})" fill="#FFF3D6" stroke-width="5"/>`).join('')}</g>`

const FOOT = `<path d="M112 448q-2-28 42-28t40 28q0 13-39 13t-43-13z" fill="${PINK}"/><path d="M121 453q6-5 12 1q0 9-6 13q-7-5-6-14zM143 456q6-4 12 0q0 8-6 12q-6-4-6-12zM166 455q6-5 12-1q1 9-6 13q-6-4-6-12z" fill="#FFF3D6" stroke-width="5"/>`

export const kret: AnimalArt = {
  furs: [
    {main: '#615A78', dark: '#3A344D', light: '#D3C6D2'},
    {main: '#745A4D', dark: '#44322C', light: '#E8D3B9'},
    {main: '#E6D8BE', dark: '#A58871', light: '#FFF9EC'},
    {main: '#44659F', dark: '#253A66', light: '#D2E3F6'},
    {main: '#8A5DB8', dark: '#4F317B', light: '#EBDCF7'},
    {main: '#33918C', dark: '#195450', light: '#D6F1E4'}
  ],
  anchors: {
    hat: {x: 200, y: 96, scale: 0.94},
    glasses: {x: 200, y: 150, scale: 0.86},
    outfit: {x: 200, y: 268, scale: 1.03}
  },
  tail: () => `<path d="M270 424Q292 426 304 410" fill="none" stroke="${INK}" stroke-width="34" stroke-linecap="round"/><path d="M270 424Q292 426 304 410" fill="none" stroke="${PINK}" stroke-width="20" stroke-linecap="round"/>
<path d="M312 396l7-13M319 403l13-7" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  body: (fur: Fur) => `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round">${FOOT}<g transform="matrix(-1 0 0 1 400 0)">${FOOT}</g>
<path d="M200 246c66 0 100 48 100 112s-36 90-100 90s-100-26-100-90s34-112 100-112z" fill="${fur.main}"/></g>
<path d="M262 284c24 24 34 62 26 98c-8 34-36 56-74 60c52-28 70-86 48-158z" fill="${fur.dark}" opacity=".45"/>
<path d="M200 304c34 0 52 28 52 64s-22 62-52 62s-52-26-52-62s18-64 52-64z" fill="${fur.light}"/>`,
  arms: (
    fur: Fur,
    sleeve: string | null
  ) => `<path d="M132 286c-28 4-50 18-56 38c2 20 14 36 32 40c20-8 34-28 38-50zM268 286c28 4 50 18 56 38c-2 20-14 36-32 40c-20-8-34-28-38-50z" fill="${sleeve ?? fur.main}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
${PAW}<g transform="matrix(-1 0 0 1 400 0)">${PAW}</g>`,
  head: (
    fur: Fur,
    face: Face
  ) => `<path d="M200 70c40 0 70 26 84 66c10 28 26 46 26 76c0 38-50 56-110 56s-110-18-110-56c0-30 16-48 26-76c14-40 44-66 84-66z" fill="${fur.main}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
<path d="M288 158c8 20 18 36 18 54c0 34-46 52-98 52c54-14 88-46 80-106z" fill="${fur.dark}" opacity=".45"/>
<path d="M142 92C154 74 176 64 200 64s46 10 58 28l-12 8l-12-8l-14 10l-15-10l-14 8l-13-9l-14 10l-9-11z" fill="#8F5A2C" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
<path d="M142 92C138 82 132 76 124 72C136 68 146 70 153 74C151 62 146 54 140 48C154 48 166 54 173 62C173 48 178 38 187 30C194 38 198 46 199 56C205 46 212 40 224 36C221 46 221 54 224 62C232 54 243 50 256 52C250 60 248 67 249 75C257 71 266 70 276 73C268 78 262 84 258 92Q200 66 142 92z" fill="#8CBF5A" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
<path d="M219 41C217 50 218 60 221 69C231 60 239 56 249 56C245 64 244 72 246 81C253 77 260 75 267 75C262 79 259 83 256 87Q236 78 214 75C211 64 212 52 219 41z" fill="#5E9440"/>
<path d="M112 196C116 172 128 158 134 140" fill="none" stroke="${fur.light}" stroke-width="9" stroke-linecap="round" opacity=".4"/>
<path d="M200 162c38 0 66 32 66 62c0 26-28 38-66 38s-66-12-66-38c0-30 28-62 66-62z" fill="${fur.light}"/>
<path d="${BROWS[face]}" fill="none" stroke="${fur.dark}" stroke-width="10" stroke-linecap="round"/>
${EYES[face](fur)}
${MOUTH[face]}
<path d="${NOSE[face]}" fill="none" stroke="${INK}" stroke-width="21" stroke-linecap="round"/><path d="${NOSE[face]}" fill="none" stroke="${PINK}" stroke-width="11" stroke-linecap="round"/>
<circle cx="200" cy="197" r="22" fill="${PINK}"/><path d="M220 189a22 22 0 0 1-34 25q25 0 34-25z" fill="${PINK_DARK}"/>
<g fill="${INK}"><ellipse cx="191" cy="200" rx="5" ry="6.5"/><ellipse cx="209" cy="200" rx="5" ry="6.5"/></g><path d="M186 187q6-6 14-5" fill="none" stroke="${PINK_LIGHT}" stroke-width="5" stroke-linecap="round"/>`
}
