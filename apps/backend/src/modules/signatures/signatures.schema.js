import { z } from 'zod';

export const saveSignatureSchema = z.object({
  // A canvas-drawn PNG data URL — see signatures.service.js's DATA_URL_PATTERN
  // for the exact accepted shape. Capped well above what a line-art signature
  // needs, generous headroom before the service's own byte-size check.
  dataUrl: z.string().min(1).max(700_000),
});
