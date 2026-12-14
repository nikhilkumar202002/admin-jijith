import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        // Long-lived vendor chunks for the app shell so deploys don't invalidate library caches.
        // Page-only libraries (dnd-kit, react-dropzone, date-fns) stay in lazily loaded chunks.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/, priority: 3 },
            { name: 'ui', test: /node_modules[\\/](radix-ui|@radix-ui|@floating-ui|sonner|lucide-react)[\\/]/, priority: 2 },
            {
              name: 'vendor',
              test: /node_modules[\\/](@tanstack|axios|zod|react-hook-form|@hookform|clsx|tailwind-merge|class-variance-authority)[\\/]/,
              priority: 1,
            },
          ],
        },
      },
    },
  },
})
