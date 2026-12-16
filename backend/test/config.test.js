const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { frontendOrigins, mongoUri } = require('../config/environment');
const { generateToken, getJwtSecret, verifyToken } = require('../config/jwt');

test('development defaults are unavailable in production', () => {
  assert.match(mongoUri({}), /127\.0\.0\.1/);
  assert.ok(frontendOrigins({}).has('http://localhost:5173'));
  for (const env of [{ NODE_ENV: 'production' }, { RENDER: 'true' }]) {
    assert.throws(() => mongoUri(env), /MONGO_URI/);
    assert.throws(() => frontendOrigins(env), /FRONTEND_URL/);
  }
});

test('production accepts only exact HTTPS frontend origins', () => {
  const origins = value => frontendOrigins({ NODE_ENV: 'production', FRONTEND_URL: value });
  assert.deepEqual([...origins('https://one.example.org/, https://two.example.org')],
    ['https://one.example.org', 'https://two.example.org']);
  for (const bad of ['*', 'https://*.example.com', 'http://example.com', 'https://example.com/path', 'https://localhost']) {
    assert.throws(() => origins(bad), /FRONTEND_URL/);
  }
});

test('JWT signing requires a configured key and issues an expiring session', t => {
  const previous = process.env.JWT_SECRET;
  t.after(() => {
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  });
  delete process.env.JWT_SECRET;
  assert.throws(getJwtSecret, /JWT_SECRET/);
  process.env.JWT_SECRET = 'short';
  assert.throws(getJwtSecret, /JWT_SECRET/);
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  const claims = verifyToken(generateToken('test-user'));
  assert.equal(claims.id, 'test-user');
  assert.equal(claims.exp - claims.iat, 30 * 24 * 60 * 60);
});
