import { defineConfig } from 'vite';

export default defineConfig({
  base: '/gta-tomsk/',
  build: { target: 'es2022', sourcemap: true }
});