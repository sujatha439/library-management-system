const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

module.exports = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_library',
  jwtSecret: process.env.JWT_SECRET || 'smart_library_fallback_dev_secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  adminSetupKey: process.env.ADMIN_SETUP_KEY || 'SLMS-FIRST-ADMIN-2026',
  policy: {
    maxBorrowLimit: Number(process.env.MAX_BORROW_LIMIT) || 3,
    defaultBorrowDays: Number(process.env.DEFAULT_BORROW_DAYS) || 14,
    finePerDay: Number(process.env.FINE_PER_DAY) || 5,
  },
  email: {
    enabled: process.env.EMAIL_ENABLED === 'true',
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'Smart Library <noreply@smartlibrary.edu>',
  },
};
