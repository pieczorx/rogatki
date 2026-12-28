// Scenariusze to pliki JSON obok. Kreska „|” w kwestii dzieli napisy tam, gdzie automat dzieli brzydko; głos jej nie dostaje.
import {readdirSync, readFileSync} from 'node:fs'
import {join} from 'node:path'

const FOLDER = join(import.meta.dirname, 'scenariusze')

/** Znaczniki w nawiasach kwadratowych to wskazówki dla głosu: model ich nie czyta, a w napisach ich nie ma */
export const bezZnacznikow = tekst =>
  tekst
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
/** Sam myślnik nie jest słowem */
export const slowaW = tekst =>
  bezZnacznikow(tekst)
    .split(' ')
    .filter(s => /[\p{L}\p{N}]/u.test(s))

const kwestia = k =>
  k.tekst?.includes('|')
    ? {...k, tekst: k.tekst.replaceAll('|', ' ').replace(/\s+/g, ' ').trim(), grupy: k.tekst.split('|').map(c => slowaW(c).length)}
    : k

/** Wszystkie albo te, których nazwa zaczyna się od podanego napisu */
export function scenariusze(nazwa = '') {
  const lista = readdirSync(FOLDER)
    .filter(p => p.endsWith('.json') && p.startsWith(nazwa))
    .sort()
    .map(p => {
      const s = JSON.parse(readFileSync(join(FOLDER, p), 'utf8'))
      return {id: p.slice(0, -5), ...s, kwestie: s.kwestie.map(kwestia)}
    })
  if (!lista.length) throw new Error(`Nie ma scenariusza ${nazwa}`)
  return lista
}
