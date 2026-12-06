'use strict';
const express = require('express');
const { createBookingController } = require('../controllers/bookingController');

function createBookingRouter(store) {
  const router = express.Router();
  const controller = createBookingController(store);
  router.get('/rooms', controller.rooms);
  router.get('/availability', controller.availability);
  router.post('/bookings', controller.submit);
  return { router, controller };
}

module.exports = { createBookingRouter };
