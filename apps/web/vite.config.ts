import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Se publica en la raíz de https://ruta.educokrea.com, por eso base = '/'.
export default defineConfig({
  plugins: [react()],
  base: '/',
});
