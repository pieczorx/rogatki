// Arkusz kadrów z ujęć, zanim cokolwiek się nagra:
//   node scripts/film/kadry.mjs plik.jpg mina:1.5 "wylamanie:1.4?pora=zachod" ...     (nazwa:sekunda?opcje)
import {mkdirSync, rmSync, writeFileSync} from 'node:fs'
import {join, resolve} from 'node:path'
import {ffmpeg, FOLDER, otworz} from './studio.mjs'

const [plik, ...lista] = process.argv.slice(2)
if (!plik || !lista.length) throw new Error('Użycie: node scripts/film/kadry.mjs <plik.jpg> <ujęcie:sekunda?opcje>...')
const kosz = join(FOLDER, 'robocze', `kadry-${process.pid}`)
mkdirSync(kosz, {recursive: true})
const atelier = await otworz()
try {
  for (const [i, opis] of lista.entries()) {
    const [glowa, ogon = ''] = opis.split('?')
    const [ujecie, t = '0'] = glowa.split(':')
    const opcje = Object.fromEntries(
      [...new URLSearchParams(ogon)].map(([k, v]) => [k, v === '' || Number.isNaN(Number(v)) ? v : Number(v)])
    )
    const dane = await atelier.page.evaluate(z => window.film.kadr(z), {ujecie, t: Number(t), opcje})
    writeFileSync(join(kosz, `${String(i).padStart(3, '0')}.jpg`), Buffer.from(dane, 'base64'))
  }
} finally {
  await atelier.zamknij()
}
const kolumn = Math.min(lista.length, Number(process.env.KOLUMN ?? 5))
await ffmpeg([
  '-i',
  join(kosz, '%03d.jpg'),
  '-vf',
  `scale=${process.env.SZER ?? 380}:-1,tile=${kolumn}x${Math.ceil(lista.length / kolumn)}:padding=6`,
  '-frames:v',
  '1',
  '-q:v',
  '3',
  resolve(plik)
]).koniec
rmSync(kosz, {recursive: true, force: true})
console.log(resolve(plik))
