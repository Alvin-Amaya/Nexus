import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En desarrollo, /api se redirige al backend (Nexus-backend, puerto 3004 por defecto).
// Cambia el destino con VITE_BACKEND_URL si el backend usa otro puerto.
export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        proxy: {
            '/api': {
                target: process.env.VITE_BACKEND_URL || 'http://localhost:3004',
                changeOrigin: true
            }
        }
    }
});
