import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev
export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate', // Automatically updates the service worker when new code is deployed
      injectRegister: 'auto',
      includeAssets: [
        'favicon.ico',
        'favicon.svg',
        'favicon-96x96.png',
        'apple-touch-icon.png'
      ],
      manifest: {
        name: 'Deal & Count',
        short_name: 'Deal & Count', // Displays under the home screen icon
        description: 'Card game scorekeeping application',
        theme_color: '#0f172a', // Sets the status bar color (e.g., deep slate blue)
        background_color: '#0f172a', // Splash screen background color
        display: 'standalone', // Hides the browser address bar to make it feel like a native app
        orientation: 'portrait-primary', // Locks orientation for clean card table tracking
        icons: [
          {
            src: 'web-app-manifest-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: 'web-app-manifest-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        // Caches all core assets (JS, CSS, HTML) for bulletproof offline use
        globPatterns: ['**/*.{js,css,html,ico,png,svg}']
      }
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
})
