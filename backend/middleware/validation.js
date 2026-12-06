'use strict';

// Server-side rules are independent of the browser. Never trust submitted inputs.
const ROOMS = Object.freeze([
  { name: 'Room 1', description: 'Quiet study - small group' },
  { name: 'Room 2', description: 'Quiet study - small group' },
  { name: 'Room 3', description: 'Collaboration - medium group' },
  { name: 'Room 4', description: 'Meeting space - medium group' },
  { name: 'Room 5', description: 'Media / presentation - medium group' }
]);
const TIME_ZONE = 'America/Chicago';

function houstonClock(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(now);
  const read = type => parts.find(part => part.type === type).value;
  return {
    date: `${read('year')}-${read('month')}-${read('day')}`,
    time: `${read('hour')}:${read('minute')}`
  };
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

function validTime(value) {
  if (typeof value !== 'string' || !/^\d{2}:\d{2}$/.test(value)) return false;
  const [hour, minute] = value.split(':').map(Number);
  return hour >= 0 && hour < 24 && minute >= 0 && minute < 60;
}

function validateSlot(input, now = new Date()) {
  const errors = {};
  const slot = {
    room: typeof input?.room === 'string' ? input.room.trim() : '',
    date: typeof input?.date === 'string' ? input.date.trim() : '',
    startTime: typeof input?.startTime === 'string' ? input.startTime.trim() : '',
    endTime: typeof input?.endTime === 'string' ? input.endTime.trim() : ''
  };
  const today = houstonClock(now);

  if (!ROOMS.some(room => room.name === slot.room)) errors.room = 'Choose one of the five listed rooms.';
  if (!validDate(slot.date)) errors.date = 'Choose a valid date (YYYY-MM-DD).';
  else if (slot.date < today.date) errors.date = 'The booking date cannot be in the past.';
  if (!validTime(slot.startTime)) errors.startTime = 'Choose a valid start time (HH:MM).';
  if (!validTime(slot.endTime)) errors.endTime = 'Choose a valid end time (HH:MM).';
  if (validTime(slot.startTime) && validTime(slot.endTime) && slot.endTime <= slot.startTime) {
    errors.endTime = 'End time must be later than start time.';
  }
  if (slot.date === today.date && validTime(slot.startTime) && slot.startTime <= today.time) {
    errors.startTime = 'Start time must be later than the current time in Houston.';
  }
  return { slot, errors };
}

function validateBooking(input, now = new Date()) {
  const { slot, errors } = validateSlot(input, now);
  const fullName = typeof input?.fullName === 'string' ? input.fullName.trim() : '';
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  const purpose = typeof input?.purpose === 'string' ? input.purpose.trim() : '';
  const groupSize = input?.groupSize === undefined || input?.groupSize === null ? '' : input.groupSize;

  if (fullName.length < 2 || fullName.length > 80) errors.fullName = 'Name must contain 2 to 80 characters.';
  if (email.length > 120 || !/^[^\s@]+@(?:cougarnet\.)?uh\.edu$/i.test(email)) {
    errors.email = 'Use a valid @cougarnet.uh.edu or @uh.edu address.';
  }
  if (typeof input?.purpose !== 'undefined' && typeof input.purpose !== 'string') errors.purpose = 'Purpose must be text.';
  else if (purpose.length > 120) errors.purpose = 'Purpose must be 120 characters or fewer.';
  if (groupSize !== '') {
    const sizeString = String(groupSize);
    if (!/^\d+$/.test(sizeString) || !Number.isSafeInteger(Number(sizeString)) || Number(sizeString) < 1 || Number(sizeString) > 99) {
      errors.groupSize = 'Group size must be a whole number between 1 and 99.';
    }
  }
  return {
    booking: {
      ...slot, fullName, email,
      groupSize: groupSize === '' ? null : Number(groupSize), purpose
    }, errors
  };
}

module.exports = { ROOMS, TIME_ZONE, houstonClock, validateSlot, validateBooking };
