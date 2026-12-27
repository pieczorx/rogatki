import type {AnimalArt, Face, Fur} from '../types.ts'

const INK = '#211B2E'

const EYES: Record<Face, string> = {
  idle: `<g fill="#FFF" stroke="${INK}" stroke-width="5"><ellipse cx="156" cy="166" rx="21" ry="24"/><ellipse cx="244" cy="166" rx="21" ry="24"/></g>
<g fill="${INK}"><circle cx="160" cy="169" r="13"/><circle cx="240" cy="169" r="13"/></g>
<g fill="#FFF"><circle cx="155" cy="163" r="5"/><circle cx="235" cy="163" r="5"/></g>`,
  happy: `<g fill="none" stroke="#FFF" stroke-width="9" stroke-linecap="round"><path d="M136 172Q156 146 176 172"/><path d="M224 172Q244 146 264 172"/></g>`,
  sad: `<g fill="#FFF" stroke="${INK}" stroke-width="5"><ellipse cx="156" cy="170" rx="20" ry="22"/><ellipse cx="244" cy="170" rx="20" ry="22"/></g>
<g fill="${INK}"><circle cx="158" cy="178" r="12"/><circle cx="242" cy="178" r="12"/></g>
<path d="M130 188q-10 16 0 24q10-8 0-24z" fill="#7CC6E8" stroke="${INK}" stroke-width="3"/>`,
  shock: `<g fill="#FFF" stroke="${INK}" stroke-width="5"><circle cx="156" cy="164" r="27"/><circle cx="244" cy="164" r="27"/></g>
<g fill="${INK}"><circle cx="156" cy="164" r="7"/><circle cx="244" cy="164" r="7"/></g>`
}

const MOUTH: Record<Face, string> = {
  idle: `<path d="M200 226v9q-10 14-26 8M200 235q10 14 26 8" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`,
  happy: `<path d="M168 232q32 14 64 0q-4 34-32 34t-32-34z" fill="#8E2A3E" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M184 257q16-12 32 0q-7 9-16 9t-16-9z" fill="#F58FA8"/>`,
  sad: `<path d="M176 250q24-20 48 0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`,
  shock: `<ellipse cx="200" cy="249" rx="14" ry="17" fill="#8E2A3E" stroke="${INK}" stroke-width="6"/>`
}

const BROWS: Record<Face, string> = {
  idle: 'M128 122q22-20 48-6M272 122q-22-20-48-6',
  happy: 'M126 118q24-24 50-6M274 118q-24-24-50-6',
  sad: 'M128 132q26-4 46-22M272 132q-26-4-46-22',
  shock: 'M126 106q26-22 50-6M274 106q-26-22-50-6'
}

const TAIL = 'M262 424C352 440 384 356 340 292'

export const szop: AnimalArt = {
  furs: [
    {main: '#9AA0AE', dark: '#4A4658', light: '#F3EDE2'},
    {main: '#B98A5E', dark: '#5B3B2A', light: '#F8E6C8'},
    {main: '#6E7FA6', dark: '#2E3A5C', light: '#DFE8F5'},
    {main: '#D9C7B0', dark: '#7A5E4C', light: '#FFF8EA'},
    {main: '#C77A8F', dark: '#5E2C46', light: '#FBE3E6'},
    {main: '#6F9C7C', dark: '#2C4B3F', light: '#E6F2DC'}
  ],
  anchors: {
    hat: {x: 200, y: 92, scale: 1},
    glasses: {x: 200, y: 166, scale: 0.88},
    outfit: {x: 200, y: 268, scale: 1}
  },
  tail: (fur: Fur) => `<g fill="none" stroke-linecap="round">
<path d="${TAIL}" stroke="${INK}" stroke-width="74"/><path d="${TAIL}" stroke="${fur.main}" stroke-width="60"/>
<path d="${TAIL}" stroke="${fur.dark}" stroke-width="60" stroke-dasharray="20 28" stroke-dashoffset="-34" stroke-linecap="butt"/>
<path d="M340 292l0 1" stroke="${fur.dark}" stroke-width="60"/></g>`,
  body: (fur: Fur) => `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round">
<path d="M126 452q-6-30 30-30t36 30q0 13-33 13t-33-13z" fill="${fur.dark}"/><path d="M274 452q6-30-30-30t-36 30q0 13 33 13t33-13z" fill="${fur.dark}"/>
<path d="M200 250c62 0 96 46 96 108s-34 90-96 90s-96-28-96-90s34-108 96-108z" fill="${fur.main}"/></g>
<path d="M262 288c22 24 30 60 22 96c-8 32-34 54-70 58c50-28 66-86 48-154z" fill="${fur.dark}" opacity=".35"/>
<path d="M200 296c36 0 54 32 54 70s-22 66-54 66s-54-28-54-66s18-70 54-70z" fill="${fur.light}"/>`,
  arms: (fur: Fur, sleeve: string | null) => {
    const upper = sleeve ?? fur.main
    return `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
<path d="M78 374c-6 24 6 38 22 38s26-16 20-38q-20 10-42 0z" fill="${fur.dark}"/><path d="M322 374c6 24-6 38-22 38s-26-16-20-38q20 10 42 0z" fill="${fur.dark}"/>
<path d="M124 292c-34 14-52 52-46 84c6 14 34 14 42 0c0-22 6-38 24-52z" fill="${upper}"/><path d="M276 292c34 14 52 52 46 84c-6 14-34 14-42 0c0-22-6-38-24-52z" fill="${upper}"/></g>
<path d="M92 398v10M106 398v10M294 398v10M308 398v10" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`
  },
  head: (fur: Fur, face: Face) => `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round">
<path d="M104 116C82 74 84 40 106 34c26-4 52 16 62 46z" fill="${fur.dark}"/><path d="M296 116c22-42 20-76-2-82c-26-4-52 16-62 46z" fill="${fur.dark}"/>
<path d="M111 96c-10-24-8-40 2-42c12-2 26 10 32 26z" fill="${fur.light}" stroke-width="4"/><path d="M289 96c10-24 8-40-2-42c-12-2-26 10-32 26z" fill="${fur.light}" stroke-width="4"/>
<path d="M200 66c58 0 96 32 102 82l24 26l-20 8l14 28l-28-2c-20 40-54 62-92 62s-72-22-92-62l-28 2l14-28l-20-8l24-26c6-50 44-82 102-82z" fill="${fur.main}"/></g>
<path d="M200 70c-14 20-16 52-10 84h20c6-32 4-64-10-84z" fill="${fur.dark}" opacity=".7"/>
<path d="M98 160c10-42 46-52 78-36c14 8 18 26 16 44c-4 30-32 46-58 42c-24-4-40-24-36-50z" fill="${fur.dark}"/><path d="M302 160c-10-42-46-52-78-36c-14 8-18 26-16 44c4 30 32 46 58 42c24-4 40-24 36-50z" fill="${fur.dark}"/>
<path d="M200 182c30 0 56 22 54 48c-2 24-26 38-54 38s-52-14-54-38c-2-26 24-48 54-48z" fill="${fur.light}"/>
<path d="${BROWS[face]}" fill="none" stroke="${fur.light}" stroke-width="13" stroke-linecap="round"/>
${EYES[face]}
<path d="M176 200q24-14 48 0q2 20-24 28q-26-8-24-28z" fill="${INK}"/><path d="M186 201q10-5 20-2" stroke="#8C8798" stroke-width="5" stroke-linecap="round" fill="none"/>
${MOUTH[face]}`
}
