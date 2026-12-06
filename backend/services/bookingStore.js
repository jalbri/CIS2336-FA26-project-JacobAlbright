'use strict';
const { randomUUID } = require('node:crypto');

// Single-process in-memory bookings. Data is deliberately reset on restart.
// Half-open intervals mean 10:00-11:00 and 11:00-12:00 do not conflict.
function createBookingStore() {
  const bookings = [];

  function isAvailable(slot) {
    return !bookings.some(existing =>
      existing.room === slot.room &&
      existing.date === slot.date &&
      slot.startTime < existing.endTime &&
      slot.endTime > existing.startTime
    );
  }

  function reserve(booking) {
    // Availability check and insertion run synchronously in one Node.js process.
    if (!isAvailable(booking)) return null;
    const record = { ...booking, id: randomUUID(), createdAt: new Date().toISOString() };
    bookings.push(record);
    return record;
  }

  function getById(id) {
    return bookings.find(booking => booking.id === id) || null;
  }

  return { isAvailable, reserve, getById };
}

module.exports = { createBookingStore };
