import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins:[react()], server:{host:'0.0.0.0',allowedHosts:true}, build:{rollupOptions:{input:{main:'index.html',arabic:'ar.html',admin:'admin.html'}}} });
