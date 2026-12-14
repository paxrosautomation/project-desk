import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // In development, send /api/* to the Worker running on port 8787.
      // The path is kept as-is: the Worker handles /api/extract and /api/ask,
      // the same paths it uses when deployed.
      '/api': {
        target: 'http://localhost:8787',
      },
    },
  },
})