const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const mongoose = require('mongoose');

// Never use the application's database or secrets for destructive test operations.
const port = Number(process.env.ESTATEHUB_TEST_PORT || 27017);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
const dbName = 'estatehub_test_' + randomUUID().replaceAll('-', '');
const origin = 'https://estatehub.example.org';
Object.assign(process.env, {
  NODE_ENV: 'production',
  FRONTEND_URL: origin,
  JWT_SECRET: randomBytes(48).toString('hex'),
  MONGO_URI: `mongodb://127.0.0.1:${port}/${dbName}`,
  SEED_DEMO_DATA: 'true'
});
const { startServer } = require('../server');
const User = require('../models/User');

test('real API with an isolated local MongoDB database', async t => {
  let server;
  t.after(async () => {
    if (server) await new Promise(resolve => server.close(resolve));
    try {
      if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName &&
          mongoose.connection.host === '127.0.0.1') {
        await mongoose.connection.dropDatabase();
      }
    } finally {
      await mongoose.disconnect();
    }
  });
  server = await startServer(0, '127.0.0.1');
  const base = 'http://127.0.0.1:' + server.address().port;
  async function request(method, path, { token, body, status = 200 } = {}) {
    const headers = { Origin: origin };
    if (body) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    const response = await fetch(base + '/api' + path, {
      method, headers, body: JSON.stringify(body), signal: AbortSignal.timeout(15000)
    });
    assert.equal(response.status, status, method + ' ' + path + ' returned ' + response.status);
    assert.equal(response.headers.get('access-control-allow-origin'), origin);
    return response.json();
  }

  await t.test('readiness, allowed preflight, blocked origin and no production seeding', async () => {
    const health = await fetch(base + '/health');
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true });
    const preflight = await fetch(base + '/api/properties', {
      method: 'OPTIONS',
      headers: { Origin: origin, 'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type,authorization' }
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), origin);
    assert.match(preflight.headers.get('access-control-allow-headers'), /authorization/i);
    const blocked = await fetch(base + '/api/properties', { headers: { Origin: 'https://other.example.org' } });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.headers.has('access-control-allow-origin'), false);
    assert.equal(await User.countDocuments(), 0);
    assert.equal((await request('GET', '/properties')).totalCount, 0);
  });

  const signup = async name => {
    const email = name + '@example.invalid';
    const password = randomUUID();
    const { user, token } = await request('POST', '/auth/register', {
      body: { name, email, password, phone: '9876543210' }, status: 201
    });
    assert.ok(token && user._id);
    assert.ok(!('password' in user));
    const profile = await request('GET', '/auth/profile', { token });
    assert.equal(profile._id, user._id);
    assert.ok(!('password' in profile));
    const login = await request('POST', '/auth/login', { body: { email, password } });
    assert.equal(login.user._id, user._id);
    assert.ok(login.token);
    return login.token;
  };
  const seller = await signup('seller');
  const buyer = await signup('buyer');
  await t.test('registration, login and dashboard API responses', async () => {
    await request('GET', '/auth/profile', { status: 401 });
    for (const path of ['/favorites', '/inquiries/my', '/inquiries/received']) {
      assert.deepEqual(await request('GET', path, { token: seller }), []);
    }
    assert.deepEqual((await request('GET', '/properties/mine', { token: seller })).properties, []);
  });

  const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const images = [pixel, 'https://example.org/photo.jpg'];
  const listing = { title: 'Test room', city: 'Pune', location: 'Baner', propertyType: 'Room',
    purpose: 'Rent', bedrooms: 1, bathrooms: 1, price: 12000, area: 200, description: 'Temporary listing', images };
  const { _id: id } = await request('POST', '/properties', { token: seller, body: listing, status: 201 });
  const path = '/properties/' + id;
  await t.test('create, read, filter, edit, availability and image validation', async () => {
    assert.deepEqual((await request('GET', path)).images, images);
    const results = await request('GET', '/properties?propertyType=Room&search=pune&purpose=Rent');
    assert.equal(results.totalCount, 1);
    assert.deepEqual(results.properties[0].images, [pixel]);
    const update = await request('PUT', path, {
      token: seller, body: { price: 15000, isAvailable: false, images: [...images].reverse() }
    });
    assert.equal(update.price, 15000);
    assert.equal((await request('GET', '/properties')).totalCount, 0);
    assert.deepEqual((await request('GET', path)).images, [...images].reverse());
    await request('PUT', path, { token: seller, body: { isAvailable: true } });
    for (const invalid of [Array(6).fill(pixel), ['not an image'], ['data:image/png;base64,invalid']]) {
      await request('PUT', path, { token: seller, body: { images: invalid }, status: 400 });
    }
  });
  const favorite = '/favorites/' + id;
  await t.test('favorite, list, remove and save again', async () => {
    await request('POST', favorite, { token: buyer, status: 201 });
    const saved = await request('GET', '/favorites', { token: buyer });
    assert.equal(saved[0].property._id, id);
    await request('DELETE', favorite, { token: buyer });
    assert.deepEqual(await request('GET', '/favorites', { token: buyer }), []);
    await request('POST', favorite, { token: buyer, status: 201 });
  });
  await t.test('inquiry, seller reply, buyer conversation and status', async () => {
    const inquiry = await request('POST', '/inquiries', {
      token: buyer, status: 201, body: { propertyId: id, message: 'Available?' }
    });
    const received = await request('GET', '/inquiries/received', { token: seller });
    assert.equal(received[0]._id, inquiry._id);
    const conversation = '/inquiries/' + inquiry._id;
    const reply = await request('POST', conversation + '/replies', { token: seller, body: { message: 'Yes' } });
    assert.equal(reply.status, 'Contacted');
    assert.equal((await request('GET', '/inquiries/my', { token: buyer }))[0].replies[0].message, 'Yes');
    const closed = await request('PUT', conversation, { token: seller, body: { status: 'Closed' } });
    assert.equal(closed.status, 'Closed');
  });
  await t.test('deletion clears favorites and retains the inquiry snapshot', async () => {
    await request('DELETE', path, { token: seller });
    await request('GET', path, { status: 404 });
    assert.deepEqual(await request('GET', '/favorites', { token: buyer }), []);
    const [inquiry] = await request('GET', '/inquiries/my', { token: buyer });
    assert.equal(inquiry.property, null);
    assert.equal(inquiry.propertySnapshot.title, listing.title);
  });
});
