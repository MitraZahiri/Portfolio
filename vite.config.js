import { defineConfig } from 'vite';

// Relative paths, so the build works under /Portfolio/ and anywhere else.
export default defineConfig({
  base: './',
  // This loader finds its decoder next to itself, so it must stay where it is
  optimizeDeps: { exclude: ['three/addons/loaders/DRACOLoader.js'] },
});
