// State
let state = {
  type:  null,   // 'video' | 'instore'
  year:  0,
  month: 0,
  day:   null,
  slot:  null
};

const MONTHS = ['January','February','March','April','May','June',
                'July','August','September','October','November','December'];
const DAYS   = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

const SLOTS = {
  Morning:   ['09:00','10:00','11:00'],
  Afternoon: ['13:00','14:00','15:00','16:00'],
  Evening:   ['17:00','18:00']
};

const now = new Date();

function initState() {
  state.year  = now.getFullYear();
  state.month = now.getMonth();
}

// ── Calendar ─────────────────────────────────────────────────────
function renderCalendar() {
  document.getElementById('calTitle').textContent =
    `${MONTHS[state.month]} ${state.year}`;

  const grid = document.getElementById('calGrid');
  const rows = grid.querySelectorAll('.cal-day, .cal-day-empty');
  rows.forEach(r => r.remove());

  const firstDay = new Date(state.year, state.month, 1).getDay();
  const offset   = (firstDay + 6) % 7; // Monday-first
  const daysInMonth = new Date(state.year, state.month + 1, 0).getDate();
  const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const maxDate  = new Date(); maxDate.setDate(maxDate.getDate() + 60);

  // empty cells before 1st
  for (let i = 0; i < offset; i++) {
    const el = document.createElement('div');
    el.className = 'cal-day empty';
    grid.appendChild(el);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const el  = document.createElement('div');
    el.className = 'cal-day';
    el.textContent = d;

    const date = new Date(state.year, state.month, d);
    const key  = `${state.year}-${state.month}-${d}`;

    if (key === todayKey) el.classList.add('today');
    if (key === `${state.year}-${state.month}-${state.day}`) el.classList.add('selected');

    const isPast    = date < new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const isTooFar  = date > maxDate;
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;

    if (isPast || isTooFar || isWeekend) {
      el.classList.add('disabled');
    } else {
      el.addEventListener('click', () => selectDay(d));
    }
    grid.appendChild(el);
  }
}

function selectDay(d) {
  state.day  = d;
  state.slot = null;
  renderCalendar();
  renderSlots();
  updateSummary();
}

// ── Month navigation ──────────────────────────────────────────────
document.getElementById('calPrev').addEventListener('click', () => {
  const prev = new Date(state.year, state.month - 1, 1);
  if (prev < new Date(now.getFullYear(), now.getMonth(), 1)) return;
  state.month = prev.getMonth();
  state.year  = prev.getFullYear();
  state.day   = null;
  state.slot  = null;
  renderCalendar();
  renderSlots();
  updateSummary();
});
document.getElementById('calNext').addEventListener('click', () => {
  const next = new Date(state.year, state.month + 1, 1);
  const maxM = new Date(); maxM.setDate(maxM.getDate() + 60);
  if (next > maxM) return;
  state.month = next.getMonth();
  state.year  = next.getFullYear();
  state.day   = null;
  state.slot  = null;
  renderCalendar();
  renderSlots();
  updateSummary();
});

// ── Slots ─────────────────────────────────────────────────────────
function renderSlots() {
  const wrap = document.getElementById('slotsWrap');
  if (!state.day) {
    wrap.innerHTML = '<p class="slots-placeholder">Please select a date first.</p>';
    return;
  }
  wrap.innerHTML = Object.entries(SLOTS).map(([group, times]) => `
    <div class="slots-group">
      <div class="slots-group__label">${group}</div>
      <div class="slots-row">
        ${times.map(t => `
          <button class="slot${state.slot === t ? ' selected' : ''}" data-slot="${t}">${t}</button>
        `).join('')}
      </div>
    </div>
  `).join('');

  wrap.querySelectorAll('.slot').forEach(btn => {
    btn.addEventListener('click', () => {
      state.slot = btn.dataset.slot;
      renderSlots();
      updateSummary();
    });
  });
}

// ── Consultation type ──────────────────────────────────────────────
document.querySelectorAll('.type-option').forEach(opt => {
  opt.addEventListener('click', () => {
    document.querySelectorAll('.type-option').forEach(o => o.classList.remove('selected'));
    opt.classList.add('selected');
    state.type = opt.dataset.type;
    updateSummary();
  });
});

// ── Summary ────────────────────────────────────────────────────────
function updateSummary() {
  const typeEl = document.getElementById('sumType');
  const dateEl = document.getElementById('sumDate');
  const slotEl = document.getElementById('sumSlot');

  typeEl.textContent = state.type === 'video'   ? 'Video Call'
                     : state.type === 'instore' ? 'In-Store Visit'
                     : '—';
  dateEl.textContent = state.day
    ? `${state.day} ${MONTHS[state.month]} ${state.year}`
    : '—';
  slotEl.textContent = state.slot || '—';
}

// ── Form submission ────────────────────────────────────────────────
function validateField(id, msg) {
  const group = document.getElementById(id).closest('.form-group');
  const val   = document.getElementById(id).value.trim();
  if (!val) {
    group.classList.add('error');
    group.querySelector('.err-msg').textContent = msg;
    return false;
  }
  group.classList.remove('error');
  return true;
}

document.getElementById('bookingForm').addEventListener('submit', e => {
  e.preventDefault();

  let valid = true;
  valid = validateField('inputName',  'Please enter your full name.') && valid;
  valid = validateField('inputEmail', 'Please enter your email address.') && valid;
  valid = validateField('inputPhone', 'Please enter a contact number.') && valid;

  if (!state.type)  { alert('Please select a consultation type.'); valid = false; }
  if (!state.day)   { alert('Please select a date.'); valid = false; }
  if (!state.slot)  { alert('Please select a time slot.'); valid = false; }

  if (!valid) return;

  const ref = 'BK-' + Date.now().toString(36).toUpperCase();
  const name = document.getElementById('inputName').value.trim();

  document.querySelector('.booking-form-wrap').classList.add('hidden');

  const conf = document.getElementById('confirmation');
  conf.classList.add('show');
  document.getElementById('confRef').textContent  = ref;
  document.getElementById('confName').textContent  = name;
  document.getElementById('confType').textContent  =
    state.type === 'video' ? 'Video Call' : 'In-Store Visit';
  document.getElementById('confDate').textContent  =
    `${state.day} ${MONTHS[state.month]} ${state.year}`;
  document.getElementById('confSlot').textContent  = state.slot;
  document.getElementById('confEmail').textContent = document.getElementById('inputEmail').value.trim();

  window.scrollTo({ top: conf.offsetTop - 100, behavior: 'smooth' });
});

// ── Init ───────────────────────────────────────────────────────────
initState();
renderCalendar();
renderSlots();
updateSummary();
