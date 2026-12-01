import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

const base = process.env.TIDE_BASE ?? '/tide/';

export default defineConfig({
  base,
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon.svg', 'research.json'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        navigateFallback: `${base}index.html`,
        runtimeCaching: [
          {
            // Research library: try the network for the newest version, fall back to cache offline.
            urlPattern: ({ url }) => url.pathname.endsWith('/research.json'),
            handler: 'NetworkFirst',
            options: { cacheName: 'tide-research', networkTimeoutSeconds: 4 },
          },
        ],
      },
      manifest: {
        name: 'Tide',
        short_name: 'Tide',
        description: 'A private cycle and perimenopause companion.',
        theme_color: '#2A1B2E',
        background_color: '#FBF7F3',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Period started', short_name: 'Period', url: `${base}?action=period-start`, icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
          { name: 'Log today', short_name: 'Log', url: `${base}?tab=log`, icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
        ],
      },
    }),
  ],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
