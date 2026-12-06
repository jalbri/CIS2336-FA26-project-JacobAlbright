'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

// Run end-to-end HTTP tests after `npm install` makes Express available.
let createApp;
try { ({ createApp } = require('../backend/app')); } catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error;
}

const bookingDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000));
const booking = { room: 'Room 1', date: bookingDate, startTime: '10:00', endTime: '11:00',
  fullName: 'Test Student', email: 'test@cougarnet.uh.edu', groupSize: '2', purpose: 'Group study' };

test('Express website and booking endpoints (requires npm install)', { skip: !createApp && 'Express not installed in this environment' }, async () => {
  const server = createApp().listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const read = async (route, init) => {
    const response = await fetch(`${base}${route}`, init);
    const body = await response.json();
    return { response, body };
  };
  try {
    const index = await fetch(base);
    assert.equal(index.status, 200);
    assert.match(await index.text(), /UH Sugar Land/);
    for (const asset of ['/FAQ.html', '/roombooking.html', '/reference.html', '/styles.css', '/script.js', '/assets/favicon.svg']) {
      const response = await fetch(base + asset);
      assert.equal(response.status, 200, `${asset} should be served by Express`);
    }
    const rooms = await read('/api/rooms');
    assert.equal(rooms.body.rooms.length, 5);
    const query = new URLSearchParams({ room: booking.room, date: booking.date,
      startTime: booking.startTime, endTime: booking.endTime });
    assert.equal((await read('/api/availability?' + query)).body.available, true);
    const invalidQuery = await read('/api/availability?room=Room%209&date=bad&startTime=10:00&endTime=11:00');
    assert.equal(invalidQuery.response.status, 400);
    assert.ok(invalidQuery.body.errors.room);
    const invalid = await read('/api/bookings', { method: 'POST',
      headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...booking, email: 'invalid@gmail.com' }) });
    assert.equal(invalid.response.status, 422);
    assert.ok(invalid.body.errors.email);
    const created = await read('/api/bookings', { method: 'POST',
      headers: { 'content-type': 'application/json' }, body: JSON.stringify(booking) });
    assert.equal(created.response.status, 201);
    assert.equal(created.body.status, 'confirmed');
    const confirmationPage = await fetch(base + created.body.confirmationUrl);
    assert.equal(confirmationPage.status, 200);
    assert.match(await confirmationPage.text(), /Demo.*[Cc]onfirmed|booked in the demo/);
    assert.equal((await read('/api/availability?' + query)).body.available, false);
    const conflicting = await read('/api/bookings', { method: 'POST',
      headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...booking, startTime: '10:30', endTime: '11:30' }) });
    assert.equal(conflicting.response.status, 409);
    assert.equal(conflicting.body.status, 'declined');
    const adjacent = await read('/api/bookings', { method: 'POST',
      headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...booking, startTime: '11:00', endTime: '12:00' }) });
    assert.equal(adjacent.response.status, 201);
    const differentRoom = await read('/api/bookings', { method: 'POST',
      headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...booking, room: 'Room 2' }) });
    assert.equal(differentRoom.response.status, 201);
    const declinePage = await fetch(base + '/booking/declined?reason=conflict');
    assert.equal(declinePage.status, 200);
    assert.match(await declinePage.text(), /Booking request declined/);
    const nativeForm = await fetch(base + '/api/bookings', {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', Accept: 'text/html' },
      body: new URLSearchParams({ ...booking, room: 'Room 3' }), redirect: 'manual'
    });
    assert.equal(nativeForm.status, 303);
    assert.match(nativeForm.headers.get('location'), /^\/booking\/confirmation\//);
    const badJson = await fetch(base + '/api/bookings', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{broken'
    });
    assert.equal(badJson.status, 400);
    const missingPage = await fetch(base + '/booking/confirmation/not-a-real-id');
    assert.equal(missingPage.status, 404);
    const missingRoute = await read('/api/not-an-endpoint');
    assert.equal(missingRoute.response.status, 404);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
