'use strict';

// Render a compact, accessible GET confirmation or decline page.
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);

function resultPage({ kind, title, explanation, booking }) {
  const success = kind === 'confirmed';
  const details = success && booking ? `
    <dl class="result-details">
      <div><dt>Room</dt><dd>${escapeHtml(booking.room)}</dd></div>
      <div><dt>Date</dt><dd>${escapeHtml(booking.date)}</dd></div>
      <div><dt>Time</dt><dd>${escapeHtml(booking.startTime)}–${escapeHtml(booking.endTime)} (Houston time)</dd></div>
      <div><dt>Reference</dt><dd class="reference-id">${escapeHtml(booking.id)}</dd></div>
    </dl>` : '';
  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${escapeHtml(title)} | UH Sugar Land Student Center</title>
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/styles.css"></head>
<body>
<a href="#main" class="skip-link">Skip to main content</a>
<div class="concept-strip"><div class="container">STUDENT-DESIGNED CONCEPT • NOT AN OFFICIAL UH BOOKING SERVICE</div></div>
<header class="site-header"><div class="container nav-shell"><a class="brand" href="/index.html"><span class="brand-mark" aria-hidden="true">UH</span><span class="brand-words"><strong>UH Sugar Land</strong><span>Student Center</span></span></a><nav class="site-nav result-nav" aria-label="Primary navigation"><a href="/index.html">Home</a><a href="/FAQ.html">FAQ</a><a href="/roombooking.html">Book a Room</a><a href="/reference.html">References</a></nav></div></header>
<main class="section result-page" id="main"><div class="container"><article class="result-panel ${success ? 'result-success' : 'result-declined'}" aria-labelledby="result-heading">
<p class="eyebrow red">${success ? 'DEMO REQUEST CONFIRMED' : 'REQUEST NOT COMPLETED'}</p>
<h1 id="result-heading">${escapeHtml(title)}</h1>
<p>${escapeHtml(explanation)}</p>${details}
<div class="button-row"><a class="button button-primary" href="/roombooking.html">${success ? 'Book another room' : 'Try a different time'}</a><a class="button button-outline" href="/index.html">Back to Home</a></div>
<p class="result-disclaimer">Class-project demonstration only. These are not official UH Sugar Land room reservations. In-memory demo bookings are erased when the server restarts.</p>
</article></div></main>
<footer class="site-footer"><div class="container footer-grid"><div><p class="footer-brand">UH Sugar Land <span>Student Center</span></p><p>CIS 2336 student-created concept. Not an official UH reservation system.</p></div><div><h2>Contact</h2><p>Jacob Albright</p><p><a href="mailto:jlalbright@CougarNet.UH.EDU">jlalbright@CougarNet.UH.EDU</a></p></div></div></footer>
</body></html>`;
}

module.exports = { resultPage };
