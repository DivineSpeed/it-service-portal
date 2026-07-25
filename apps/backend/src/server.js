import app from './app.js';
import { ensureBucket } from './lib/storage/object-storage.js';
import { ensureSystemAssets } from './modules/template-assets/template-assets.service.js';

const PORT = process.env.PORT || 3000;

// Non-blocking — only the template-asset upload/serve routes need storage;
// the rest of the app should still boot and work if MinIO happens to be down.
ensureBucket()
  .then(ensureSystemAssets)
  .catch((err) => {
    console.error(`[object-storage] bucket/system-asset setup failed — template asset uploads and default branding will not work (${err.message})`);
  });

const server = app.listen(PORT, () => {
  console.log(`\n IT Portal API running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health\n`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received — shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
