import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './', // Ensures relative paths for assets if deployed to subfolders
  server: {
    port: 3000
  },
  resolve: {
    alias: {
      '@app': path.resolve('src/app'),
      '@pages': path.resolve('src/pages'),
      '@widgets': path.resolve('src/widgets'),
      '@features': path.resolve('src/features'),
      '@entities': path.resolve('src/entities'),
      '@shared': path.resolve('src/shared')
    }
  },
  build: {
    chunkSizeWarningLimit: 1000, // Aumenta o limite de aviso para 1MB
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Vendor libraries
          if (id.includes('node_modules/react')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/@radix-ui')) {
            return 'vendor-ui';
          }
          if (id.includes('node_modules')) {
            return 'vendor-other';
          }
          
          // Feature chunks
          if (id.includes('src/features/auth')) {
            return 'chunk-auth';
          }
          if (id.includes('src/features/accounts')) {
            return 'chunk-accounts';
          }
          if (id.includes('src/features/transactions')) {
            return 'chunk-transactions';
          }
          if (id.includes('src/features/credit-cards')) {
            return 'chunk-credit-cards';
          }
          if (id.includes('src/features/goals')) {
            return 'chunk-goals';
          }
          if (id.includes('src/features/gamification')) {
            return 'chunk-gamification';
          }
          if (id.includes('src/features/members')) {
            return 'chunk-members';
          }
          
          // Shared utilities
          if (id.includes('src/shared')) {
            return 'chunk-shared';
          }
        }
      }
    }
  }
});