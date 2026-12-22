import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath =
  process.env.NODE_ENV === 'test'
    ? path.resolve(__dirname, '../../.env.test')
    : path.resolve(__dirname, '../../.env');

dotenv.config({ path: envPath });

export function parseAllowedOrigins(rawClientUrl, nodeEnv = 'development') {
  const entries = String(rawClientUrl || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const origins = new Set();
  for (const entry of entries) {
    const parsedUrl = new URL(entry);
    origins.add(parsedUrl.origin);
  }

  if (nodeEnv !== 'production') {
    origins.add('http://localhost:5173');
    origins.add('http://127.0.0.1:5173');
  }

  return origins;
}

const clientUrlSchema = z
  .string()
  .default('http://localhost:5173')
  .refine(
    (val) => {
      const parts = val
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (parts.length === 0) return false;
      return parts.every((part) => {
        try {
          const u = new URL(part);
          return u.protocol === 'http:' || u.protocol === 'https:';
        } catch {
          return false;
        }
      });
    },
    { message: 'CLIENT_URL must contain one or more valid http(s) URLs (comma-separated)' }
  );

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: clientUrlSchema,
  DATABASE_URL: z.string().min(1, 'PostgreSQL connection string is required'),
  JWT_ACCESS_SECRET: z.string().min(16, 'Must be at least 16 characters'),
  JWT_REFRESH_SECRET: z.string().min(16, 'Must be at least 16 characters'),
  STORAGE_PROVIDER: z.enum(['local', 'supabase']).default('local'),
  SUPABASE_URL: z.string().optional().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(''),
  SUPABASE_BUCKET: z.string().default('food-images'),
  NOMINATIM_USER_AGENT: z
    .string()
    .min(3)
    .default('MealRescue/1.0 (hackathon-food-rescue@example.com)'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `- ${i.path.join('.')}: ${i.message}`);
  console.error(
    [
      'Environment configuration validation failed. Check apps/backend/.env (or .env.test in test mode).',
      'Invalid or missing variables (values intentionally hidden):',
      ...issues,
      'Hint: Refer to docs/environment-setup.md and apps/backend/.env.example.',
    ].join('\n')
  );
  process.exit(1);
}

const env = parsed.data;
env.ALLOWED_ORIGINS = parseAllowedOrigins(env.CLIENT_URL, env.NODE_ENV);

if (env.STORAGE_PROVIDER === 'supabase' && (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY)) {
  console.error(
    'Environment configuration error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required when STORAGE_PROVIDER=supabase.'
  );
  process.exit(1);
}

export default env;
