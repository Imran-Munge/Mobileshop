import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || 'https://ijlxnklbrksbezphhdsb.supabase.co').replace(/\/+$/, '')

  const proxy = {
    '/api/sb': {
      target,
      changeOrigin: true,
      rewrite: (path: string) => path.replace(/^\/api\/sb/, ''),
    },
  }

  return {
    plugins: [react()],
    server: { proxy },
    preview: {
      proxy,
      allowedHosts: ['mobileshop-giey.onrender.com'],
    },
  }
})
