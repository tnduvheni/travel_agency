const menuButton = document.querySelector('.menu-toggle');
const mobileNav = document.querySelector('.mobile-nav');
const setMenu = open => {
  mobileNav?.classList.toggle('open', open);
  menuButton?.setAttribute('aria-expanded', String(open));
  menuButton?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.body.style.overflow = open ? 'hidden' : '';
};

menuButton?.addEventListener('click', () => {
  setMenu(!mobileNav.classList.contains('open'));
});
mobileNav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));

// Close nav on outside tap
document.addEventListener('click', e => {
  if (!mobileNav?.classList.contains('open')) return;
  if (mobileNav.contains(e.target) || menuButton?.contains(e.target)) return;
  setMenu(false);
});

// Close nav with Escape, or when rotating/resizing to desktop layout
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') setMenu(false);
});
window.addEventListener('resize', () => {
  if (window.innerWidth > 760 && mobileNav?.classList.contains('open')) setMenu(false);
});

document.querySelector('.search-toggle')?.addEventListener('click', () => {
  document.querySelector('#destination')?.focus();
  document.querySelector('#destination')?.scrollIntoView({behavior:'smooth', block:'center'});
});

const checkin = document.querySelector('#checkin');
const checkout = document.querySelector('#checkout');
const today = new Date();
const localISO = d => new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10);
if (checkin) checkin.min = localISO(today);
if (checkout) checkout.min = localISO(today);

// Set min dates for flight date inputs too
const departDate = document.querySelector('#depart-date');
const returnDate = document.querySelector('#return-date');
if (departDate) departDate.min = localISO(today);
if (returnDate) returnDate.min = localISO(today);

// Show the "Select date" placeholder only while a date input is empty.
document.querySelectorAll('.date-wrap').forEach(wrap => {
  const input = wrap.querySelector('input[type=date]');
  if (!input) return;
  const sync = () => wrap.classList.toggle('has-value', Boolean(input.value));
  sync();
  input.addEventListener('input', sync);
  input.addEventListener('change', sync);
});

checkin?.addEventListener('change', () => {
  if (!checkin.value) return;
  const next = new Date(`${checkin.value}T12:00:00`);
  next.setDate(next.getDate()+1);
  checkout.min = localISO(next);
  if (checkout.value && checkout.value <= checkin.value) {
    checkout.value = '';
    checkout.dispatchEvent(new Event('change'));
  }
});

departDate?.addEventListener('change', () => {
  if (!departDate.value) return;
  const next = new Date(`${departDate.value}T12:00:00`);
  next.setDate(next.getDate()+1);
  if (returnDate) {
    returnDate.min = localISO(next);
    if (returnDate.value && returnDate.value <= departDate.value) {
      returnDate.value = '';
      returnDate.dispatchEvent(new Event('change'));
    }
  }
});

// ── Booking tabs ──
const tabConfig = {
  stays: {
    destinationLabel: 'Where to?',
    destinationPlaceholder: 'Search destinations…',
    guestsLabel: 'Guests',
    buttonText: 'Find your stay',
  },
  flights: {
    destinationLabel: 'Flying to',
    destinationPlaceholder: 'City or airport',
    guestsLabel: 'Travellers',
    buttonText: 'Search flights',
  },
  experiences: {
    destinationLabel: 'Where to?',
    destinationPlaceholder: 'Search destinations…',
    guestsLabel: 'Guests',
    buttonText: 'Find experiences',
  },
};

let activeTab = 'stays';

