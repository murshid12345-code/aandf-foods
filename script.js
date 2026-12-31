/* ===== EDIT HERE: phone number, menu and prices ===== */
const WHATSAPP = '254720247247'; // 0720 247 247

// Flavours customers can pick. Add or remove names here when stock changes.
const SODAS = ['Coca-Cola', 'Fanta Orange', 'Fanta Blackcurrant', 'Sprite'];
const JUICES = ['Mango', 'Tamarind'];
const CHEESES = ['Mozzarella', 'Cheddar'];

// type: food, combo, drink or frozen. price is one number, or a list of sizes.
const MENU = [
  { type: 'food', name: 'Chicken Shawarma', img: 'shawarma', price: 100 },
  { type: 'food', name: 'Chicken Burger', img: 'burger', price: [['Plain', 250], ['Cheese', 300]] },
  { type: 'food', name: 'Chicken Hotdog', img: 'hotdog', price: 200 },
  { type: 'food', name: 'Chips Shawarma', img: 'chips-shawarma', price: 350 },
  { type: 'food', name: 'Chicken Pie', img: 'pie', price: 60 },
  { type: 'food', name: 'Chicken Samosa', img: 'samosa', price: 40 },
  { type: 'food', name: 'Chicken Springroll', img: 'springrolls', price: 40 },
  { type: 'food', name: 'Chicken Sausage', img: 'sausage', price: 50 },
  { type: 'combo', name: 'Burger Combo', note: 'Burger, chips and a 350ml soda', img: 'combo-burger', flavours: SODAS, price: 450 },
  { type: 'combo', name: 'Hot Dog Combo', note: 'Hotdog, chips and a 350ml soda', img: 'combo-hotdog', flavours: SODAS, price: 400 },
  { type: 'drink', name: 'Soda', img: 'soda', flavours: SODAS, price: [['350ml', 60], ['500ml', 80]] },
  { type: 'drink', name: 'Mineral Water', img: 'water', price: [['500ml', 30], ['1.5L', 65]] },
  { type: 'drink', name: 'Azam Juice', img: 'juice', flavours: JUICES, price: 60 },
  { type: 'drink', name: 'Azam Soda', img: 'azam-soda', price: 60 },
  { type: 'frozen', name: 'Frozen Burgers', img: 'frozen-burger', price: [['6 pieces', 300]] },
  { type: 'frozen', name: 'Frozen Samosas', img: 'frozen-samosa', price: [['10 pieces', 300]] },
  { type: 'frozen', name: 'Frozen Sausages', img: 'frozen-sausage', price: [['10 pieces', 400], ['20 pieces', 650]] },
  { type: 'frozen', name: 'Frozen Viennas', img: 'frozen-vienna', price: [['22 pieces', 850]] },
  { type: 'frozen', name: 'Cheese', img: 'frozen-cheese', flavours: CHEESES, pick: 'Type of cheese', pics: { Cheddar: 'frozen-cheddar' }, price: [['250g', 235], ['500g', 470]] },
];

// Fresh chicken, price for 1 kg. price is the shop price, wholesale is for bulk buyers.
const FRESH = [
  { name: 'Whole Chicken', img: 'cut-whole', price: 450, wholesale: 400 },
  { name: 'Drumsticks', img: 'cut-drumsticks', price: 550, wholesale: 500 },
  { name: 'Chicken Wings', img: 'cut-wings', price: 550, wholesale: 500 },
  { name: 'Boneless Breast', img: 'cut-breast', price: 750, wholesale: 700 },
  { name: 'Leg Quarter', img: 'cut-leg-quarter', price: 500, wholesale: 450 },
  { name: 'Breast Quarter', img: 'cut-breast-quarter', price: 600, wholesale: 550 },
  { name: 'Boneless Thigh', img: 'cut-thigh', price: 600, wholesale: 550 },
  { name: 'Chicken Keema', img: 'cut-keema', price: 700, wholesale: 700 },
  { name: 'Shawarma Thigh', img: 'cut-shawarma-thigh', price: 550, wholesale: 500 },
  { name: 'Shawarma 1x1 With Skin', img: 'cut-shawarma-mix', price: 550, wholesale: 550 },
  { name: 'Gizzards', img: 'cut-gizzards', price: 550, wholesale: 500 },
  { name: 'Chicken Liver', img: 'cut-liver', price: 350, wholesale: 300 },
  { name: 'Chicken Neck', img: 'cut-neck', price: 350, wholesale: 300 },
  { name: 'Chicken Soup Bones', img: 'cut-soup', price: 200, wholesale: 150 },
  { name: 'Chicken Skin', img: 'cut-skin', price: 200, wholesale: 200 },
  { name: 'Eggs', img: 'cut-eggs', price: 20, each: 'each', wholesale: 500, bulk: 'a tray' },
];

