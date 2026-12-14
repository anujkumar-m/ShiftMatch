import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  MONGODB_URI: z.string().optional().default(''),
  JWT_ACCESS_SECRET: z.string().optional().default(''),
  JWT_REFRESH_SECRET: z.string().optional().default(''),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform(val => val === 'true'),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  SUPABASE_URL: z.string().optional().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(''),
  SUPABASE_STORAGE_BUCKET: z.string().optional().default('shiftmatch-uploads'),
  EMAIL_HOST: z.string().optional().default(''),
  EMAIL_PORT: z.string().optional().default(''),
  EMAIL_USER: z.string().optional().default(''),
  EMAIL_PASSWORD: z.string().optional().default(''),
  EMAIL_FROM: z.string().optional().default(''),
  BREVO_API_KEY: z.string().optional().default(''),
  BREVO_API_URL: z.string().url().default('https://api.brevo.com/v3/smtp/email'),
  BREVO_SENDER_EMAIL: z.string().optional().default(''),
  BREVO_SENDER_NAME: z.string().optional().default('ShiftMatch'),
  LOCATION_COUNTRIES_API_URL: z
    .string()
    .url()
    .default('https://countriesnow.space/api/v0.1/countries'),
  LOCATION_DISTRICTS_API_URL: z
    .string()
    .url()
    .default('https://raw.githubusercontent.com/sab99r/Indian-States-And-Districts/master/states-and-districts.json'),
  LOCATION_PINCODE_API_URL: z.string().url().default('https://api.postalpincode.in'),
  LOCATION_NOMINATIM_API_URL: z.string().url().default('https://nominatim.openstreetmap.org'),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors)
  process.exit(1)
}

const env = parsed.data

if (env.NODE_ENV === 'production') {
  const requiredInProd = ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']
  const missing = requiredInProd.filter(key => !env[key] || !env[key].trim())
  if (missing.length > 0) {
    console.error(`Missing required production environment variables: ${missing.join(', ')}`)
    process.exit(1)
  }
}

export default env
