/**
 * Czego brakuje w tłumaczeniu gry:
 *   node scripts/braki.ts            klucze z tr() i msg(), których nie ma w słowniku
 *   node scripts/braki.ts client/ui  polskie napisy w tym katalogu, które nie przechodzą przez tr() ani msg()
 *   node scripts/braki.ts server     to samo, ale bez zdań, które są w słowniku: serwer wysyła je bez msg()
 */
import {readdirSync, readFileSync, statSync} from 'node:fs'
import {join} from 'node:path'
import en from '../src/shared/i18n/en/index.ts'
import {keyOf} from '../src/shared/i18n/tlumacz.ts'

const ROOT = join(import.meta.dirname, '../src')
const files = (path: string): string[] =>
  statSync(path).isDirectory() ? readdirSync(path).flatMap(f => files(join(path, f))) : /\.(ts|vue)$/.test(path) ? [path] : []
const STRING = String.raw`'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|\`((?:[^\`\\$]|\\.)*)\``
const plain = (m: RegExpMatchArray, from: number): string => (m[from] ?? m[from + 1] ?? m[from + 2] ?? '').replaceAll(/\\(.)/g, '$1')

/** Wszystkie klucze, o które kod prosi wprost: tr('...'), msg('...') i to samo z innym znaczeniem w trzecim miejscu */
export function keysInCode(): Map<string, string> {
  const found = new Map<string, string>()
  for (const file of files(ROOT)) {
    if (file.includes('i18n') || file.includes('strona')) continue
    const code = readFileSync(file, 'utf8')
    for (const m of code.matchAll(new RegExp(String.raw`\b(?:tr|msg)\(\s*(?:${STRING})`, 'g'))) {
      const rest = code.slice(m.index + m[0].length, m.index + m[0].length + 400)
      const context = /^\s*,\s*(?:undefined|\{[^{}]*\})\s*,\s*'([^']+)'\s*\)/.exec(rest)?.[1]
      found.set(keyOf(plain(m, 1), context), file.slice(ROOT.length + 1).replaceAll('\\', '/'))
    }
  }
  return found
}

if (import.meta.main) {
  const where = process.argv[2]
  if (where) {
    const plainIsFine = !where.startsWith('client')
    for (const file of files(join(ROOT, where))) {
      if (file.includes('i18n')) continue
      const code = readFileSync(file, 'utf8')
        .replaceAll(/<style[\s\S]*?<\/style>/g, s => s.replaceAll(/[^\n]/g, ''))
        .replaceAll(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, s => s.replaceAll(/[^\n]/g, ''))
        .replaceAll(/^\s*\/\/.*$/gm, '')
        .replaceAll(new RegExp(String.raw`\b(?:tr|msg)\(\s*(?:${STRING})`, 'g'), '')
      code.split('\n').forEach((line, i) => {
        // Tego, co idzie do dziennika serwera, gracz nie zobaczy
        if (/\bconsole\.|new Error\(/.test(line)) return
        const text = [...line.matchAll(new RegExp(`${STRING}|\`([^\`]*)\`|>([^<>{}=]+)<|^\\s*([^<>{}=()'";]+)$`, 'g'))]
          .map(m => m.slice(1).find(Boolean) ?? '')
          .filter(s => /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/.test(s) || /^[A-ZŁŚŻ][a-ząćęłńóśźż]+( [a-ząćęłńóśźż]+)*[.!?…]?$/.test(s.trim()))
          .filter(s => !(plainIsFine && s in en))
        if (text.length) console.log(`${file.slice(ROOT.length + 1)}:${i + 1}  ${text.join(' | ')}`)
      })
    }
  } else {
    const missing = [...keysInCode()].filter(([key]) => !(key in en))
    for (const [key, file] of missing) console.log(`${file}  ${key}`)
    console.log(`Brakuje: ${missing.length}`)
  }
}
