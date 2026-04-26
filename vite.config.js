import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import { VitePWA } from "vite-plugin-pwa"

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Plugin generates manifest.webmanifest and registers the SW. autoUpdate
      // means new SW versions take over on the next page load (no prompt).
      registerType: "autoUpdate",
      injectRegister: "auto",
      manifestFilename: "manifest.webmanifest",
      includeAssets: [
        "icons/icon.svg",
        "icons/icon-app.svg",
        "icons/icon-monochrome.svg",
        "icons/icon-maskable.svg",
        "icons/favicon-16.png",
        "icons/favicon-32.png",
        "icons/apple-touch-icon.png",
      ],
      manifest: {
        name: "Ratio Watch",
        short_name: "Ratio Watch",
        description:
          "Minimal FX & crypto ratio watchlist — track any pair, any amount.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#F4F3EE",
        theme_color: "#BFE7C8",
        lang: "en",
        categories: ["finance", "utilities"],
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
          { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          { src: "/icons/icon-app.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
          { src: "/icons/icon-monochrome.svg", sizes: "any", type: "image/svg+xml", purpose: "monochrome" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
        cleanupOutdatedCaches: true,
        navigateFallback: "/index.html",
        runtimeCaching: [
          {
            // Live prices + history from CryptoCompare. NetworkFirst with a
            // short timeout so online users always get fresh quotes; offline
            // users see the last successful response from cache.
            urlPattern: /^https:\/\/min-api\.cryptocompare\.com\//,
            handler: "NetworkFirst",
            options: {
              cacheName: "cryptocompare-api",
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\//,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "google-fonts-stylesheets" },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\//,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-webfonts",
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: {
        // Allow testing the SW in `npm run dev` (off by default; flip to true
        // when you specifically want to debug the SW locally).
        enabled: false,
      },
    }),
  ],
  server: { port: 3000 },
  build: { outDir: "build" },
})
