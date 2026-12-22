import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/Studio-flow/',
  plugins: [react()],
  // Relative asset paths make the site work on GitHub Pages project URLs.
  base: '/Studio-flow/',
});
