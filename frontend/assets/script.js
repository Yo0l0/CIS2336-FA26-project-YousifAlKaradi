(() => {
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('#primary-nav');
  if (menuButton && navigation) {
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!open));
      navigation.classList.toggle('is-open', !open);
    });
  }

  const form = document.querySelector('#booking-form');
  if (!form) return;
  const campusDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  form.elements.date.min = campusDate.format();
  const status = document.querySelector('#form-status');
  const checkButton = document.querySelector('#check-availability');
  const submitButton = form.querySelector('[type="submit"]');

  function showStatus(message, failed = false) {
    status.className = failed ? 'form-status error' : 'form-status';
    status.textContent = message;
  }

  function validateTimeOrder() {
    if (form.elements.endTime.value > form.elements.startTime.value) return true;
    showStatus('The end time must be later than the start time.', true);
    form.elements.endTime.focus();
    return false;
  }

  async function sendRequest(url, options) {
    checkButton.disabled = submitButton.disabled = true;
    const isBooking = options?.method === 'POST';
    showStatus(isBooking ? 'Sending your booking…' : 'Checking the requested time…');
    try {
      const response = await fetch(url, options);
      const result = await response.json();
      showStatus(result.message, !response.ok || result.available === false);
      if (response.status === 201) form.reset();
    } catch {
      showStatus(isBooking
        ? 'The server did not return a confirmation. Check availability before retrying.'
        : 'The booking server could not be reached. Try again.', true);
    } finally {
      checkButton.disabled = submitButton.disabled = false;
      status.focus();
    }
  }

  checkButton.addEventListener('click', () => {
    form.elements.date.min = campusDate.format();
    const query = new URLSearchParams();
    for (const name of ['room', 'date', 'startTime', 'endTime']) {
      const field = form.elements[name];
      if (!field.reportValidity()) return;
      query.set(name, field.value);
    }
    if (validateTimeOrder()) sendRequest('/api/availability?' + query);
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (submitButton.disabled) return;
    showStatus('');
    form.elements.date.min = campusDate.format();
    if (!form.reportValidity() || !validateTimeOrder()) return;
    const data = new FormData(form);
    const email = data.get('email');
    if (!/@(cougarnet\.uh\.edu|uh\.edu)$/i.test(email.trim())) {
      status.classList.add('error');
      status.textContent = 'Enter a valid UH email ending in @cougarnet.uh.edu or @uh.edu.';
      form.elements.email.focus();
      return;
    }
    sendRequest('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(data))
    });
  });
})();
