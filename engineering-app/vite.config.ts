import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^three-mesh-bvh$/, replacement: fileURLToPath(new URL('./node_modules/three-mesh-bvh/src/core/MeshBVH.js', import.meta.url)) },
      { find: /^three$/, replacement: fileURLToPath(new URL('./src/engineering/three-entry.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('/node_modules/three/src/renderers/') ||
            id.endsWith('/node_modules/three/src/materials/ShaderMaterial.js') ||
            id.endsWith('/node_modules/three/src/extras/PMREMGenerator.js')
          ) return 'three-renderer';
          if (id.includes('/node_modules/three-mesh-bvh/')) return 'three-bvh';
          if (id.includes('/node_modules/three/')) return 'three-core';
        },
      },
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        admin: fileURLToPath(new URL('./admin-app.html', import.meta.url)),
      },
    },
  },
});
