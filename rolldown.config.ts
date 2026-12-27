import {defineConfig} from 'rolldown'

// Serwer pakuje się do jednego pliku, więc na produkcji nie trzeba node_modules
export default defineConfig({
  input: 'src/server/index.ts',
  platform: 'node',
  external: ['bufferutil', 'utf-8-validate'],
  output: {file: 'dist/server.mjs', format: 'esm', minify: false}
})
