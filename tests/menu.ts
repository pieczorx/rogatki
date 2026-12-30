import {readFileSync} from 'node:fs'

/** Rzeczy z menu prosto z plików, bo te pliki ciągną za sobą wszystkie panele razem z przeglądarką. Wpis może mieć kilka linii. */
export const wierszeMenu = (): {id: string; tekst: string}[] =>
  ['skroty', 'panele/nowe', 'panele/zabawy'].flatMap(plik =>
    readFileSync(`src/client/ui/${plik}.ts`, 'utf8')
      .split(/\{\s*id: '(?=[a-z]+',\s*nazwa:)/)
      .slice(1)
      .map(kawalek => ({id: /^[a-z]+/.exec(kawalek)![0], tekst: kawalek.split('\n]')[0]!}))
  )
