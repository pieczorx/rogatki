/** Plik osobnego wątku: przy uruchomieniu ze źródeł leży obok jako .ts, a po zbudowaniu obok server.mjs */
export const plikWatku = (name: string): URL => new URL(import.meta.url.endsWith('.ts') ? `./${name}.ts` : `./${name}.mjs`, import.meta.url)
