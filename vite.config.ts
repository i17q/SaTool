import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    historyApiFallback: true, // ✅ يحل مشكلة الرفرش (404 Not Found)
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
})