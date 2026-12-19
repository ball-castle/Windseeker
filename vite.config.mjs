import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  server: { watch: { ignored: ['**/artifacts/**', '**/.local/**', '**/release/**'] } },
  build: {
    target: 'es2022',
    modulePreload: false,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 1000,
    reportCompressedSize: true,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
