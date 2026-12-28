import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  root: 'app',
  server: { fs: {
    allow: ['./app/', './node_modules/'].map(dir=>fileURLToPath(new URL(dir,import.meta.url))),
  } },
  build: {
    outDir: '../dist', emptyOutDir: true,
    rollupOptions: {
      input: ['index.html','prototype.html'].map(file=>fileURLToPath(new URL('./app/'+file,import.meta.url))),
      output: {manualChunks: {react: ['react', 'react-dom/client']}},
    },
  },
})
