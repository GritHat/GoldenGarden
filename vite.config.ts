import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { retePlugin } from './server/rete-plugin';

export default defineConfig({
  plugins: [react(), retePlugin()],
  server: { host: '0.0.0.0', port: 5190, strictPort: true, allowedHosts: true },
  preview: { host: '0.0.0.0', port: 5190, strictPort: true, allowedHosts: true },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
