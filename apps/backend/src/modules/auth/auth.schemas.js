import { z } from 'zod';

export const LoginSchema = z.object({
  cin: z
    .string({ required_error: 'CIN is required' })
    .min(1, 'CIN is required')
    .regex(/^\d+$/, 'CIN must contain only digits'),

  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});
