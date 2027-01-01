// Scenariusze do czytania przez człowieka: node scripts/film/spis.mjs zapisuje scenariusze.md w folderze filmów
import {mkdirSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {bezZnacznikow, scenariusze} from './scenariusze.mjs'
import {FOLDER} from './studio.mjs'

const lista = scenariusze()
const znakow = s => s.kwestie.reduce((a, k) => a + (k.tekst?.length ?? 0), 0)

const film = s => {
  const kwestie = s.kwestie.map(k => {
    const ujecia = (k.ujecia ?? []).map(u => u.u).join(', ')
    const obraz = ujecia ? ` _(${ujecia})_` : ''
    return k.tekst ? `- ${bezZnacznikow(k.tekst)}${obraz}` : `- (bez słów)${obraz}`
  })
  const hooki = s.hooki.map((h, i) => (i === s.wybrany ? `${i + 1}. **${h}** ← wybrany` : `${i + 1}. ${h}`))
  return `## ${s.id.slice(0, 2)}. ${s.tytul}

**Plik:** \`${s.id}.mp4\`
**Co testuje:** ${s.testuje}.

**Hook, trzy wersje**

${hooki.join('\n')}

Dlaczego ten: ${s.dlaczego}

**Lektor i obraz**

${kwestie.join('\n')}

**Okładka:** ${s.okladka.tekst} (\`okladki/${s.id}.jpg\`)
**Opis:** ${s.opis}
**Hashtagi:** ${s.hashtagi.join(' ')}
**Znaki do lektora:** ${znakow(s)}
`
}

mkdirSync(FOLDER, {recursive: true})
const plik = join(FOLDER, 'scenariusze.md')
writeFileSync(
  plik,
  `# Dziesięć filmów o Wykolejce

Wszystkie mają ten sam rdzeń: pan Zenek stoi między szlabanami, które da się wyłamać, i tylko on o tym nie wie. Różnią się pierwszą sekundą i budową, bo to właśnie się testuje. Nikomu nic się w nich nie dzieje, tak jak w grze.

Nazwa w nawiasie po każdej kwestii to ujęcie z \`studio/film/ujecia.ts\`. Ten plik powstaje z \`scripts/film/scenariusze/*.json\`, więc poprawki najlepiej robić tam.

Komplet ma ${lista.reduce((a, s) => a + znakow(s), 0)} znaków dla lektora.

${lista.map(film).join('\n')}`
)
console.log(plik)
