import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // GitHub Pages serves this project at /BlockBlaster/.
  // Vite keeps this prefix out of local development URLs.
  base: '/BlockBlaster/',
  plugins: [react()],
  server: {
    port: 5173,
    // start.bat / stop.bat rely on this exact port.
    strictPort: true,
    // Expose on the LAN so the game can be played from a phone.
    host: true,
  },
  preview: {
    port: 4173,
    host: true,
  },
});
