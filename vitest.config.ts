import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: ['src/lib/**'],
      thresholds: { statements: 93, branches: 86, functions: 97, lines: 96 },
    },
    
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    testTimeout: 30000, // onda 10: coverage v8 instrumenta e o jogo completo passa de 15s sob carga
    hookTimeout: 15000,
  },
});
