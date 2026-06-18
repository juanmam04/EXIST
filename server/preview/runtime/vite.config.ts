import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const existRoot = path.resolve(__dirname, '../../..')
const workspace = process.env.EXIST_PREVIEW_ROOT
const port = Number(process.env.EXIST_PREVIEW_PORT || 5200)

if (!workspace) {
  throw new Error('EXIST_PREVIEW_ROOT is required')
}

export default defineConfig({
  root: workspace,
  plugins: [react()],
  resolve: {
    alias: {
      react: path.join(existRoot, 'node_modules/react'),
      'react-dom': path.join(existRoot, 'node_modules/react-dom'),
      'react-router-dom': path.join(existRoot, 'node_modules/react-router-dom'),
    },
  },
  server: {
    port,
    strictPort: true,
    host: '127.0.0.1',
    cors: true,
    hmr: { host: '127.0.0.1', port },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom'],
  },
})
