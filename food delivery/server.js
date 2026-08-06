const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, 'public');
const customerFile = path.join(__dirname, 'customers.json');
const ordersFile = path.join(__dirname, 'orders.json');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const loadOrders = () => {
  try { return JSON.parse(fs.readFileSync(ordersFile, 'utf8')); } catch { return []; }
};
const saveOrders = orders => fs.writeFileSync(ordersFile, JSON.stringify(orders, null, 2));
const orders = loadOrders();
const storeCustomer = customer => {
  const customers = JSON.parse(fs.readFileSync(customerFile, 'utf8'));
  const existing = customers.find(item => item.email === customer.email);
  existing ? Object.assign(existing, customer, { updated: Date.now() }) : customers.push({ ...customer, created: Date.now() });
  fs.writeFileSync(customerFile, JSON.stringify(customers, null, 2));
};

const server = http.createServer((request, response) => {
  if (request.method === 'POST' && request.url === '/api/customers') {
    let body = '';
    request.on('data', chunk => { body += chunk; });
    request.on('end', () => {
      try { const customer = JSON.parse(body); if (!customer.email) throw new Error(); storeCustomer({ email: customer.email }); response.writeHead(201, { 'Content-Type': 'application/json' }); response.end(JSON.stringify({ ok: true })); }
      catch { response.writeHead(400, { 'Content-Type': 'application/json' }); response.end(JSON.stringify({ ok: false })); }
    });
    return;
  }

  if (request.method === 'POST' && request.url === '/api/orders') {
    let body = '';
    request.on('data', chunk => { body += chunk; });
    request.on('end', () => {
      try {
        const order = JSON.parse(body);
        if (!order.items?.length || !order.customer?.name) throw new Error('Missing order details');
        storeCustomer(order.customer);
        const orderId = `NM-${Date.now().toString().slice(-6)}`;
        const estimate = order.fastDelivery ? '15-20 min' : '25-35 min';
        const newOrder = { ...order, orderId, status: 'Preparing', estimate, created: Date.now() };
        orders.push(newOrder);
        saveOrders(orders);
        response.writeHead(201, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({ ok: true, orderId, status: 'Preparing', estimate, items: newOrder.items }));
      } catch {
        response.writeHead(400, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({ ok: false, message: 'Please add an item and your name.' }));
      }
    });
    return;
  }

  if (request.method === 'GET' && request.url.startsWith('/api/orders/')) {
    const order = orders.find(item => item.orderId === request.url.split('/').pop());
    response.writeHead(order ? 200 : 404, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(order || { ok: false, message: 'Order not found' }));
    return;
  }

  const cleanUrl = request.url.split('?')[0];
  const requested = cleanUrl === '/' ? '/index.html' : cleanUrl;
  const file = path.join(root, requested.replace(/\.\./g, ''));
  fs.readFile(file, (error, content) => {
    if (error) {
      response.writeHead(404, { 'Content-Type': 'text/plain' });
      response.end('Not found');
      return;
    }
    response.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'text/plain' });
    response.end(content);
  });
});

server.listen(process.env.PORT || 3000, () => {
  console.log(`Hotray is serving on http://localhost:${process.env.PORT || 3000}`);
});
