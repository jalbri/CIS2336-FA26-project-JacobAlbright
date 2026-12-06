'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', 'frontend');
const pages = ['index.html', 'FAQ.html', 'roombooking.html', 'reference.html'];
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

test('all four front-end pages exist and share navigation, stylesheet, and JavaScript', () => {
  for (const page of pages) {
    const html = read(page);
    assert.match(html, /<main\b/i, `${page}: main landmark missing`);
    assert.match(html, /id="primary-navigation"/, `${page}: nav missing`);
    assert.match(html, /href="styles\.css"/, `${page}: stylesheet missing`);
    assert.match(html, /src="script\.js"/, `${page}: JavaScript missing`);
    for (const linkedPage of pages) {
      assert.ok(html.includes(`href="${linkedPage}"`), `${page}: missing navigation to ${linkedPage}`);
    }
  }
});

test('all local file links and image/script/style assets exist', () => {
  for (const page of pages) {
    const html = read(page);
    const references = [...html.matchAll(/(?:href|src)="([^"]+)"/g)];
    for (const [, reference] of references) {
      if (/^(?:https?:|mailto:|tel:|data:|#)/i.test(reference)) continue;
      const clean = reference.split(/[?#]/, 1)[0];
      const target = clean.startsWith('/') ? path.join(root, clean.slice(1)) : path.resolve(root, path.dirname(page), clean);
      assert.ok(target.startsWith(root + path.sep), `${page}: local path escapes frontend: ${reference}`);
      assert.ok(fs.existsSync(target), `${page}: broken local reference: ${reference}`);
    }
  }
});

test('FAQ has exactly five accessible collapsible questions', () => {
  const html = read('FAQ.html');
  assert.equal((html.match(/class="faq-question"/g) || []).length, 5);
  assert.equal((html.match(/aria-expanded="false"/g) || []).length >= 5, true);
  assert.match(read('script.js'), /function initializeFaq\(/);
});

test('booking page contains five rooms, labeled fields, and backend integration hooks', () => {
  const html = read('roombooking.html');
  assert.equal((html.match(/name="room"/g) || []).length, 5);
  assert.match(html, /id="booking-form"[^>]*action="\/api\/bookings"/);
  for (const name of ['fullName', 'email', 'date', 'startTime', 'endTime']) {
    assert.ok(html.includes(`name="${name}"`), `Missing booking field: ${name}`);
  }
  assert.match(html, /id="check-availability"/);
  assert.match(html, /id="booking-result"/);
  const js = read('script.js');
  assert.match(js, /\/api\/availability/);
  assert.match(js, /\/api\/bookings/);
  assert.match(js, /method: 'POST'/);
});
