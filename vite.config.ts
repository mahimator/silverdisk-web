import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Target Safari 16 explicitly instead of leaving ES2022 syntax untouched.
    // This remains comfortable for current browsers while making the output
    // more conservative for Safari's parser.
    target: 'safari16',
    cssTarget: 'safari16',
    sourcemap: true,
  },
});
