import {globSync, readFileSync} from 'node:fs'
import {expect, it} from 'vitest'

/** O starej nazwie mówią celowo: przeprowadzka ze starego adresu i wpis o niej w nowościach */
const WOLNO = [
  'tests/nazwa.test.ts',
  'tests/przenosiny.test.ts',
  'src/shared/przenosiny.ts',
  'src/server/przenosiny.ts',
  'src/shared/nowosci/0.10.3.ts',
  'src/shared/i18n/en/0.10.3.ts',
  'deploy/deploy.mjs',
  'deploy/domena.sh'
]
/** Rogatki to też szlabany, a tu stoją wielką literą: na początku zdania, jako nazwa wsi albo przystanku */
const SZLABANY =
  /Rogatki (?:zamykają|znikają|stoją|przy|dla|Kominy|Wiadukt)|Rogatki, (?:które|Nieużytki)|--- Rogatki ---|\*\*Rogatki\.\*\*|\[Rogatki\]\(@wiki|\} Rogatki`|0\.(?:1|9\.1)-rogatki|rogatki-tramwaju|mosty\/rogatki\.ts|\.\/rogatki\.ts/g
/** Nazwa gry w każdym przypadku, adres, wpisy w pamięci i to, co widzi komputer */
const NAZWA =
  /(?<![\p{L}_#$])(?:Rogatki|Rogatek|Rogatkach|Rogatkami|Rogatkowo)(?!\p{L})|rogatki[-_]|rogatki\.(?:apkeo|test|pl)|(?:window|env)\.(?:rogatki|ROGATKI)|\/rogatki\b/gu

it('gra nazywa się Wykolejka w każdym pliku', () => {
  const pliki = globSync([
    'src/**/*.*',
    'tests/**/*.ts',
    'studio/**/*.*',
    'scripts/**/*.*',
    'deploy/*',
    'docs/*.md',
    'public/*.*',
    '*.{json,md,ts,html}'
  ])
    .map(p => p.replaceAll('\\', '/'))
    .filter(p => /\.(?:ts|mjs|vue|md|json|html|css|sh|yml|webmanifest|svg)$/.test(p) && !WOLNO.includes(p))
  expect(pliki.length).toBeGreaterThan(500)
  const zle = pliki.flatMap(plik =>
    readFileSync(plik, 'utf8')
      .replace(SZLABANY, '')
      .split('\n')
      .flatMap((w, i) => [...w.matchAll(NAZWA)].map(m => `${plik}:${i + 1}: ${w.slice(Math.max(0, m.index - 30), m.index + 40).trim()}`))
  )
  expect(zle).toEqual([])
  expect(globSync(['public/**/rogatki*', 'docs/**/rogatki*'])).toEqual([])
})
