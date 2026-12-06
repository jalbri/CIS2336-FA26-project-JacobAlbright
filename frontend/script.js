/*
  UH Sugar Land Student Center — CIS 2336 front-end JavaScript.
  Handles mobile navigation, accessible FAQ accordions, form validation,
  GET availability checks, and POST requests to the Express demo backend.
*/
'use strict';

// Shared mobile navigation on each page.
function initializeNavigation() {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#primary-navigation');
  if (!toggle || !nav) return;

  function closeMenu() {
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation menu');
  }
  toggle.addEventListener('click', () => {
    const isOpen = toggle.getAttribute('aria-expanded') === 'true';
    if (isOpen) {
      closeMenu();
    } else {
      nav.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Close navigation menu');
    }
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      closeMenu();
      toggle.focus();
    }
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 780) closeMenu();
  });
}

// The FAQ uses real buttons and aria-expanded/hidden to support keyboard access.
function initializeFaq() {
  const buttons = [...document.querySelectorAll('.faq-question')];
  buttons.forEach(button => {
    button.addEventListener('click', () => {
      const wasOpen = button.getAttribute('aria-expanded') === 'true';
      buttons.forEach(other => {
        const panel = document.getElementById(other.getAttribute('aria-controls'));
        other.setAttribute('aria-expanded', 'false');
        if (panel) panel.hidden = true;
      });
      if (!wasOpen) {
        button.setAttribute('aria-expanded', 'true');
        const panel = document.getElementById(button.getAttribute('aria-controls'));
        if (panel) panel.hidden = false;
      }
    });
  });
}

function houstonNow() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date());
  const value = type => parts.find(part => part.type === type).value;
  return { date: `${value('year')}-${value('month')}-${value('day')}`, time: `${value('hour')}:${value('minute')}` };
}

function todayLocalDate() {
  return houstonNow().date;
}

function validDateString(dateString) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return false;
  const [y, m, d] = dateString.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  return parsed.getFullYear() === y && parsed.getMonth() === m - 1 && parsed.getDate() === d;
}

function validTimeString(timeString) {
  if (!/^\d{2}:\d{2}$/.test(timeString)) return false;
  const [h, m] = timeString.split(':').map(Number);
  return h >= 0 && h < 24 && m >= 0 && m < 60;
}

