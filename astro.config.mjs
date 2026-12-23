// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';

// Dominio de producción que Vercel pone en el build (sin esquema); en local no hay y se omite lo que exige URL absoluta.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export default defineConfig({
  site: host ? `https://${host}` : undefined,
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  }
});