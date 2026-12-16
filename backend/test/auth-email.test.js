const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const express = require('express');
const auth = require('../routes/auth');
const User = require('../models/User');

test('the user model rejects malformed emails and accepts plus addresses', async () => {
  const user = new User({ name: 'Test', phone: '9876543210', password: 'test-only' });
  for (const email of ['a..b@example.com', 'user@mail', 'user@-example.com', 'user@example..com']) {
    user.email = email;
    await assert.rejects(user.validate(), error => Boolean(error.errors?.email), email);
  }
  user.email = 'First.Last+Tag@example.co.in';
  await user.validate();
  assert.equal(user.email, 'first.last+tag@example.co.in');
});

test('invalid emails and unknown accounts return errors without signing in', async (t) => {
  const lookup = t.mock.method(User, 'findOne', () => ({ select: async () => null }));
  const app = express();
  app.use(express.json());
  app.use('/auth', auth);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');

  const submit = (action, email) => fetch(`http://127.0.0.1:${server.address().port}/auth/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test', phone: '9876543210', email, password: 'test-only' })
  });

  for (const action of ['login', 'register']) {
    const response = await submit(action, 'a..b@example.com');
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { message: 'Please provide a valid email address' });
  }
  assert.equal(lookup.mock.callCount(), 0);

  const response = await submit('login', 'unknown@example.com');
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { message: 'Invalid email or password' });
});
