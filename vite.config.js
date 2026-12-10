import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base relativa: el demo funciona en cualquier carpeta (GitHub Pages, hosting propio)
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 900 },
})
