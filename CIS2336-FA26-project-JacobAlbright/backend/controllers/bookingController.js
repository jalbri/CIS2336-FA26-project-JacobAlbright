'use strict';
const { ROOMS, validateSlot, validateBooking } = require('../middleware/validation');
const { resultPage } = require('../views/resultPage');

const wantsHtml = req => (req.get('accept') || '').includes('text/html') &&
  !(req.get('accept') || '').includes('application/json');

function createBookingController(store) {
  return {
    rooms(_req, res) {
      res.json({ rooms: ROOMS });
    },

    availability(req, res) {
      const { slot, errors } = validateSlot(req.query);
      if (Object.keys(errors).length) {
        return res.status(400).json({ status: 'error', message: 'Fix the availability search fields.', errors });
      }
      const available = store.isAvailable(slot);
      res.json({ ...slot, available, message: available
        ? 'This room is available for the requested time (subject to another request arriving first).'
        : 'This room is already booked during some or all of that time.' });
    },

    submit(req, res) {
      const { booking, errors } = validateBooking(req.body);
      if (Object.keys(errors).length) {
        if (wantsHtml(req)) return res.redirect(303, '/booking/declined?reason=invalid');
        return res.status(422).json({ status: 'error', message: 'Please correct the form fields.', errors });
      }
      const record = store.reserve(booking);
      if (!record) {
        if (wantsHtml(req)) return res.redirect(303, '/booking/declined?reason=conflict');
        return res.status(409).json({
          status: 'declined', message: 'That room is unavailable at the selected time. Choose another room or time.',
          declineUrl: '/booking/declined?reason=conflict'
        });
      }
      const confirmationUrl = `/booking/confirmation/${record.id}`;
      if (wantsHtml(req)) return res.redirect(303, confirmationUrl);
      res.status(201).location(confirmationUrl).json({
        status: 'confirmed', message: 'Your demo room request is confirmed.',
        booking: { id: record.id, room: record.room, date: record.date, startTime: record.startTime, endTime: record.endTime },
        confirmationUrl
      });
    },

    confirmation(req, res) {
      const record = store.getById(req.params.id);
      if (!record) return res.status(404).send(resultPage({
        kind: 'declined', title: 'Confirmation not found',
        explanation: 'There is no active demo booking for this reference. Restarting the server clears all bookings.'
      }));
      res.send(resultPage({
        kind: 'confirmed', title: 'Your room is booked in the demo!',
        explanation: 'This request has been saved to the running demonstration server. It is not an official university reservation.',
        booking: record
      }));
    },

    declined(req, res) {
      const messages = {
        conflict: 'The room is already booked for some or all of that time. Try a different time or select another room.',
        invalid: 'One or more submitted fields were invalid. Go back to the form and check all required details.',
        other: 'The request could not be completed. Please return to the booking form and try again.'
      };
      const reason = Object.hasOwn(messages, req.query.reason) ? req.query.reason : 'other';
      res.send(resultPage({ kind: 'declined', title: 'Booking request declined', explanation: messages[reason] }));
    }
  };
}

module.exports = { createBookingController };
