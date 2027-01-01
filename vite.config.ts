import {writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import vue from '@vitejs/plugin-vue'
import type {Plugin} from 'vite'
import {defineConfig} from 'vitest/config'
import {strony} from './scripts/wtyczka-strony.ts'

// Nie PORT: podglądy ustawiają go na port samego Vite
const SERVER = `http://localhost:${process.env.SERVER_PORT ?? 4701}`

/** Ten sam znacznik dostają gra i serwer, więc po wdrożeniu stare karty widzą, że trzeba się odświeżyć */
function wersja(): Plugin {
  const id = Date.now().toString(36)
  return {
    name: 'wersja',
    config: (_, {command}) => ({define: {__WERSJA__: JSON.stringify(command === 'build' ? id : '')}}),
    writeBundle: () => writeFileSync('dist/wersja.txt', id)
  }
}

export default defineConfig({
  // Strony składa wtyczka, więc Vite nie szuka index.html
  appType: 'custom',
  // Obrazki leżą w public pod stałym adresem, a bez tego testy próbowałyby je wczytać jak moduły
  plugins: [vue({template: {transformAssetUrls: false}}), strony(SERVER), wersja()],
  cacheDir: process.env.VITE_CACHE ?? 'node_modules/.vite',
  server: {
    port: Number(process.env.VITE_PORT ?? 4700),
    strictPort: true,
    // Do zdjęć i testów: strona nie przeładowuje się w trakcie, gdy ktoś obok zmienia pliki
    ...(process.env.BEZ_HMR ? {hmr: false} : {}),
    // Osobna kopia repozytorium ma node_modules przez skrót do głównej, więc czcionki leżą poza jej katalogiem
    ...(process.env.KOPIA ? {fs: {strict: false}} : {}),
    proxy: {'/socket.io': {target: SERVER, ws: true}, '/api': SERVER, '/banery': SERVER, '/admin': SERVER}
  },
  build: {
    outDir: 'dist/public',
    emptyOutDir: true,
    target: 'es2023',
    chunkSizeWarningLimit: 2500,
    manifest: true,
    rolldownOptions: {
      input: [
        'gra.html',
        ...['podstawa', 'landing', 'bilet', 'wiki', 'baza', 'ranking', 'nowosci', 'prawne'].map(id => `src/strona/klient/${id}.ts`)
      ]
    }
  },
  // Limit łapie tylko zawieszenie: na zajętym komputerze uczciwy test trwa i 7 sekund, a czas taktu mierzy pomiar.test.ts
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    testTimeout: 30_000,
    // Obrazki i dziennik banerów leżą obok bazy, a testy nie mają czego szukać w prawdziwym świecie
    env: {DANE: join(tmpdir(), 'wykolejka-testy', 'swiat.db')}
  }
})
