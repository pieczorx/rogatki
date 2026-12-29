import {defineConfig} from 'rolldown'

// Serwer pakuje się bez zależności, więc na produkcji nie trzeba node_modules. Osobny wątek musi mieć osobny plik.
export default defineConfig({
  input: {server: 'src/server/index.ts', porzadki: 'src/server/porzadki.ts'},
  platform: 'node',
  external: ['bufferutil', 'utf-8-validate'],
  output: {dir: 'dist', entryFileNames: '[name].mjs', chunkFileNames: '[name].mjs', format: 'esm', minify: false}
})
