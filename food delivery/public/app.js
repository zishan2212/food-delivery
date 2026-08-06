const foods = [
  { id: 1, name: 'Midnight Margherita', description: 'San Marzano, torn basil, hot honey', price: 18, category: 'mains', type: 'House favorite', image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=700&q=80' },
  { id: 2, name: 'Crispy chili wings', description: 'Charred lime, sesame, cool ranch', price: 14, category: 'small', type: 'Spicy', image: 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=700&q=80' },
  { id: 3, name: 'Green room noodles', description: 'Garlic oil, greens, peanut crunch', price: 16, category: 'mains', type: 'Vegetarian', image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=700&q=80' },
  { id: 4, name: 'Salted miso cookie', description: 'Brown butter, dark chocolate, flaky salt', price: 7, category: 'sweet', type: 'Sweet thing', image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=700&q=80' },
  { id: 5, name: 'Market fries', description: 'Curry leaf salt, tamarind ketchup', price: 9, category: 'small', type: 'Snack attack', image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=700&q=80' },
  { id: 6, name: 'Black sesame sundae', description: 'Vanilla soft serve, fudge, crunch', price: 10, category: 'sweet', type: 'New', image: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=700&q=80' }
];
let cart = [];
let fastDelivery = false;
const session = localStorage.getItem('hotray-user');
const firstOrder = !localStorage.getItem('hotray-ordered');
const money = value => `$${value.toFixed(2)}`;
const menuGrid = document.querySelector('#menuGrid');

function renderMenu(category = 'all') {
  menuGrid.innerHTML = foods.filter(food => category === 'all' || food.category === category).map(food => `
    <article class="food-card" data-food="${food.id}"><div class="food-image"><img src="${food.image}" alt="${food.name}" loading="lazy"><span class="food-type">${food.type}</span></div>
    <div class="food-info"><div><h3>${food.name}</h3><p>${food.description}</p></div><span class="food-price">${money(food.price)}</span></div>
    <a class="view-dish" href="/menu.html?id=${food.id}">View dish <span>→</span></a><button class="add-button" data-add="${food.id}">+ Add to basket</button></article>`).join('');
}
function renderCart() {
  const items = document.querySelector('#cartItems');
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  document.querySelector('#cartCount').textContent = count;
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = firstOrder ? subtotal * .2 : 0;
  document.querySelector('#cartTotal').textContent = money(subtotal - discount + (fastDelivery && cart.length ? 4 : 0));
  document.querySelector('#checkoutButton').disabled = !cart.length;
  document.querySelector('.delivery-estimate').hidden = !cart.length;
  document.querySelector('.delivery-estimate strong').textContent = fastDelivery ? '15-20 min' : '25-35 min';
  document.querySelector('#fastDelivery').classList.toggle('active', fastDelivery);
  document.querySelector('#discountNote').hidden = !cart.length || !firstOrder;
  items.innerHTML = cart.length ? cart.map(item => `<div class="cart-row"><div>${item.name}<small>${money(item.price)} each</small></div><div class="quantity"><button data-minus="${item.id}">−</button><span>${item.quantity}</span><button data-plus="${item.id}">+</button></div></div>`).join('') : '<p class="empty-cart">Your basket is waiting for a good idea.</p>';
}
function toggleCart(open) { document.querySelector('#cartDrawer').classList.toggle('open', open); document.querySelector('#overlay').classList.toggle('show', open); }
function login(email) { localStorage.setItem('hotray-user', email); fetch('/api/customers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) }); document.querySelector('#loginGate').classList.add('hidden'); document.querySelector('#userEmail').textContent = email; }

document.querySelector('#loginForm').addEventListener('submit', event => { event.preventDefault(); login(event.target.querySelector('input[type=email]').value); });

document.querySelector('.filters').addEventListener('click', event => { if (!event.target.dataset.category) return; document.querySelectorAll('.filters button').forEach(button => button.classList.remove('active')); event.target.classList.add('active'); renderMenu(event.target.dataset.category); });
menuGrid.addEventListener('click', event => { if (event.target.closest('a,button')) return; const card = event.target.closest('.food-card'); if (card) location.href = `/menu.html?id=${card.dataset.food}`; });
menuGrid.addEventListener('click', event => { const id = Number(event.target.dataset.add); if (!id) return; const food = foods.find(item => item.id === id); const existing = cart.find(item => item.id === id); existing ? existing.quantity++ : cart.push({ ...food, quantity: 1 }); renderCart(); toggleCart(true); });
document.querySelector('#cartItems').addEventListener('click', event => { const id = Number(event.target.dataset.plus || event.target.dataset.minus); if (!id) return; const item = cart.find(entry => entry.id === id); if (event.target.dataset.plus) item.quantity++; else item.quantity--; cart = cart.filter(entry => entry.quantity > 0); renderCart(); });
document.querySelector('#cartButton').addEventListener('click', () => toggleCart(true));
document.querySelector('#fastDelivery').addEventListener('click', () => { fastDelivery = !fastDelivery; renderCart(); });
document.querySelector('#closeCart').addEventListener('click', () => toggleCart(false));
document.querySelector('#overlay').addEventListener('click', () => { toggleCart(false); document.querySelector('#checkoutModal').classList.remove('open'); });
document.querySelector('#checkoutButton').addEventListener('click', () => { toggleCart(false); document.querySelector('#checkoutModal').classList.add('open'); });
document.querySelector('#closeModal').addEventListener('click', () => document.querySelector('#checkoutModal').classList.remove('open'));
document.querySelector('#checkoutForm').addEventListener('submit', async event => { event.preventDefault(); const form = new FormData(event.target); const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0); const response = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customer: Object.fromEntries(form), items: cart, fastDelivery, discount: firstOrder ? subtotal * .2 : 0 }) }); const result = await response.json(); document.querySelector('#formMessage').textContent = result.ok ? `Order ${result.orderId} accepted.` : result.message; if (result.ok) { localStorage.setItem('hotray-ordered', '1'); cart = []; renderCart(); event.target.reset(); document.querySelector('#orderStatus').innerHTML = `<b>Delivery status</b><span>${result.status}</span><small>Estimated arrival: ${result.estimate}</small>${result.items?.length ? `<p><strong>Items ordered:</strong></p><ul>${result.items.map(item => `<li>${item.quantity}× ${item.name}</li>`).join('')}</ul>` : ''}`; } });
if (session) login(session);
renderMenu();
renderCart();
const addFromPage = Number(new URLSearchParams(location.search).get('add'));
if (addFromPage) { fastDelivery = new URLSearchParams(location.search).get('fast') === '1'; const food = foods.find(item => item.id === addFromPage); if (food) { cart.push({ ...food, quantity: 1 }); renderCart(); toggleCart(true); } }
