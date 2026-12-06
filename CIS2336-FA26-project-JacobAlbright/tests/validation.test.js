'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateSlot, validateBooking, houstonClock, ROOMS } = require('../backend/middleware/validation');
const { createBookingStore } = require('../backend/services/bookingStore');
const { resultPage } = require('../backend/views/resultPage');
const { createBookingController } = require('../backend/controllers/bookingController');

const now = new Date('2026-12-03T17:30:00.000Z'); // 11:30 AM Houston time
const slot = { room: 'Room 1', date: '2026-12-04', startTime: '10:00', endTime: '11:00' };
const booking = { ...slot, fullName: 'Test Student', email: 'test@cougarnet.uh.edu', groupSize: '3', purpose: 'Study' };

test('all five planned rooms are present', () => {
  assert.deepEqual(ROOMS.map(room => room.name), ['Room 1', 'Room 2', 'Room 3', 'Room 4', 'Room 5']);
});

test('Houston timezone is used instead of server-local time', () => {
  assert.deepEqual(houstonClock(now), { date: '2026-12-03', time: '11:30' });
});

test('valid slot and full booking pass', () => {
  assert.deepEqual(validateSlot(slot, now).errors, {});
  assert.deepEqual(validateBooking(booking, now).errors, {});
});

test('invalid fields are reported with specific errors', () => {
  const invalid = validateBooking({ ...booking, room: 'Room 9', email: 'test@gmail.com', fullName: 'A', groupSize: '2.5', purpose: 'x'.repeat(121) }, now);
  assert.ok(invalid.errors.room);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.groupSize);
  assert.ok(invalid.errors.purpose);
});

test('rejects past, invalid calendar dates, bad times and reversed intervals', () => {
  assert.ok(validateSlot({ ...slot, date: '2026-11-01' }, now).errors.date);
  assert.ok(validateSlot({ ...slot, date: '2027-02-30' }, now).errors.date);
  assert.ok(validateSlot({ ...slot, startTime: '25:12' }, now).errors.startTime);
  assert.ok(validateSlot({ ...slot, endTime: '09:59' }, now).errors.endTime);
  assert.ok(validateSlot({ ...slot, date: '2026-12-03', startTime: '11:00' }, now).errors.startTime);
});

test('store declines overlapping intervals for same room on same day', () => {
  const store = createBookingStore();
  assert.ok(store.isAvailable(slot));
  const created = store.reserve(booking);
  assert.ok(created.id);
  assert.ok(store.getById(created.id));
  assert.equal(store.isAvailable(slot), false);
  assert.equal(store.reserve({ ...booking, startTime: '10:30', endTime: '11:30' }), null);
  assert.equal(store.isAvailable({ ...slot, startTime: '11:00', endTime: '12:00' }), true);
  assert.equal(store.isAvailable({ ...slot, room: 'Room 2' }), true);
  assert.equal(store.isAvailable({ ...slot, date: '2026-12-05' }), true);
});

test('result pages escape user-controlled values', () => {
  const html = resultPage({ kind: 'confirmed', title: 'Confirmed', explanation: 'Test', booking: { ...booking, id: '<script>alert(1)</script>' } });
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
});

test('controller GET and POST can be exercised independent of Express', () => {
  const store = createBookingStore();
  const controller = createBookingController(store);
  function mockResponse() {
    return {
      code: 200, payload: undefined,
      status(code) { this.code = code; return this; },
      json(payload) { this.payload = payload; return this; },
      location(url) { this.locationValue = url; return this; },
      send(value) { this.payload = value; return this; },
      redirect(code, value) { this.code = code; this.locationValue = value; return this; }
    };
  }
  const req = { body: booking, get: () => 'application/json' };
  // Controller uses the actual current date; use far-future date for this unit test.
  const futureBooking = { ...booking, date: '2099-07-08' };
  req.body = futureBooking;
  let response = mockResponse();
  controller.submit(req, response);
  assert.equal(response.code, 201);
  assert.equal(response.payload.status, 'confirmed');
  assert.match(response.payload.confirmationUrl, /^\/booking\/confirmation\//);
  response = mockResponse();
  controller.submit(req, response);
  assert.equal(response.code, 409);
  response = mockResponse();
  controller.availability({ query: { ...futureBooking } }, response);
  assert.equal(response.payload.available, false);
});
