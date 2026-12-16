'use strict';
// Environment variables override these defaults (same values as the old config.php).
module.exports = {
  port: Number(process.env.PORT) || 3000,
  timezone: process.env.TZ || 'Asia/Kathmandu',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'lumina_db'
  },
  // Change this to a long random string before deploying.
  sessionSecret: process.env.SESSION_SECRET || 'glamour-touch-dev-secret-change-me'
};
