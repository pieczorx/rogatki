import type {AnimalArt, Face, Fur} from '../types.ts'

const INK = '#211B2E'
const PINK = '#F7A9AE'
const PINK_DARK = '#DC7286'

/** Rysuje lewą połowę i jej lustrzane odbicie */
const both = (svg: string): string => `${svg}<g transform="matrix(-1 0 0 1 400 0)">${svg}</g>`

/** Pestka słonecznika z zapasów */
const seed = (x: number, y: number, turn: number, size: number): string =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})"><path d="M0-17C11-8 13 8 0 15C-13 8-11-8 0-17z" fill="#4A4658" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M-4-4q-2 7 1 13M4-4q2 7-1 13" fill="none" stroke="#FFF3D6" stroke-width="3" stroke-linecap="round"/></g>`

/** Zarys głowy: policzki pełne, uniesione uśmiechem, obwisłe albo właśnie opróżnione */
const HEAD: Record<Face, string> = {
  idle: 'M200 64C258 64 290 98 295 140C330 146 350 178 342 214C334 250 298 270 258 262C240 270 220 272 200 272C180 272 160 270 142 262C102 270 66 250 58 214C50 178 70 146 105 140C110 98 142 64 200 64z',
  happy:
    'M200 64C258 64 290 94 296 130C334 130 356 164 346 200C336 238 298 258 262 254C244 270 222 274 200 274C178 274 156 270 138 254C102 258 64 238 54 200C44 164 66 130 104 130C110 94 142 64 200 64z',
  sad: 'M200 64C258 64 288 98 294 148C318 168 336 206 330 238C322 268 286 278 258 264C240 270 220 272 200 272C180 272 160 270 142 264C114 278 78 268 70 238C64 206 82 168 106 148C112 98 142 64 200 64z',
  shock:
    'M200 60C258 60 290 94 295 140C318 152 330 182 324 210C318 238 290 254 264 254C248 272 224 280 200 280C176 280 152 272 136 254C110 254 82 238 76 210C70 182 82 152 105 140C110 94 142 60 200 60z'
}

/** Biały policzek od lewej strony, aż po środek pyszczka */
const CHEEK: Record<Face, string> = {
  idle: 'M65.5 166C57 179 54 196 58 214C66 250 102 270 142 262C160 270 180 272 201 272V178C184 178 172 188 162 200C144 204 130 180 106 172C92 167 78 165 65.5 166z',
  happy:
    'M61 151.5C52 164.5 49 182 54 200C64 238 102 258 138 254C156 270 178 274 201 274V178C184 178 172 188 162 196C142 198 130 170 106 160C90 154 74 151 61 151.5z',
  sad: 'M77 188.5C70 204.5 67 222 70 238C78 268 114 278 142 264C160 270 180 272 201 272V178C184 178 172 188 162 202C146 210 130 192 112 187C100 184 88 185 77 188.5z',
  shock:
    'M79.5 169C74.5 181.5 73 196 76 210C82 238 110 254 136 254C152 272 176 280 201 280V178C184 178 172 188 162 200C144 204 128 180 108 172C98 168 88 167 79.5 169z'
}

/** Cień pod prawym policzkiem, dzięki niemu widać, że jest wypchany */
const SHADE: Record<Face, string> = {
  idle: 'M334.5 166C343 179 346 196 342 214C334 250 298 270 258 262C300 254 330 222 334.5 166z',
  happy: 'M339 151.5C348 164.5 351 182 346 200C336 238 298 258 262 254C304 244 336 212 339 151.5z',
  sad: 'M323 188.5C330 204.5 333 222 330 238C322 268 286 278 258 264C294 262 320 236 323 188.5z',
  shock: 'M320.5 169C325.5 181.5 327 196 324 210C318 238 290 254 264 254C296 246 318 216 320.5 169z'
}

/** Fałda, która oddziela wypchany policzek od pyszczka */
const FOLD: Record<Face, string> = {
  idle: 'M142 262C154 252 158 238 152 224',
  happy: 'M138 254C150 246 156 232 150 216',
  sad: 'M142 264C152 256 154 246 150 236',
  shock: 'M136 254C144 250 148 242 147 234'
}

