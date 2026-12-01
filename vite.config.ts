import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  worker: {
    format: 'es',
  },
  server: {
    host: '0.0.0.0',
    port: 5175,
  },
  preview: {
    host: '0.0.0.0',
    port: 5175,
  },
})
