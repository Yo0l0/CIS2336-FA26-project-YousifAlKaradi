const express = require('express');
const path = require('node:path');

const app = express();
const rooms = [
  'Collaboration Room', 'Study Room', 'Multi-purpose Room',
  'Quiet Study Room', 'Meeting Room'
];
const bookings = Object.fromEntries(rooms.map(room => [room, []]));
const campusDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit'
});

app.use(express.json({ limit: '8kb' }));

function readSlot(input = {}) {
  const { room, date, startTime, endTime } = input;
  if (!rooms.includes(room)) return { error: 'Choose one of the five rooms.' };
  const parsedDate = typeof date === 'string' ? new Date(date) : new Date(NaN);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(+parsedDate) ||
      parsedDate.toISOString().slice(0, 10) !== date || date < campusDate.format()) {
    return { error: 'Choose a valid date today or later in Central Time.' };
  }
  const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if (typeof startTime !== 'string' || typeof endTime !== 'string' ||
      !timePattern.test(startTime) || !timePattern.test(endTime) || endTime <= startTime) {
    return { error: 'Choose valid times with the end time later than the start time.' };
  }
  return { slot: { room, date, startTime, endTime } };
}

function isAvailable({ room, date, startTime, endTime }) {
  return !bookings[room].some(booking =>
    booking.date === date && startTime < booking.endTime && endTime > booking.startTime
  );
}

app.get('/api/availability', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const { slot, error } = readSlot(req.query);
  if (error) return res.status(400).json({ message: error });
  const available = isAvailable(slot);
  res.json({
    available,
    message: available ? 'This time is available.' : 'That room is already booked during that time.'
  });
});

app.post('/api/bookings', (req, res) => {
  const input = req.body || {};
  const { slot, error } = readSlot(input);
  if (error) return res.status(400).json({ message: error });

  const studentName = typeof input.studentName === 'string' ? input.studentName.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim() : '';
  const purpose = typeof input.purpose === 'string' ? input.purpose.trim() : '';
  if (!studentName || studentName.length > 100 || !purpose || purpose.length > 500) {
    return res.status(400).json({ message: 'Enter a student name and purpose within the form limits.' });
  }
  if (email.length > 254 || !/^[^\s@]+@(?:cougarnet\.uh\.edu|uh\.edu)$/i.test(email)) {
    return res.status(400).json({ message: 'Enter a valid UH email address.' });
  }

  if (!isAvailable(slot)) {
    return res.status(409).json({ message: 'That room is already booked during that time. Choose another room or time.' });
  }
  bookings[slot.room].push({ ...slot, studentName, email, purpose });
  res.status(201).json({
    message: `Confirmed for ${slot.room} on ${slot.date}, ${slot.startTime}–${slot.endTime} Central Time.`
  });
});

app.use('/api', (req, res) => res.status(404).json({ message: 'API route not found.' }));
app.use(express.static(path.join(__dirname, '../frontend')));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.status === 400) return res.status(400).json({ message: 'Send valid JSON.' });
  if (error.status === 413) return res.status(413).json({ message: 'The booking request is too large.' });
  console.error(error);
  res.status(500).json({ message: 'The server could not process the request.' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Student Center running at http://localhost:${port}`));
