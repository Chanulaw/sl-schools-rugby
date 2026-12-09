import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const thePapareProxy = {
  '/api/thepapare': {
    target: 'https://www.thepapare.com',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/thepapare/, ''),
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    },
  },
}

export default defineConfig({
  plugins: [react()],
  server: { proxy: thePapareProxy },
  preview: { proxy: thePapareProxy },
})
