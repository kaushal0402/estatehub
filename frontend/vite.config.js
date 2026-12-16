import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { productionApiUrl } from './config/apiUrl.js'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, '.', 'VITE_')
  const pages = mode === 'pages'
  if (pages && process.env.VERCEL) throw new Error('Use npm run build on Vercel.')
  if (Object.keys(env).some(key => /MONGO_URI|JWT_SECRET|PASSWORD|PRIVATE_KEY/.test(key))) {
    throw new Error('Remove private settings from public VITE_ variables.')
  }
  const apiUrl = command === 'build' && !pages
    ? productionApiUrl(env.VITE_API_URL)
    : env.VITE_API_URL || '/api'

  return {
    plugins: [react()],
    define: { 'import.meta.env.VITE_API_URL': JSON.stringify(apiUrl) },
    // Axios errors can include the request headers and form contents.
    esbuild: command === 'build' ? { drop: ['console'] } : {},
    server: command === 'serve' ? {
      port: 5173,
      proxy: {
        '/api': {
          target: env.VITE_BACKEND_URL || 'http://localhost:5000',
          changeOrigin: true
        }
      }
    } : undefined
  }
})
