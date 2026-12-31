// Offers / wishes card and scratch card
async function loadOfferSettings(slug) {
  const { data } = await db.rpc('get_offers', { p_slug: slug });
  const s = data && data[0];
  document.getElementById('offers-form').reset();
  if (!s) return;
  const field = id => document.getElementById(id);
  field('offer-on').checked = s.offer_on;
  field('offer-title').value = s.offer_title;
  field('offer-text').value = s.offer_text;
  field('scratch-on').checked = s.scratch_on;
  field('scratch-percent').value = s.scratch_percent;
  field('scratch-limit').value = s.scratch_daily_limit;
}

async function saveOffers(event) {
  event.preventDefault();
  const field = id => document.getElementById(id);
  const { error } = await db.rpc('save_my_offers', {
    p_offer_on: field('offer-on').checked,
    p_title: field('offer-title').value,
    p_text: field('offer-text').value,
    p_scratch_on: field('scratch-on').checked,
    p_percent: Number(field('scratch-percent').value),
    p_limit: Number(field('scratch-limit').value)
  });
  field('offers-status').textContent = error ? `Not saved: ${error.message}` : 'Saved';
}

let scratchKey = null;

function renderCustomerOffers() {
  const wrap = document.getElementById('cust-offers');
  const s = state.offers;
  const bill = state.orders.filter(o => o.table === activeTable && !o.paid);
  const showOffer = Boolean(s && s.offer_on && (s.offer_title || s.offer_text));
  const showScratch = Boolean(s && s.scratch_on && bill.length && myTokens.length);
  wrap.classList.toggle('hidden', customerTab !== 'menu' || !(showOffer || showScratch));

  const offer = document.getElementById('offer-card');
  offer.replaceChildren();
  if (showOffer) {
    offer.className = 'rounded-2xl border border-[rgb(var(--accent)/0.3)] bg-[#16120f] p-4';
    const title = document.createElement('h3');
    title.className = 'font-display text-base font-bold text-[rgb(var(--accent))]';
    title.textContent = s.offer_title;
    const text = document.createElement('p');
    text.className = 'mt-1 text-xs whitespace-pre-line';
    text.textContent = s.offer_text;
    offer.append(title, text);
  } else {
    offer.className = '';
  }

  // Build the scratch card once per bill, so a menu refresh does not cover it again
  const key = showScratch ? `${activeTable}-${Math.min(...bill.map(o => o.id))}` : null;
  if (key === scratchKey) return;
  scratchKey = key;
  const box = document.getElementById('scratch-card');
  box.replaceChildren();
  if (showScratch) buildScratchCard(box, s);
}

function buildScratchCard(box, settings) {
  box.innerHTML = `
    <div class="rounded-2xl border border-[rgb(var(--accent)/0.3)] bg-[#16120f] p-4 text-center">
      <p class="text-xs font-bold text-[rgb(var(--accent))]">Scratch and try your luck: ${Number(settings.scratch_percent)}% off</p>
      <div class="relative mx-auto mt-2 h-24 w-64 max-w-full overflow-hidden rounded-xl bg-[#221c17]">
        <p class="scratch-result absolute inset-0 flex items-center justify-center px-3 text-sm font-extrabold">...</p>
        <canvas width="256" height="96" class="absolute inset-0 h-full w-full cursor-pointer" style="touch-action:none" tabindex="0" aria-label="Scratch card"></canvas>
      </div>
    </div>`;
  const canvas = box.querySelector('canvas');
  const result = box.querySelector('.scratch-result');
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#9a9a9a';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#222';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SCRATCH HERE', 128, 54);

  let played = false;
  let strokes = 0;
  async function play() {
    if (played) return;
    played = true;
    // Any of this device's orders on the unpaid bill can open the card
    let response = { error: { message: 'Place an order first' } };
    for (const token of [...myTokens].reverse()) {
      response = await db.rpc('play_scratch', { p_token: token });
      if (!response.error || response.error.message !== 'Place an order first') break;
    }
    if (response.error) {
      result.textContent = response.error.message;
      played = false;
      return;
    }
    result.textContent = response.data > 0 ? `You won ${response.data}% off!` : 'No discount this time';
    refresh();
  }
  function scratch(event) {
    const r = canvas.getBoundingClientRect();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc((event.clientX - r.left) * 256 / r.width, (event.clientY - r.top) * 96 / r.height, 20, 0, Math.PI * 2);
    ctx.fill();
    if (++strokes > 12) canvas.remove();
  }
  canvas.addEventListener('pointerdown', event => { play(); scratch(event); });
  canvas.addEventListener('pointermove', event => { if (event.buttons) scratch(event); });
  canvas.addEventListener('keydown', event => { if (event.key === 'Enter') { play(); canvas.remove(); } });
}
