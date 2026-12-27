import type {AnimalArt, Face, Fur} from '../types.ts'

const INK = '#211B2E'

/** Rysuje lewą połowę i jej lustrzane odbicie */
const both = (svg: string): string => `${svg}<g transform="matrix(-1 0 0 1 400 0)">${svg}</g>`

const EYES: Record<Face, (fur: Fur) => string> = {
  // Półprzymknięte, zerka w bok
  idle: fur => `<g stroke="${INK}" stroke-width="5"><ellipse cx="154" cy="166" rx="23" ry="20" fill="#FFF"/><ellipse cx="246" cy="166" rx="23" ry="20" fill="#FFF"/></g>
<g fill="${INK}"><circle cx="164" cy="171" r="11"/><circle cx="256" cy="171" r="11"/></g><g fill="#FFF"><circle cx="160" cy="173" r="3.5"/><circle cx="252" cy="173" r="3.5"/></g>
<g fill="${fur.main}"><path d="M128 158C132 138 172 136 180 168z"/><path d="M272 158C268 138 228 136 220 168z"/></g>
<g fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round"><path d="M118 152L180 169M282 152L220 169" stroke-width="8"/><path d="M130 156C136 140 164 138 176 158M270 156C264 140 236 138 224 158" stroke-width="4"/></g>`,
  happy: () =>
    both(
      `<path d="M122 158Q152 138 178 172" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M124 158l-10-6M130 153l-7-10" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
    ),
  sad: () => `${both(`<ellipse cx="154" cy="168" rx="22" ry="24" fill="#FFF" stroke="${INK}" stroke-width="5"/>`)}
<g fill="${INK}"><circle cx="156" cy="173" r="16"/><circle cx="244" cy="173" r="16"/></g><g fill="#FFF"><circle cx="150" cy="166" r="6.5"/><circle cx="238" cy="166" r="6.5"/><circle cx="162" cy="180" r="3.5"/><circle cx="250" cy="180" r="3.5"/></g>
<path d="M140 197q-12 20 0 28q12-8 0-28z" fill="#7CC6E8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  shock: () =>
    both(
      `<ellipse cx="154" cy="160" rx="27" ry="31" fill="#FFF" stroke="${INK}" stroke-width="6"/><ellipse cx="157" cy="162" rx="5" ry="9" fill="${INK}"/>`
    )
}

const MOUTH: Record<Face, string> = {
  idle: `<path d="M215 254l5 15l9-18z" fill="#FFF" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M200 240v11q-12 9-26 2M200 251q26 12 42-14M235 232q8 0 11 7" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  happy: `<path d="M156 232q44 22 88 0q-5 46-44 46t-44-46z" fill="#8E2A3E" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M182 266q18-13 36 0q-7 8-18 8t-18-8z" fill="#F58FA8"/>
<path d="M162 236q38 15 76 0l-8 18l-8-10q-22 5-44 0l-8 10z" fill="#FFF" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`,
  sad: `<path d="M200 240v8" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M178 264q22-22 44 0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`,
  shock: `<path d="M200 244c12 0 18 10 18 20s-6 16-18 16s-18-6-18-16s6-20 18-20z" fill="#8E2A3E" stroke="${INK}" stroke-width="6"/>`
}

const BROWS: Record<Face, string> = {
  idle: 'M120 134q26-10 54 8M276 116q-24-18-48 6',
  happy: 'M126 122q22-18 46-3M274 122q-22-18-46-3',
  sad: 'M122 142q32-6 46-26M278 142q-32-6-46-26',
  shock: 'M132 106q20-20 42-8M268 106q-20-20-42-8'
}

/** Kładzie uszy po sobie, gdy smutno, i stawia na baczność, gdy strach */
const EAR_TURN: Record<Face, number> = {idle: 0, happy: -4, sad: -34, shock: 7}

const HEAD =
  'M200 68C252 68 286 92 296 134L324 178L304 182L316 214L286 214C270 230 250 242 240 262C231 280 216 288 200 288C184 288 169 280 160 262C150 242 130 230 114 214L84 214L96 182L76 178L104 134C114 92 148 68 200 68z'
const EAR = 'M98 134C80 90 74 40 84 6C120 18 158 52 176 86z'
const TAIL =
  'M232 438C290 468 366 456 387 398C392 380 392 364 387 348L396 344C391 328 390 314 393 298C400 248 388 192 352 154C350 194 314 214 302 260C298 278 298 292 300 306L290 308C300 334 306 350 292 368C278 386 256 390 240 386z'

export const lis: AnimalArt = {
  furs: [
    {main: '#EC7A34', dark: '#4A2A33', light: '#FFF5E6'},
    {main: '#737B90', dark: '#2D2B3E', light: '#EEF1F6'},
    {main: '#DDAF6C', dark: '#74472F', light: '#FFF7E3'},
    {main: '#A9C4DE', dark: '#43597F', light: '#FFFFFF'},
    {main: '#8D63C8', dark: '#37235F', light: '#F6E9FF'},
    {main: '#3DA596', dark: '#164456', light: '#E6FAEC'}
  ],
  anchors: {
    hat: {x: 200, y: 90, scale: 0.94},
    glasses: {x: 200, y: 164, scale: 0.92},
    outfit: {x: 200, y: 274, scale: 0.94}
  },
  tail: (fur: Fur) => `<g transform="translate(-7 0)"><path d="${TAIL}" fill="${fur.main}"/>
<path d="M387 398C392 380 392 364 387 348L396 344C391 328 390 314 393 298L374 290C368 330 382 352 362 390C342 426 290 438 236 424L232 438C290 468 366 456 387 398z" fill="${fur.dark}" opacity=".35"/>
<path d="M352 154C388 192 400 248 393 298L378 278L364 302L346 276L330 300L316 276L300 288C299 278 299 270 302 260C314 214 350 194 352 154z" fill="${fur.light}"/>
<path d="${TAIL}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/></g>`,
  body: (
    fur: Fur
  ) => `${both(`<path d="M138 404c-2 18-4 30-6 38c-12 4-14 23-2 23h50c8 0 10-34 8-61z" fill="${fur.dark}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`)}
<path d="M200 251c58 0 91 44 91 102s-32 85-91 85s-91-27-91-85s33-102 91-102z" fill="${fur.main}" stroke="${INK}" stroke-width="7"/>
<path d="M268 306c14 22 20 46 12 72c-8 30-32 51-66 55c44-24 62-74 54-127z" fill="${fur.dark}" opacity=".35"/>
${both(`<path d="M201 260C168 260 146 276 143 300C142 310 143 319 146 327Q152 322 156 315Q154 334 164 350Q173 344 177 336Q184 362 201 382z" fill="${fur.light}"/>`)}
${both(`<path d="M146 456v7M160 456v7" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`)}`,
  arms: (fur: Fur, sleeve: string | null) => {
    const upper = sleeve ?? fur.main
    return `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
<path d="M54 350C46 378 68 394 94 404C100 420 130 420 133 402C136 384 118 374 100 372L92 352z" fill="${fur.dark}"/><path d="M322 352c10 30 2 62-18 62s-26-18-20-60z" fill="${fur.dark}"/>
<path d="M126 288C94 296 62 324 54 350L68 356L72 368L84 358L96 362C100 346 112 336 130 330z" fill="${upper}"/>
<path d="M274 290c32 12 48 38 48 66l-11-4l-7 12l-8-11l-14 7c0-20-4-30-20-42z" fill="${upper}"/></g>
<path d="M118 392l12 3M114 403l12 5M298 402v10M310 401v9" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`
  },
  head: (fur: Fur, face: Face) => `${both(`<g transform="rotate(${EAR_TURN[face]} 136 116)"><path d="${EAR}" fill="${fur.main}"/>
<path d="M104 116C92 88 88 66 92 50C114 60 140 80 154 98z" fill="${fur.light}"/>
<path d="M78 56C77 38 79 20 84 6C108 14 134 34 152 54L134 52L124 68L110 54L96 70z" fill="${fur.dark}"/>
<path d="${EAR}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/></g>`)}
<path d="${HEAD}" fill="${fur.main}"/>
${both(`<path d="M76 178C120 168 158 188 172 214C179 227 190 232 201 232V288C184 288 169 280 160 262C150 242 130 230 114 214L84 214L96 182z" fill="${fur.light}"/>`)}
<path d="${HEAD}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
<path d="${BROWS[face]}" fill="none" stroke="${fur.dark}" stroke-width="11" stroke-linecap="round"/>
${EYES[face](fur)}
${MOUTH[face]}
<path d="M178 218q22-14 44 0q0 16-22 24q-22-8-22-24z" fill="${INK}"/><path d="M188 219q9-4 18-2" stroke="#8C8798" stroke-width="5" stroke-linecap="round" fill="none"/>`
}
