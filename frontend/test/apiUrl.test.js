import assert from 'node:assert/strict';
import test from 'node:test';
import { productionApiUrl } from '../config/apiUrl.js';

test('Vercel API URL has exactly one /api suffix', () => {
  const origin = 'https://api.example.org';
  for (const suffix of ['', '/', '/api', '/api/']) {
    assert.equal(productionApiUrl(origin + suffix), origin + '/api');
  }
});

test('invalid production API settings fail before bundling', () => {
  for (const value of [undefined, '/api', 'http://api.example.org', 'https://localhost/api',
    'https://127.0.0.1', 'https://api.example.org/api/api', 'https://api.example.org/api?test=1']) {
    assert.throws(() => productionApiUrl(value), /VITE_API_URL/);
  }
});
