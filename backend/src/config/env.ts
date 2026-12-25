import 'dotenv/config';

const production = process.env.NODE_ENV === 'production';
const jwtSecret = process.env.JWT_SECRET ?? (production ? '' : 'dev-only-secret-change-me-please-32chars');
if (jwtSecret.length < 32) throw new Error('JWT_SECRET must be set to at least 32 characters');

export const env = {
  production,
  port: Number(process.env.PORT ?? 5000),
  mongoUri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/lumora',
  jwtSecret,
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:3000',
  currency: (process.env.CURRENCY ?? 'PKR').toLowerCase(),
  stripeKey: process.env.STRIPE_SECRET_KEY ?? '',
  cloudinary: {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME ?? '',
    api_key: process.env.CLOUDINARY_API_KEY ?? '',
    api_secret: process.env.CLOUDINARY_API_SECRET ?? '',
  },
};

if (env.stripeKey && !env.stripeKey.startsWith('sk_test_')) {
  throw new Error('Only Stripe TEST keys (sk_test_...) are accepted');
}
