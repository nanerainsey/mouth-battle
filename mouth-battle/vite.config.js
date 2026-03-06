import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api/llm': {
        target: 'http://8.222.169.8:3000',
        changeOrigin: true,
        rewrite: (path) => '/v1/extra/chat/completions',
      },
    },
  },
})
