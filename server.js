const express = require('express');
const { randomUUID } = require('node:crypto');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const products = Array.from({ length: 50 }, (_, i) => ({
  id: i + 1,
  name: `Product ${i + 1}`,
  price: (i + 1) * 10,
}));
const tokens = new Set();
let orderCount = 0;

const findProduct = (id) => products.find((p) => p.id === Number(id));

function auth(req, res, next) {
  const token = (req.get('authorization') || '').replace('Bearer ', '');
  if (!tokens.has(token)) return res.status(401).json({ error: 'Unauthorized' });
  next();
}

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.get('/api/products', (req, res) => res.json(products));

app.get('/api/products/:id', (req, res) => {
  const product = findProduct(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);  
});

// Demo only: any non-empty credentials are accepted.
app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'username and password required' });
  }
  const token = randomUUID();
  tokens.add(token);
  res.json({ token });
});

app.post('/api/orders', auth, (req, res) => {
  const { productId, quantity } = req.body || {};
  const product = findProduct(productId);
  if (!product || !(quantity > 0)) {
    return res.status(400).json({ error: 'Invalid productId or quantity' });
  }
  res.status(201).json({ orderId: ++orderCount, total: product.price * quantity });
});

// Artificial latency, useful for timeout and throughput experiments.
app.get('/api/slow', (req, res) => {
  const ms = Math.min(Number(req.query.ms) || 500, 10000);
  setTimeout(() => res.json({ delayedMs: ms }), ms);
});

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.message });
});

app.listen(PORT, (err) => {
  if (err) throw err;
  console.log(`Server listening on http://localhost:${PORT}`);
});
