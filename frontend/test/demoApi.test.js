import test from 'node:test';
import assert from 'node:assert/strict';
import demoApi from '../src/services/demoApi.js';

test('rooms can be found by city, rent and budget and opened by ID', async () => {
  const { data } = await demoApi.get('/properties?propertyType=Room&purpose=Rent&search=delhi&maxPrice=16000');
  assert.equal(data.totalCount, 1);
  const room = data.properties[0];
  assert.equal(room.propertyType, 'Room');
  assert.equal(room.city, 'New Delhi');
  assert.deepEqual((await demoApi.get('/properties/' + room._id)).data, room);
  await assert.rejects(demoApi.get('/properties/missing'), { response: { status: 404 } });
});

test('search respects availability, price order, and page size', async () => {
  const { data: visible } = await demoApi.get('/properties');
  assert.ok(visible.properties.every(item => item.isAvailable));
  const { data: all } = await demoApi.get('/properties?availableOnly=false&sort=price-low-high&limit=100');
  assert.ok(all.properties.some(item => !item.isAvailable));
  const prices = all.properties.map(item => item.price);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  const { data: second } = await demoApi.get('/properties?availableOnly=false&sort=price-low-high&page=2&limit=3');
  assert.deepEqual(second.properties, all.properties.slice(3, 6));
});
