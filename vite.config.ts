import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { retePlugin } from './server/rete-plugin';

// HTTPS=1: certificato autofirmato, necessario perché i browser dei telefoni concedano il microfono in rete locale

export default defineConfig({
  plugins: [react(), retePlugin(), ...(process.env.HTTPS === '1' ? [basicSsl()] : [])],
  server: { host: '0.0.0.0', port: 5190, strictPort: true, allowedHosts: true },
  preview: { host: '0.0.0.0', port: 5190, strictPort: true, allowedHosts: true },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
