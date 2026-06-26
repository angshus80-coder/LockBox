const path = require('path');
require('dotenv').config();

const rootDir = path.resolve(__dirname, '..');

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET || 'change_this_jwt_secret';
const appBaseUrl = process.env.APP_BASE_URL || 'http://localhost:3000';

function isDevelopmentSecret(secret) {
  return !secret || secret === 'change_this_jwt_secret' || secret.length < 32;
}

if (nodeEnv === 'production') {
  if (isDevelopmentSecret(jwtSecret)) {
    throw new Error('JWT_SECRET must be set to a strong unique value of at least 32 characters in production.');
  }
  if (!appBaseUrl.startsWith('https://') && process.env.ALLOW_INSECURE_PRODUCTION_URL !== 'true') {
    throw new Error('APP_BASE_URL must use HTTPS in production. Set ALLOW_INSECURE_PRODUCTION_URL=true only for isolated validation.');
  }
}

module.exports = {
  port: Number(process.env.PORT || 3000),
  nodeEnv,
  databasePath: path.resolve(rootDir, process.env.DATABASE_PATH || './data/lockbox.sqlite'),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: process.env.COOKIE_NAME || 'lockbox_token',
  appBaseUrl,
  billingWebhookSecret: process.env.BILLING_WEBHOOK_SECRET || '',
  rootDir
};
