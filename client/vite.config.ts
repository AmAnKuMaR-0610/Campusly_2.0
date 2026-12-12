import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    fs: {
      allow: ['.', fileURLToPath(new URL('../server/src/utils/profileValidation.ts', import.meta.url))],
    },
  },
})