const OPENS = 8, CLOSES = 22; // 8AM to 10PM
/* ===== END OF THE EASY PART ===== */

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
document.documentElement.classList.add('js');
const kes = n => n.toLocaleString('en-KE') + '/=';
const waLink = t => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
const nairobi = new Date(Date.now() + 3 * 3600e3); // Kenya is UTC+3 all year
const hour = nairobi.getUTCHours();
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const isOpen = hour >= OPENS && hour < CLOSES;
$('#openNow').textContent = isOpen ? 'Open now, until 10PM' : 'Closed now, opens at 8AM';
$('#openNow').classList.add(isOpen ? 'open' : 'shut');
$('#year').textContent = nairobi.getUTCFullYear();
$$('[data-wa]').forEach(a => { a.href = waLink(a.dataset.wa); a.target = '_blank'; a.rel = 'noopener'; });

/* Menu */
const addBtn = (id, price, label, text, size = '') => `<button class="add" data-size="${size}" data-id="${id}" data-price="${price}" aria-label="Add ${id}, ${price} shillings"><span>${label}</span><span>${text}</span></button>`;
// The name that goes on the order, for example "Fanta Orange 350ml" or "Burger Combo with Sprite"
const orderName = (m, size, flavour) => {
  if (m.type === 'combo') return flavour ? `${m.name} with ${flavour}` : m.name;
  if (m.type === 'food' || m.type === 'frozen') {
    const name = [flavour, m.name].filter(Boolean).join(' '); // "Cheddar Cheese"
    return size ? `${name} (${size})` : name;
  }
  return [m.name === 'Soda' && flavour ? flavour : [m.name, flavour].filter(Boolean).join(', '), size].filter(Boolean).join(' ');
};
const itemHTML = m => {
  const sizes = Array.isArray(m.price);
  const first = m.flavours?.[0];
  const btns = sizes ? m.price.map(([size, p]) => addBtn(orderName(m, size, first), p, size, kes(p), size)).join('') : addBtn(orderName(m, '', first), m.price, 'Add', '+');
  const pick = m.flavours ? `<label class="flavour">${m.pick || (m.type === 'combo' ? 'Your soda' : 'Flavour')}<select data-item="${m.name}">${m.flavours.map(f => `<option>${f}</option>`).join('')}</select></label>` : '';
  return `<article class="item ${m.type}"><div class="pic"><img src="assets/food/${m.img}.jpg?v=2" alt="${m.name}" width="840" height="560" loading="lazy"></div><div class="info"><div><div class="name"><h4>${m.name}</h4>${sizes ? '' : `<b>${kes(m.price)}</b>`}</div>${m.note ? `<p>${m.note}</p>` : ''}</div><div class="opts">${pick}${btns}</div></div></article>`;
};
$('#menuList').innerHTML = [['food', 'Food'], ['combo', 'Budget meal combos'], ['drink', 'Drinks'], ['frozen', 'Frozen, to cook at home']].map(([t, h]) =>
  `<div class="group" id="group-${t}" data-g="${t}"><h3>${h}</h3><div class="grid">${MENU.filter(m => m.type === t).map(itemHTML).join('')}</div></div>`).join('');

/* Fresh chicken: each tap on Add is one more kilo */
const freshId = f => f.each ? f.name : `${f.name}, 1kg`;
$('#freshList').innerHTML = FRESH.map(f => `<article class="item"><div class="pic"><img src="assets/food/${f.img}.jpg?v=2" alt="${f.name}" width="840" height="560" loading="lazy"></div><div class="info"><div><div class="name"><h4>${f.name}</h4><b>${kes(f.price)}</b></div><p>${f.each || 'per kg'}<br>Wholesale ${kes(f.wholesale)}${f.bulk ? ' ' + f.bulk : ''}</p></div><div class="opts">${addBtn(freshId(f), f.price, f.each ? 'Add 1' : 'Add 1kg', '+')}</div></div></article>`).join('');
$$('.flavour select').forEach(sel => {
  const m = MENU.find(x => x.name === sel.dataset.item);
  const update = () => {
    const card = sel.closest('.item');
    $$('.add', card).forEach(b => {
      b.dataset.id = orderName(m, b.dataset.size, sel.value);
      b.setAttribute('aria-label', `Add ${b.dataset.id}, ${b.dataset.price} shillings`);
    });
    if (m.pics) { const pic = $('.pic img', card); pic.src = `assets/food/${m.pics[sel.value] || m.img}.jpg?v=2`; pic.alt = `${sel.value} ${m.name}`; }
  };
  sel.onchange = update; update(); // also covers a browser restoring an earlier choice
});
$$('.tabs button').forEach(b => b.onclick = () => {
  $$('.tabs button').forEach(x => x.setAttribute('aria-pressed', x === b));
  $$('.group').forEach(g => g.hidden = b.dataset.f !== 'all' && g.dataset.g !== b.dataset.f);
});
// A link to one group shows the whole menu first, so the group is never hidden
$$('a[href^="#group-"]').forEach(a => a.addEventListener('click', () => $('.tabs [data-f=all]').click()));

