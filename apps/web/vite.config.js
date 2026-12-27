var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { hostname } from 'node:os';
var isTest = Boolean(process.env.VITEST);
export default defineConfig({
    plugins: __spreadArray([
        react()
    ], (!isTest
        ? [
            VitePWA({
                registerType: 'autoUpdate',
                includeAssets: ['apple-touch-icon.png', 'favicon.svg'],
                manifest: {
                    name: 'Finance Tracker',
                    short_name: 'Finance',
                    description: 'Gestão financeira familiar (PF) e empresarial (PJ) 100% local e privada.',
                    theme_color: '#059669',
                    background_color: '#0f172a',
                    display: 'standalone',
                    start_url: '/',
                    scope: '/',
                    lang: 'pt-BR',
                    icons: [
                        { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
                        { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
                        {
                            src: 'pwa-512x512.png',
                            sizes: '512x512',
                            type: 'image/png',
                            purpose: 'maskable',
                        },
                    ],
                },
                workbox: {
                    navigateFallbackDenylist: [/^\/api\//, /^\/docs(?:\/|$)/],
                    globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
                    globIgnores: ['effects/**'],
                },
                devOptions: {
                    enabled: false,
                },
            }),
        ]
        : []), true),
    server: {
        port: 5174,
        strictPort: false,
        host: true,
        allowedHosts: ["".concat(hostname().toLowerCase(), ".local"), 'localhost'],
        proxy: {
            '/api': {
                target: 'http://127.0.0.1:3334',
                changeOrigin: true,
            },
        },
    },
    preview: {
        port: 4174,
        host: true,
        proxy: {
            '/api': {
                target: 'http://127.0.0.1:3334',
                changeOrigin: true,
            },
        },
    },
    build: {
        rollupOptions: {
            output: {
                manualChunks: {
                    vendor: ['react', 'react-dom', 'react-router-dom', '@tanstack/react-query'],
                    charts: ['recharts'],
                },
            },
        },
    },
});
