import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import tanstackRouter from '@tanstack/router-plugin/vite';
import path from 'path';

// Lets the browser reach the Go server through this site, so it needs no CORS setup.
const proxy = {
  '/api': {
    target: process.env.GAME_SERVER ?? 'http://localhost:8080',
    ws: true,
    rewrite: (path: string) => path.replace(/^\/api/, ''),
  },
};

export default defineConfig({
  server: {
    port: 3000,
    strictPort: true,
    proxy,
  },
  preview: { proxy },
  plugins: [
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      // mặc định: routesDirectory: './src/routes', generatedRouteTree: './src/routeTree.gen.ts'
    }),
    tailwindcss(),
    react(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
});