/* Order */
let cart = {};
try { cart = JSON.parse(localStorage.getItem('af-order')) || {}; } catch { }
// Forget saved items that are no longer on the page
const live = {};
MENU.forEach(m => (m.flavours || ['']).forEach(f => (Array.isArray(m.price) ? m.price : [['', m.price]]).forEach(([size, p]) => live[orderName(m, size, f)] = p)));
FRESH.forEach(f => live[freshId(f)] = f.price);
for (const id in cart) { if (id in live) cart[id].price = live[id]; else delete cart[id]; }
const box = $('#cart');
function draw() {
  const rows = Object.entries(cart), n = rows.reduce((s, [, i]) => s + i.qty, 0);
  $('.count').textContent = n;
  $('#cartForm').hidden = !n;
  $('#cartItems').innerHTML = n ? rows.map(([id, i]) => `<div class="row"><div><b>${id}</b>${kes(i.price * i.qty)}</div><div class="qty"><button data-q="-1" data-k="${id}" aria-label="One less ${id}">&minus;</button><span>${i.qty}</span><button data-q="1" data-k="${id}" aria-label="One more ${id}">+</button></div></div>`).join('')
    : '<p class="empty">Nothing here yet. Close this and tap Add on something tasty.</p>';
  $('#total').textContent = kes(rows.reduce((s, [, i]) => s + i.price * i.qty, 0));
  try { localStorage.setItem('af-order', JSON.stringify(cart)); } catch { }
}
document.addEventListener('click', e => {
  const add = e.target.closest('[data-id]'), q = e.target.closest('[data-q]');
  if (add) {
    const { id, price } = add.dataset;
    cart[id] = { price: +price, qty: (cart[id]?.qty || 0) + 1 }; draw();
    const c = $('.count'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
    add.classList.add('done'); setTimeout(() => add.classList.remove('done'), 600);
  }
  if (q) {
    const { k } = q.dataset, step = q.dataset.q; cart[k].qty += +step; if (cart[k].qty < 1) delete cart[k]; draw();
    ($$('[data-q]').find(b => b.dataset.k === k && b.dataset.q === step) || $('.x')).focus();
  }
  if (e.target.closest('[data-open-cart]')) box.showModal();
  if (e.target === box) box.close();
});
$$('[name=how]').forEach(r => r.onchange = () => $('#whereBox').hidden = $('[name=how]:checked').value !== 'Delivery');
$$('.f input').forEach(i => i.oninput = () => i.classList.remove('bad'));
$('#send').onclick = () => {
  const how = $('[name=how]:checked').value, need = [$('#name')];
  if (how === 'Delivery') need.unshift($('#where'));
  const miss = need.filter(i => !i.value.trim());
  if (miss.length) { miss.forEach(i => i.classList.add('bad')); miss[0].focus(); return; }
  const lines = Object.entries(cart).map(([id, i]) => `${i.qty} x ${id} = ${kes(i.price * i.qty)}`);
  const text = ['Hello A&F Foods, I would like to order:', '', ...lines, '', `Total: ${$('#total').textContent}`, `${how}${how === 'Delivery' ? ' to: ' + $('#where').value.trim() : ''}`, `Name: ${$('#name').value.trim()}`].join('\n');
  window.open(waLink(text), '_blank', 'noopener');
};
draw();

/* Hero slides */
const slides = $$('.slide'), dots = $$('.dot'), pause = $('.pause');
let at = 0, timer, paused = calm.matches;
const go = i => { at = (i + slides.length) % slides.length; slides.forEach((s, n) => { s.classList.toggle('on', n === at); s.inert = n !== at; }); dots.forEach((d, n) => d.setAttribute('aria-current', n === at)); };
const play = () => { clearInterval(timer); pause.classList.toggle('off', paused); pause.setAttribute('aria-label', paused ? 'Play slides' : 'Pause slides'); if (!paused) timer = setInterval(() => document.hidden || go(at + 1), 6000); };
dots.forEach((d, i) => d.onclick = () => { go(i); play(); });
pause.onclick = () => { paused = !paused; play(); };
let x0; const hero = $('.hero');
hero.addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true });
hero.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) { go(at + (d < 0 ? 1 : -1)); play(); } });
go(0); play();

/* Phone menu, current section, entrances */
const nav = $('#nav'), nb = $('.burger-btn');
const show = v => { nav.classList.toggle('show', v); nb.setAttribute('aria-expanded', v); };
nb.onclick = () => show(!nav.classList.contains('show'));
nav.onclick = () => show(false);
document.addEventListener('keydown', e => e.key === 'Escape' && show(false));
const spy = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && $$('nav a').forEach(a => a.classList.toggle('here', a.hash === '#' + e.target.id))), { rootMargin: '-40% 0px -55%' });
$$('section[id], footer').forEach(s => spy.observe(s));
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .12 });
$$('.reveal').forEach(r => seen.observe(r));
