module.exports = {
  PORT: process.env.PORT || 3000,
  MAX_MESSAGES: parseInt(process.env.MAX_MESSAGES) || 30,
  MAX_CHARS: 200,
  MAX_NAME_CHARS: 24,
  RATE_LIMIT_MS: 5000,
  ADMIN_KEY: process.env.ADMIN_KEY || 'change-me',
  PROFANITY_FILTER: true
};
