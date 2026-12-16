const isProduction = (env = process.env) =>
  env.NODE_ENV?.trim().toLowerCase() === 'production' || env.RENDER === 'true';

function frontendOrigins(env = process.env) {
  const production = isProduction(env);
  const values = (env.FRONTEND_URL || '').split(',').map(value => value.trim()).filter(Boolean);
  if (!values.length) {
    if (production) throw new Error('FRONTEND_URL is required in production.');
    return new Set(['http://localhost:5173', 'http://127.0.0.1:5173']);
  }
  const origins = new Set();
  for (const value of values) {
    const url = URL.parse(value);
    if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
        url.pathname !== '/' || url.search || url.hash || value.includes('*') ||
        (production && (url.protocol !== 'https:' ||
          /(^|\.)localhost\.?$|^127\.|^0\.0\.0\.0$|^\[::1\]$/.test(url.hostname)))) {
      throw new Error('FRONTEND_URL must contain exact origins, with HTTPS in production.');
    }
    origins.add(url.origin);
  }
  return origins;
}

function mongoUri(env = process.env) {
  const uri = env.MONGO_URI?.trim();
  if (!uri && !isProduction(env)) return 'mongodb://127.0.0.1:27017/property_management';
  if (!uri || !/^mongodb(\+srv)?:\/\//.test(uri)) {
    throw new Error('A valid MONGO_URI is required.');
  }
  return uri;
}

module.exports = { isProduction, frontendOrigins, mongoUri };
