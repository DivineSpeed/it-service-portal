import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Forward all /api requests to the backend — same-origin from browser's view.
      // This is what makes httpOnly cookies work in dev without sameSite:none hacks.
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rolldownOptions: {
      output: {
        // Without this, automatic chunking groups shared vendor code (mostly
        // AntD's internal style-generation engine and rc-* component
        // internals, pulled in by nearly every lazy page) under whichever
        // small leaf module happens to be the chunk boundary — producing
        // large chunks misleadingly named after unrelated files (e.g. a
        // ~140KB "statusUtils" chunk that's actually AntD internals, or a
        // ~57KB "ConfirmAction" chunk for a ~40-line component). Pulling
        // React and AntD out into their own named vendor chunks fixes the
        // naming and lets browsers cache them independently of feature code
        // that changes far more often.
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ },
            { name: 'vendor-antd',  test: /node_modules[\\/](antd|@ant-design|@rc-component|rc-[a-z-]+)[\\/]/ },
          ],
        },
      },
    },
  },
});
