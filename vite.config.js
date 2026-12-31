import { defineConfig } from 'vite';

// Relative paths, so the build works under /Portfolio/ and anywhere else.
export default defineConfig({
  base: './',
  // The game, and the page where Mitra looks at new drawings
  build: { rolldownOptions: { input: ['index.html', 'approve.html'] } },
  // This loader finds its decoder next to itself, so it must stay where it is
  optimizeDeps: { exclude: ['three/addons/loaders/DRACOLoader.js'] },
});
