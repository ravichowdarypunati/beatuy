/* Booking page behaviour:
   - shows the price of the chosen service
   - loads FREE time slots from the Django API whenever service/date changes
   - highlights progress in the 3-step bar */
(function () {
  const service = document.getElementById('id_service');
  const date = document.getElementById('id_booking_date');
  const grid = document.getElementById('slot-grid');
  const hint = document.getElementById('slot-hint');
  const timeInput = document.getElementById('id_booking_time');
  const pill = document.getElementById('price-pill');
  const priceText = document.getElementById('price-text');
  const form = document.getElementById('booking-form');
  if (!service || !date) return;

  // build the progress bar fill line
  const stepper = document.getElementById('stepper');
  const fill = document.createElement('div'); fill.className = 'fill'; stepper.prepend(fill);
  const steps = [...stepper.querySelectorAll('.step')];
  function progress() {
    const s1 = !!service.value && !!date.value && !!timeInput.value;
    const s2 = s1 && ['id_customer_name', 'id_mobile_number', 'id_email'].every(id => document.getElementById(id).value.trim());
    const n = s2 ? 3 : s1 ? 2 : 1;
    steps.forEach((el, i) => { el.classList.toggle('done', i < n - 1); el.classList.toggle('active', i === n - 1); });
    fill.style.width = `calc(${((n - 1) / 2) * 100}% - 12px)`;
  }

  function showPrice() {
    const p = window.GLOW.prices[service.value];
    pill.hidden = !p;
    if (p) priceText.textContent = `${service.options[service.selectedIndex].text} - ₹${p} onwards`;
  }

  async function loadSlots() {
    grid.innerHTML = '';
    if (!service.value || !date.value) { hint.textContent = 'Choose a service and date to see free slots'; return; }
    hint.textContent = 'Checking availability...';
    try {
      const res = await fetch(`${window.GLOW.slotsUrl}?service=${service.value}&date=${date.value}`);
      const data = await res.json();
      if (!data.slots.length) { hint.textContent = 'No free slots on this date. Try another day.'; timeInput.value = ''; progress(); return; }
      hint.textContent = `${data.slots.length} free slot${data.slots.length > 1 ? 's' : ''} - pick one`;
      data.slots.forEach(s => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'slot' + (timeInput.value === s.value ? ' selected' : ''); b.textContent = s.label;
        b.addEventListener('click', () => {
          grid.querySelectorAll('.slot').forEach(x => x.classList.remove('selected'));
          b.classList.add('selected'); timeInput.value = s.value; progress();
          if (navigator.vibrate) navigator.vibrate(10);
        });
        grid.appendChild(b);
      });
      if (!data.slots.some(s => s.value === timeInput.value)) timeInput.value = '';
    } catch (e) { hint.textContent = 'Could not load slots. Please refresh.'; }
    progress();
  }

  service.addEventListener('change', () => { showPrice(); loadSlots(); progress(); });
  date.addEventListener('change', () => { loadSlots(); progress(); });
  form.addEventListener('input', progress);
  form.addEventListener('submit', e => {
    if (!timeInput.value) { e.preventDefault(); hint.textContent = 'Please select a time slot first.'; hint.style.color = '#c0392b'; grid.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  });

  showPrice(); loadSlots(); progress();
})();