function initializeBooking() {
  const form = document.getElementById('booking-form');
  if (!form) return;
  const dateInput = document.getElementById('booking-date');
  const result = document.getElementById('booking-result');
  const submitButton = form.querySelector('button[type="submit"]');
  const availabilityButton = document.getElementById('check-availability');
  const fields = {
    fullName: document.getElementById('full-name'),
    email: document.getElementById('uh-email'),
    date: dateInput,
    startTime: document.getElementById('start-time'),
    endTime: document.getElementById('end-time'),
    groupSize: document.getElementById('group-size'),
    purpose: document.getElementById('purpose')
  };
  const errors = {
    room: document.getElementById('room-error'),
    fullName: document.getElementById('name-error'),
    email: document.getElementById('email-error'),
    date: document.getElementById('date-error'),
    startTime: document.getElementById('start-error'),
    endTime: document.getElementById('end-error'),
    groupSize: document.getElementById('group-error'),
    purpose: document.getElementById('purpose-error')
  };
  let busy = false;
  let editVersion = 0;
  dateInput.min = todayLocalDate();

  function setError(key, message) {
    if (!errors[key]) return;
    errors[key].textContent = message || '';
    const elements = key === 'room' ? form.querySelectorAll('input[name="room"]') : [fields[key]];
    elements.forEach(element => {
      if (!element) return;
      if (message) element.setAttribute('aria-invalid', 'true');
      else element.removeAttribute('aria-invalid');
    });
  }

  function clearResult() {
    result.hidden = true;
    result.classList.remove('result-available', 'result-unavailable', 'result-confirmed', 'result-error');
    result.replaceChildren();
  }

  function displayResult(kind, title, description, slot, link) {
    clearResult();
    result.classList.add(`result-${kind}`);
    const heading = document.createElement('h3');
    heading.textContent = title;
    const message = document.createElement('p');
    message.textContent = description;
    result.append(heading, message);
    if (slot) {
      const summary = document.createElement('dl');
      for (const [label, value] of [
        ['Room', slot.room], ['Date', slot.date], ['Time (Houston)', `${slot.startTime}–${slot.endTime}`]
      ]) {
        const container = document.createElement('div');
        const term = document.createElement('dt');
        term.textContent = label;
        const detail = document.createElement('dd');
        detail.textContent = value;
        container.append(term, detail);
        summary.append(container);
      }
      result.append(summary);
    }
    if (link && /^\/booking\/confirmation\/[0-9a-f-]{36}$/.test(link)) {
      const detailsLink = document.createElement('a');
      detailsLink.className = 'button button-primary result-link';
      detailsLink.href = link;
      detailsLink.textContent = 'View confirmation page';
      result.append(detailsLink);
    }
    result.hidden = false;
    result.focus();
  }

  function getSlot() {
    return {
      room: form.querySelector('input[name="room"]:checked')?.value || '',
      date: fields.date.value,
      startTime: fields.startTime.value,
      endTime: fields.endTime.value
    };
  }

  // Re-check slot fields even for a standalone GET availability request.
  function validateSlot() {
    Object.keys(errors).forEach(key => setError(key, ''));
    const slot = getSlot();
    const now = houstonNow();
    if (!slot.room) setError('room', 'Choose one room before continuing.');
    if (!slot.date || !validDateString(slot.date) || slot.date < now.date) {
      setError('date', 'Choose a valid date that is today or later.');
    }
    if (!validTimeString(slot.startTime)) setError('startTime', 'Choose a valid start time.');
    if (!validTimeString(slot.endTime)) setError('endTime', 'Choose a valid end time.');
    else if (validTimeString(slot.startTime) && slot.endTime <= slot.startTime) {
      setError('endTime', 'End time must be later than start time.');
    }
    if (slot.date === now.date && validTimeString(slot.startTime) && slot.startTime <= now.time) {
      setError('startTime', 'Choose a start time later than the current time in Houston.');
    }
    return Object.values(errors).some(node => node.textContent) ? null : slot;
  }

  function validateSubmission() {
    const slot = validateSlot();
    if (!slot) return null;
    const fullName = fields.fullName.value.trim();
    const email = fields.email.value.trim();
    const groupSize = fields.groupSize.value.trim();
    const purpose = fields.purpose.value.trim();
    if (fullName.length < 2 || fullName.length > 80) setError('fullName', 'Enter your name (2–80 characters).');
    if (!email || !fields.email.validity.valid || email.length > 120 ||
        !/^[^\s@]+@(?:cougarnet\.)?uh\.edu$/i.test(email)) {
      setError('email', 'Use a valid @cougarnet.uh.edu or @uh.edu address.');
    }
    if (groupSize && (!/^\d+$/.test(groupSize) || Number(groupSize) < 1 || Number(groupSize) > 99)) {
      setError('groupSize', 'Enter a whole number between 1 and 99.');
    }
    if (purpose.length > 120) setError('purpose', 'Keep the purpose within 120 characters.');
    return Object.values(errors).some(node => node.textContent) ? null :
      { ...slot, fullName, email, groupSize, purpose };
  }

  function focusFirstError() {
    const key = Object.keys(errors).find(name => errors[name].textContent);
    if (key) (key === 'room' ? form.querySelector('input[name="room"]') : fields[key]).focus();
  }

  function applyServerErrors(serverErrors = {}) {
    for (const [key, message] of Object.entries(serverErrors)) setError(key, message);
    focusFirstError();
  }

  async function request(url, options = {}) {
    const response = await fetch(url, {
      headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}) },
      ...options
    });
    const data = await response.json();
    return { response, data };
  }

  function setBusy(value) {
    busy = value;
    submitButton.disabled = value;
    availabilityButton.disabled = value;
    submitButton.textContent = value ? 'Checking request…' : 'Check & Submit ↗';
    availabilityButton.textContent = value ? 'Checking…' : 'Check availability';
  }

  form.addEventListener('input', event => {
    if (event.target.name && errors[event.target.name]) setError(event.target.name, '');
    editVersion++;
    clearResult();
  });
  form.addEventListener('change', event => {
    if (event.target.name && errors[event.target.name]) setError(event.target.name, '');
    editVersion++;
    clearResult();
  });

  availabilityButton.addEventListener('click', async () => {
    if (busy) return;
    clearResult();
    const slot = validateSlot();
    if (!slot) return focusFirstError();
    const version = editVersion;
    setBusy(true);
    try {
      const { response, data } = await request(`/api/availability?${new URLSearchParams(slot)}`);
      if (editVersion !== version) return;
      if (!response.ok) {
        applyServerErrors(data.errors);
        displayResult('error', 'Could not check availability', data.message || 'Check the entered details.');
      } else if (data.available) {
        displayResult('available', 'Room available right now', data.message, slot);
      } else {
        displayResult('unavailable', 'Room not available', data.message, slot);
      }
    } catch (_error) {
      if (editVersion === version) displayResult('error', 'Cannot connect to the server',
        'Run this website with npm start and open http://localhost:8080.');
    } finally { setBusy(false); }
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    clearResult();
    const booking = validateSubmission();
    if (!booking) return focusFirstError();
    const version = editVersion;
    setBusy(true);
    try {
      const { response, data } = await request('/api/bookings', {
        method: 'POST', body: JSON.stringify(booking)
      });
      if (version !== editVersion) return;
      if (response.status === 201) {
        displayResult('confirmed', 'Demo booking confirmed',
          'Your request was saved to the running demo server. This is not a real UH reservation. ' +
          'The booking will be lost when the server restarts.', data.booking, data.confirmationUrl);
      } else if (response.status === 409) {
        displayResult('unavailable', 'Booking declined', data.message, booking);
      } else {
        applyServerErrors(data.errors);
        displayResult('error', 'Request could not be completed', data.message || 'Please check the form.');
      }
    } catch (_error) {
      if (editVersion === version) displayResult('error', 'Cannot connect to the server',
        'Open the site through npm start at http://localhost:8080. No booking was confirmed.');
    } finally { setBusy(false); }
  });
}

document.querySelectorAll('[data-year]').forEach(element => {
  element.textContent = String(new Date().getFullYear());
});
initializeNavigation();
initializeFaq();
initializeBooking();
