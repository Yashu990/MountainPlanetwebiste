import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { seoFiles } from './seo.plugin'

// https://vite.dev/config/
export default defineConfig(async ({ mode }) => {
  const plugins = [react(), tailwindcss(), seoFiles()];
  try {
    // optional local plugin that may not exist
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    const m = await import('./.vite-source-tags.js');
    plugins.push(m.sourceTags());
  } catch { /* not present: skip */ }

  const env = loadEnv(mode, process.cwd(), ['VITE_', 'NEXT_PUBLIC_']);
  const processEnvDefines: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    processEnvDefines[`process.env.${key}`] = JSON.stringify(value);
  }

  return {
    plugins,
    envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
    // Local development: send API, admin and upload requests to the backend (cd backend && npm run dev),
    // so the website and API share one origin just like on Vercel and login cookies work the same way.
    server: {
      proxy: {
        '/api': 'http://localhost:4000',
        '/admin': 'http://localhost:4000',
        '/uploads': 'http://localhost:4000',
      },
    },
    define: processEnvDefines,
    build: {
      rollupOptions: {
        output: {
          // Libraries change rarely, so keep them in their own long-cached files.
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            motion: ['framer-motion'],
          },
        },
      },
    },
  };
})
