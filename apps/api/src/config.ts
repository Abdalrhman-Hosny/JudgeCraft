import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().default(3000),
  COOKIE_SECURE: z.enum(['true', 'false']).default('true'),
  SESSION_DAYS: z.coerce.number().default(7),
});
export const config = schema.parse(process.env);
export const isProd = config.NODE_ENV === 'production';
