import vue from '@vitejs/plugin-vue'
import {defineConfig} from 'vitest/config'

// Nie PORT: podglądy ustawiają go na port samego Vite
const SERVER = `http://localhost:${process.env.SERVER_PORT ?? 4701}`

export default defineConfig({
  plugins: [vue()],
  cacheDir: process.env.VITE_CACHE ?? 'node_modules/.vite',
  server: {
    port: Number(process.env.VITE_PORT ?? 4700),
    strictPort: true,
    // Do zdjęć i testów: strona nie przeładowuje się w trakcie, gdy ktoś obok zmienia pliki
    ...(process.env.BEZ_HMR ? {hmr: false} : {}),
    proxy: {'/socket.io': {target: SERVER, ws: true}, '/api': SERVER}
  },
  build: {outDir: 'dist/public', emptyOutDir: true, target: 'es2023', chunkSizeWarningLimit: 2500},
  test: {include: ['tests/**/*.test.ts'], environment: 'node'}
})