function switchTab(tab) {
  activeTab = tab;
  const cfg = tabConfig[tab];

  // Update tab button states
  document.querySelectorAll('.booking-tab').forEach(btn => {
    const isActive = btn.dataset.tab === tab;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });

  // Show/hide booking fields based on data-panel attribute
  document.querySelectorAll('.booking-panel .booking-field, .booking-panel .find-button').forEach(el => {
    if (el.dataset.panel) {
      el.style.display = el.dataset.panel.split(' ').includes(tab) ? '' : 'none';
    }
  });

  // Track active tab on the form for CSS grid adjustment
  const form = document.querySelector('#booking-form');
  if (form) form.dataset.activeTab = tab;

  // Update dynamic labels and placeholders
  const destInput = document.querySelector('#destination');
  const destLabel = document.querySelector('#destination-label');
  if (destInput && destLabel) {
    destLabel.textContent = cfg.destinationLabel;
    destInput.placeholder = cfg.destinationPlaceholder;
  }

  const guestsLabel = document.querySelector('#guests-label');
  if (guestsLabel) guestsLabel.textContent = cfg.guestsLabel;

  const findBtn = document.querySelector('#find-button');
  if (findBtn) findBtn.innerHTML = `${cfg.buttonText} <span aria-hidden="true">→</span>`;

  // Clear feedback on tab switch
  const feedback = document.querySelector('#booking-feedback');
  if (feedback) feedback.textContent = '';
}

document.querySelectorAll('.booking-tab').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

// Initialise with stays tab active
switchTab('stays');

document.querySelector('#booking-form')?.addEventListener('submit', event => {
  event.preventDefault();
  const feedback = document.querySelector('#booking-feedback');
  const guests = document.querySelector('#guests').value;

  if (activeTab === 'flights') {
    const from = document.querySelector('#flight-from').value.trim();
    const to = document.querySelector('#destination').value.trim();
    const depart = departDate?.value;
    const ret = returnDate?.value;
    if (!from) {
      feedback.textContent = 'Please enter your departure city or airport.';
      document.querySelector('#flight-from').focus();
      return;
    }
    if (!to) {
      feedback.textContent = 'Please enter your destination city or airport.';
      document.querySelector('#destination').focus();
      return;
    }
    if (depart && ret && ret <= depart) {
      feedback.textContent = 'Return date must be after the departure date.';
      returnDate.focus();
      return;
    }
    feedback.textContent = `Your ${guests} flight search from ${from} to ${to}${depart ? ` on ${depart}` : ''}${ret ? `, returning ${ret}` : ''} is ready. Contact UniqueDelyle to arrange your flights.`;
    return;
  }

  // Stays & Experiences
  const destination = document.querySelector('#destination').value.trim();
  const start = checkin?.value;
  const end = checkout?.value;
  if (!destination) {
    feedback.textContent = 'Please enter a destination to start your search.';
    document.querySelector('#destination').focus();
    return;
  }
  if (start && end && end <= start) {
    feedback.textContent = 'Check-out must be after check-in.';
    checkout.focus();
    return;
  }
  const type = activeTab === 'experiences' ? 'experience' : 'stay';
  feedback.textContent = `Your ${guests} ${type} search for ${destination}${start ? ` from ${start}` : ''}${end ? ` to ${end}` : ''} is ready. Contact UniqueDelyle to arrange your trip.`;
});

// Auto-update footer year
const footerYear = document.getElementById('footer-year');
if (footerYear) footerYear.textContent = new Date().getFullYear();

// Contact form
document.getElementById('contact-form')?.addEventListener('submit', e => {
  e.preventDefault();
  const name    = document.getElementById('cf-name').value.trim();
  const email   = document.getElementById('cf-email').value.trim();
  const type    = document.getElementById('cf-type').value;
  const message = document.getElementById('cf-message').value.trim();
  const feedback = document.getElementById('contact-feedback');

  if (!name) {
    feedback.textContent = 'Please enter your full name.';
    document.getElementById('cf-name').focus();
    return;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    feedback.textContent = 'Please enter a valid email address.';
    document.getElementById('cf-email').focus();
    return;
  }
  if (!message) {
    feedback.textContent = 'Please add a message so we can help you better.';
    document.getElementById('cf-message').focus();
    return;
  }

  feedback.textContent = `Thank you, ${name}! Your ${type || 'enquiry'} has been received. We'll be in touch within one business day.`;
  e.target.reset();
});