const EYES: Record<Face, string> = {
  idle:
    both(`<ellipse cx="154" cy="158" rx="19" ry="23" fill="${INK}"/>`) +
    '<g fill="#FFF"><circle cx="148" cy="149" r="7.5"/><circle cx="240" cy="149" r="7.5"/><circle cx="161" cy="168" r="3.5"/><circle cx="253" cy="168" r="3.5"/></g>',
  happy: both(`<path d="M133 162Q154 132 175 162" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`),
  sad:
    both(`<ellipse cx="154" cy="164" rx="21" ry="23" fill="${INK}"/><path d="M139 175q15 14 30 0q-5 10-15 10t-15-10z" fill="#7CC6E8"/>`) +
    `<g fill="#FFF"><circle cx="147" cy="155" r="9"/><circle cx="239" cy="155" r="9"/><circle cx="163" cy="167" r="4.5"/><circle cx="255" cy="167" r="4.5"/></g>
<path d="M268 188q-12 20 0 28q12-8 0-28z" fill="#7CC6E8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  shock: both(
    `<circle cx="154" cy="154" r="28" fill="#FFF" stroke="${INK}" stroke-width="6"/><circle cx="156" cy="155" r="7" fill="${INK}"/>`
  )
}

const TEETH = `<path d="M188 222h24v16q-1 5-6 5t-6-5q-1 5-6 5t-6-5z" fill="#FFF" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M200 224v14" stroke="${INK}" stroke-width="3.5"/>`

const MOUTH: Record<Face, string> = {
  idle: `${TEETH}<path d="M200 208v7q-9 13-24 6M200 215q9 13 24 6" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  happy: `<path d="M166 216q34 12 68 0q0 44-34 44t-34-44z" fill="#8E2A3E" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M182 248q18-14 36 0q-7 9-18 9t-18-9z" fill="#F58FA8"/>
<path d="M188 222q12 2 24 0v13q-1 4-6 4t-6-4q-1 4-6 4t-6-4z" fill="#FFF" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M200 223v12" stroke="${INK}" stroke-width="3"/>`,
  sad: `<path d="M200 208v10" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M174 242q6-14 13-9t13-5t13 5t13 9" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  shock: `<path d="M200 212c20 0 30 14 30 30s-12 28-30 28s-30-12-30-28s10-30 30-30z" fill="#8E2A3E" stroke="${INK}" stroke-width="6"/><path d="M189 215h22v11q-1 4-5.5 4t-5.5-4q-1 4-5.5 4t-5.5-4z" fill="#FFF" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
${seed(198, 256, 12, 0.9)}${seed(150, 294, 62, 1.25)}${seed(206, 312, -14, 1.25)}${seed(256, 290, -58, 1.25)}`
}

const BROWS: Record<Face, string> = {
  idle: 'M138 122q14-10 28-5',
  happy: 'M134 116q16-14 34-5',
  sad: 'M130 132q24-3 38-20',
  shock: 'M134 108q16-16 36-9'
}

export const chomik: AnimalArt = {
  furs: [
    {main: '#F2A855', dark: '#A9602B', light: '#FFF6E4'},
    {main: '#A5A3AF', dark: '#5A566A', light: '#FBF7F0'},
    {main: '#A36C48', dark: '#56311F', light: '#FBE8CF'},
    {main: '#6FC3A4', dark: '#2B7562', light: '#F1FBE9'},
    {main: '#9A8BD8', dark: '#4F3D8C', light: '#F4EEFF'},
    {main: '#EC7F9A', dark: '#A33E62', light: '#FFF1EC'}
  ],
  anchors: {
    hat: {x: 200, y: 88, scale: 0.94},
    glasses: {x: 200, y: 158, scale: 0.92},
    outfit: {x: 200, y: 261, scale: 1.08}
  },
  tail: (
    fur: Fur
  ) => `<path d="M284 402c14-14 38-12 44 6c5 17-10 30-26 28c-12-2-24-12-18-34z" fill="${fur.light}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
<path d="M312 408q8 6 4 16" fill="none" stroke="${fur.dark}" stroke-width="5" stroke-linecap="round" opacity=".5"/>`,
  body: (
    fur: Fur
  ) => `${both(`<path d="M106 453q-2-26 36-26t40 26q0 12-38 12t-38-12z" fill="${PINK}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`)}
<path d="M200 241c70 0 108 52 108 117s-38 96-108 96s-108-31-108-96s38-117 108-117z" fill="${fur.main}" stroke="${INK}" stroke-width="7"/>
<path d="M286 306c20 26 26 52 15 84c-11 36-42 58-87 64c56-28 78-86 72-148z" fill="${fur.dark}" opacity=".35"/>
<path d="M200 282c46 0 70 36 70 78s-28 76-70 76s-70-34-70-76s24-78 70-78z" fill="${fur.light}"/>
<path d="M194 400q6 7 12 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
${both(`<path d="M126 456v7M142 457v7" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`)}`,
  arms: (fur: Fur, sleeve: string | null) => {
    const upper = sleeve ?? fur.main
    // W jednej łapce zawsze trzyma pestkę na czarną godzinę
    return `${seed(74, 400, 8, 1.6)}${both(`<g stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
<path d="M66 350c-12 14-8 34 8 37c18 3 32-10 32-27z" fill="${PINK}"/>
<path d="M122 290c-32 6-56 32-60 60c4 16 36 22 46 10c3-14 10-24 24-32z" fill="${upper}"/></g>
<path d="M74 374l-3 9M87 376v10" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`)}`
  },
  head: (
    fur: Fur,
    face: Face
  ) => `${both(`<circle cx="112" cy="88" r="33" fill="${fur.dark}" stroke="${INK}" stroke-width="7"/><circle cx="114" cy="91" r="18" fill="${PINK}"/>`)}
<path d="${HEAD[face]}" fill="${fur.main}"/>
<path d="M174 65q26-3 52 0q-4 36-26 60q-22-24-26-60z" fill="${fur.dark}" opacity=".7"/>
${both(`<path d="${CHEEK[face]}" fill="${fur.light}"/>`)}
<path d="${SHADE[face]}" fill="${fur.dark}" opacity=".25"/>
<path d="${HEAD[face]}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
${both(`<path d="${FOLD[face]}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="${BROWS[face]}" fill="none" stroke="${fur.dark}" stroke-width="9" stroke-linecap="round"/>`)}
${both(`<ellipse cx="104" cy="${face === 'happy' ? 196 : face === 'sad' ? 224 : 206}" rx="19" ry="13" fill="${PINK}" opacity=".8"/>`)}
${EYES[face]}
${MOUTH[face]}
<path d="M184 194q16-9 32 0q0 14-16 18q-16-4-16-18z" fill="${PINK_DARK}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M192 196q5-2 9-1" stroke="#FFF" stroke-width="4" stroke-linecap="round" fill="none"/>`
}
