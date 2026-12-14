import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router') || id.includes('/react/') || id.includes('/react-dom/')) {
              return 'react-vendor'
            }
            if (id.includes('recharts') || id.includes('d3-')) {
              return 'charts-vendor'
            }
            if (id.includes('leaflet')) {
              return 'maps-vendor'
            }
            if (id.includes('lucide-react')) {
              return 'icons-vendor'
            }
          }
          return undefined
        },
      },
    },
  },
})
