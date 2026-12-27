import vue from '@vitejs/plugin-vue'
import {defineConfig} from 'vitest/config'

// Nie PORT: podglądy ustawiają go na port samego Vite
const SERVER = `http://localhost:${process.env.SERVER_PORT ?? 4500}`

export default defineConfig({
  plugins: [vue()],
  server: {
    port: Number(process.env.VITE_PORT ?? 4501),
    strictPort: true,
    proxy: {'/socket.io': {target: SERVER, ws: true}, '/api': SERVER}
  },
  build: {outDir: 'dist/public', emptyOutDir: true, target: 'es2023', chunkSizeWarningLimit: 2500},
  test: {include: ['tests/**/*.test.ts'], environment: 'node'}
})
