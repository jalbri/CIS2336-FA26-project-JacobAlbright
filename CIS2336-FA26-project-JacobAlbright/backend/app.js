'use strict';
const express = require('express');
const path = require('node:path');
const { createBookingRouter } = require('./routes/bookingRoutes');
const { createBookingStore } = require('./services/bookingStore');

const frontendPath = path.join(__dirname, '..', 'frontend');

function createApp({ bookingStore = createBookingStore() } = {}) {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  });

  // Parse JSON requests from script.js and URL-encoded native HTML forms.
  app.use(express.json({ limit: '20kb' }));
  app.use(express.urlencoded({ extended: false, limit: '20kb' }));

  const { router, controller } = createBookingRouter(bookingStore);
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, router);

  // GET confirmation / decline pages are rendered on the server.
  app.get('/booking/confirmation/:id', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, controller.confirmation);
  app.get('/booking/declined', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, controller.declined);

  // Serve the original HTML, CSS, JS, and images from the root URL.
  app.use(express.static(frontendPath, { index: 'index.html' }));

  app.use((_req, res) => res.status(404).json({ status: 'error', message: 'Page or API route not found.' }));
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ status: 'error', message: 'Invalid JSON request body.' });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ status: 'error', message: 'Request body is too large.' });
    }
    console.error('Server error:', err);
    return res.status(500).json({ status: 'error', message: 'Unexpected server error. Try again.' });
  });
  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 8080;
  createApp().listen(port, () => {
    console.log(`UH Sugar Land Student Center demo is running at http://localhost:${port}`);
  });
}

module.exports = { createApp };
