import dotenv from 'dotenv';
import crypto from 'node:crypto';

dotenv.config();
dotenv.config({ path: '../.env' });

const nodeEnv = process.env.NODE_ENV || 'development';

function resolveJwtSecret(): string {
  const configured = process.env.JWT_SECRET;
  if (configured && configured.length >= 32 && !configured.includes('replace-with')) {
    return configured;
  }
  if (nodeEnv === 'production') {
    throw new Error('JWT_SECRET must be configured with at least 32 characters in production.');
  }
  // Ephemeral random secret for local development/testing only
  return crypto.randomBytes(32).toString('hex');
}

export const env = {
  nodeEnv,
  port: Number(process.env.PORT || 4000),
  allowedOrigins: (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:4173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  mlServiceUrl: process.env.ML_SERVICE_URL || 'http://localhost:8000',
  jwtSecret: resolveJwtSecret(),
  sessionTtlHours: Number(process.env.SESSION_TTL_HOURS || 24),
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  dataGovInApiKey: process.env.DATA_GOV_IN_API_KEY || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  aiModel: process.env.AI_MODEL || 'gemini-2.5-flash',
};
