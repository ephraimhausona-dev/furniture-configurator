const ORDERS = {
  'CIN-2024-001': {
    client: 'Amelia van Wyk',
    item: 'Custom 3-Seater Sofa in Cognac Leather',
    orderDate: '3 Nov 2024',
    estimatedCompletion: '20 Dec 2024',
    currentStep: 4,
    status: 'active',
    craftsperson: { name: 'Johannes Nghifindaka', title: 'Master Upholsterer', since: '2011' },
    steps: [
      { label: 'Order Received',      icon: '📋', date: '3 Nov',  note: 'Order confirmed and payment received.' },
      { label: 'Design Confirmed',    icon: '✏️',  date: '7 Nov',  note: 'Client approved final design sketches and material samples.' },
      { label: 'Materials Sourced',   icon: '🪵',  date: '14 Nov', note: 'Italian cognac leather and high-density foam delivered to workshop.' },
      { label: 'Crafting in Progress',icon: '🔨',  date: '22 Nov', note: 'Hardwood frame constructed; upholstery work underway.' },
      { label: 'Quality Check',       icon: '🔍',  date: null,     note: 'Pending final inspection by senior craftsperson.' },
      { label: 'Ready for Delivery',  icon: '📦',  date: null,     note: '' },
      { label: 'Delivered',           icon: '🏠',  date: null,     note: '' }
    ]
  },
  'CIN-2024-002': {
    client: 'Hendrik Beukes',
    item: 'Walnut & Brass Wardrobe, 1.8 m',
    orderDate: '15 Oct 2024',
    estimatedCompletion: '30 Nov 2024',
    currentStep: 6,
    status: 'done',
    craftsperson: { name: 'Maria Shifotoka', title: 'Cabinet Maker', since: '2016' },
    steps: [
      { label: 'Order Received',      icon: '📋', date: '15 Oct', note: 'Deposit received.' },
      { label: 'Design Confirmed',    icon: '✏️',  date: '18 Oct', note: 'Final dimensions and finish approved.' },
      { label: 'Materials Sourced',   icon: '🪵',  date: '24 Oct', note: 'Namibian walnut veneer and brass hardware procured.' },
      { label: 'Crafting in Progress',icon: '🔨',  date: '31 Oct', note: 'Carcass assembled; veneer applied.' },
      { label: 'Quality Check',       icon: '🔍',  date: '18 Nov', note: 'Passed — all joints tight, finish flawless.' },
      { label: 'Ready for Delivery',  icon: '📦',  date: '22 Nov', note: 'Packaged and scheduled.' },
      { label: 'Delivered',           icon: '🏠',  date: '28 Nov', note: 'Delivered and installed at client premises in Windhoek.' }
    ]
  },
  'CIN-2024-003': {
    client: 'Patience Kamati',
    item: 'Dining Table Set — Acacia & Iron Legs',
    orderDate: '1 Dec 2024',
    estimatedCompletion: '15 Jan 2025',
    currentStep: 1,
    status: 'early',
    craftsperson: { name: 'David Nangolo', title: 'Furniture Designer', since: '2019' },
    steps: [
      { label: 'Order Received',      icon: '📋', date: '1 Dec',  note: 'Initial order logged.' },
      { label: 'Design Confirmed',    icon: '✏️',  date: '5 Dec',  note: 'CAD drawings approved by client.' },
      { label: 'Materials Sourced',   icon: '🪵',  date: null,     note: '' },
      { label: 'Crafting in Progress',icon: '🔨',  date: null,     note: '' },
      { label: 'Quality Check',       icon: '🔍',  date: null,     note: '' },
      { label: 'Ready for Delivery',  icon: '📦',  date: null,     note: '' },
      { label: 'Delivered',           icon: '🏠',  date: null,     note: '' }
    ]
  }
};

const resultEl = document.getElementById('trackingResult');

function getInitials(name) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function statusBadge(order) {
  if (order.status === 'done')  return `<span class="status-badge status-badge--done">✓ Delivered</span>`;
  if (order.status === 'early') return `<span class="status-badge status-badge--early">◉ In Design</span>`;
  return `<span class="status-badge status-badge--active">◉ In Progress</span>`;
}

function renderTracking(order) {
  const step  = order.steps[order.currentStep];
  const craft = order.craftsperson;

  const stepperHTML = order.steps.map((s, i) => {
    let cls = '';
    if (i < order.currentStep)  cls = 'done';
    if (i === order.currentStep) cls = order.status === 'done' ? 'done' : 'active';
    return `
      <div class="stepper-step ${cls}">
        <div class="stepper-node">${i < order.currentStep || order.status === 'done' ? '✓' : s.icon}</div>
        <div class="stepper-label">${s.label}</div>
        <div class="stepper-date">${s.date || ''}</div>
      </div>`;
  }).join('');

  const noteHTML = step.note
    ? `<div class="stage-note">${step.note}</div>`
    : `<div class="stage-note" style="opacity:0.45;">Not yet started.</div>`;

  resultEl.innerHTML = `
    <div class="order-card reveal visible">
      <div>
        <div class="order-card__ref">${Object.keys(ORDERS).find(k => ORDERS[k] === order)}</div>
        <div class="order-card__item">${order.item}</div>
        <div class="order-card__client">Client: ${order.client}</div>
      </div>
      <div class="order-card__meta">
        ${statusBadge(order)}
        <div class="order-card__eta">
          <strong>${order.estimatedCompletion}</strong>
          Estimated completion
        </div>
        <div class="order-card__eta">Ordered ${order.orderDate}</div>
      </div>
    </div>

    <div class="stepper-wrap reveal visible">
      <h3>Craft Journey</h3>
      <div class="stepper">${stepperHTML}</div>
    </div>

    <div class="detail-grid reveal visible">
      <div class="detail-card">
        <h4>Your Craftsperson</h4>
        <div class="craftsperson">
          <div class="craftsperson__avatar">${getInitials(craft.name)}</div>
          <div>
            <div class="craftsperson__name">${craft.name}</div>
            <div class="craftsperson__title">${craft.title}</div>
            <div class="craftsperson__since">With Charming Interiors since ${craft.since}</div>
          </div>
        </div>
      </div>
      <div class="detail-card">
        <h4>Current Stage</h4>
        <div class="stage-name">${step.label}</div>
        ${noteHTML}
      </div>
    </div>
  `;
}

function showError(ref) {
  resultEl.innerHTML = `
    <div class="tracking-error">
      <div class="tracking-error__icon">⚠️</div>
      <div>
        <h4>Order Not Found</h4>
        <p>We couldn't find an order matching <strong>${ref}</strong>.
          Please check the reference on your order confirmation email.
          Try: <code>CIN-2024-001</code>, <code>CIN-2024-002</code>, or <code>CIN-2024-003</code>.</p>
      </div>
    </div>`;
}

function lookup(raw) {
  const ref = raw.trim().toUpperCase();
  if (!ref) return;
  const order = ORDERS[ref];
  order ? renderTracking(order) : showError(ref);
}

// Wire up button + enter key
const input  = document.getElementById('orderInput');
const button = document.getElementById('trackBtn');
if (button) button.addEventListener('click', () => lookup(input.value));
if (input)  input.addEventListener('keydown', e => { if (e.key === 'Enter') lookup(input.value); });
