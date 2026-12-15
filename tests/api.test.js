const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../server');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Order = require('../models/Order');

let server;
let baseUrl;
let products;
let carts;
let orders;

function request(method, path, body, rawBody) {
  return new Promise((resolve, reject) => {
    const payload = rawBody !== undefined ? rawBody : body ? JSON.stringify(body) : null;
    const url = new URL(path, baseUrl);
    const req = http.request(
      url,
      {
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {}
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            body: raw ? JSON.parse(raw) : null
          });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function makeCastError(message = 'CastError') {
  const err = new Error(message);
  err.name = 'CastError';
  return err;
}

describe('E-Commerce Management System API', () => {
  before(async () => {
    server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(() => {
    server.close();
  });

  beforeEach(() => {
    products = [
      {
        _id: '507f1f77bcf86cd799439011',
        productName: 'Mechanical Keyboard',
        category: 'Electronics',
        price: 100,
        stock: 5,
        description: 'RGB backlit',
        createdAt: new Date().toISOString()
      }
    ];
    carts = [];
    orders = [];
    let seq = 20;

    Product.create = async (doc) => {
      const item = { _id: `507f1f77bcf86cd7994390${seq++}`, createdAt: new Date().toISOString(), ...doc };
      products.push(item);
      return item;
    };
    Product.find = async () => products;
    Product.findById = async (id) => {
      if (id === 'bad-id') throw makeCastError();
      return products.find((p) => p._id === id) || null;
    };
    Product.findByIdAndUpdate = async (id, update) => {
      if (id === 'bad-id') throw makeCastError();
      const idx = products.findIndex((p) => p._id === id);
      if (idx === -1) return null;
      if (update.$inc && typeof update.$inc.stock === 'number') {
        products[idx].stock += update.$inc.stock;
      } else {
        products[idx] = { ...products[idx], ...update };
      }
      return products[idx];
    };
    Product.findByIdAndDelete = async (id) => {
      if (id === 'bad-id') throw makeCastError();
      const idx = products.findIndex((p) => p._id === id);
      if (idx === -1) return null;
      return products.splice(idx, 1)[0];
    };

    Cart.findOne = async ({ userName, productId }) =>
      carts.find((c) => c.userName === userName && c.productId === productId) || null;
    Cart.create = async (doc) => {
      const item = {
        _id: `607f1f77bcf86cd7994390${seq++}`,
        addedAt: new Date().toISOString(),
        ...doc,
        async save() {
          return this;
        }
      };
      carts.push(item);
      return item;
    };
    Cart.find = ({ userName }) => ({
      populate: async () =>
        carts
          .filter((c) => c.userName === userName)
          .map((c) => ({ ...c, productId: products.find((p) => p._id === c.productId) }))
    });
    Cart.findById = async (id) => {
      if (id === 'bad-id') throw makeCastError();
      return carts.find((c) => c._id === id) || null;
    };
    Cart.findByIdAndDelete = async (id) => {
      if (id === 'bad-id') throw makeCastError();
      const idx = carts.findIndex((c) => c._id === id);
      if (idx === -1) return null;
      return carts.splice(idx, 1)[0];
    };
    Cart.deleteMany = async ({ userName }) => {
      const beforeCount = carts.length;
      carts = carts.filter((c) => c.userName !== userName);
      return { deletedCount: beforeCount - carts.length };
    };

    Order.create = async (doc) => {
      const item = { _id: `707f1f77bcf86cd7994390${seq++}`, orderDate: new Date().toISOString(), ...doc };
      orders.push(item);
      return item;
    };
    Order.find = () => ({
      sort: async () => [...orders].reverse()
    });
    Order.findById = async (id) => {
      if (id === 'bad-id') throw makeCastError();
      return orders.find((o) => o._id === id) || null;
    };
    Order.findByIdAndUpdate = async (id, updates) => {
      if (id === 'bad-id') throw makeCastError();
      const idx = orders.findIndex((o) => o._id === id);
      if (idx === -1) return null;
      orders[idx] = { ...orders[idx], ...updates };
      return orders[idx];
    };
  });

  describe('Module 4 - API Quality & Error Handling', () => {
    it('returns 200 on health check', async () => {
      const res = await request('GET', '/');
      assert.equal(res.status, 200);
      assert.equal(res.body.status, 'ok');
    });

    it('returns 404 for unknown routes', async () => {
      const res = await request('GET', '/api/nonexistent');
      assert.equal(res.status, 404);
    });

    it('returns 400 JSON for malformed JSON payloads', async () => {
      const res = await request('POST', '/api/products', null, '{"productName":');
      assert.equal(res.status, 400);
      assert.equal(res.body.message, 'Invalid JSON payload');
    });

    it('returns 500 when an unexpected database error occurs', async () => {
      Product.find = async () => {
        throw new Error('Database connection lost');
      };
      const res = await request('GET', '/api/products');
      assert.equal(res.status, 500);
      assert.equal(res.body.message, 'Database connection lost');
    });
  });

  describe('Module 1 - Product Management', () => {
    it('supports full product CRUD and validation', async () => {
      const invalid = await request('POST', '/api/products', { productName: 'Desk', category: 'Home', price: 0 });
      assert.equal(invalid.status, 400);

      const created = await request('POST', '/api/products', {
        productName: 'Gaming Mouse',
        category: 'Electronics',
        price: 50,
        stock: 10
      });
      assert.equal(created.status, 201);
      const id = created.body._id;

      const list = await request('GET', '/api/products');
      assert.equal(list.status, 200);
      assert.equal(list.body.length, 2);

      const emptyUpdate = await request('PUT', `/api/products/${id}`, {});
      assert.equal(emptyUpdate.status, 400);

      const updated = await request('PUT', `/api/products/${id}`, { price: 45 });
      assert.equal(updated.status, 200);
      assert.equal(updated.body.price, 45);

      const badId = await request('GET', '/api/products/bad-id');
      assert.equal(badId.status, 400);

      const deleted = await request('DELETE', `/api/products/${id}`);
      assert.equal(deleted.status, 200);

      const missing = await request('GET', `/api/products/${id}`);
      assert.equal(missing.status, 404);
    });
  });

  describe('Module 2 - Shopping Cart Management', () => {
    it('validates stock and manages cart lifecycle', async () => {
      const prodId = products[0]._id;

      const overStock = await request('POST', '/api/cart', { userName: 'aviral', productId: prodId, quantity: 99 });
      assert.equal(overStock.status, 400);

      const added = await request('POST', '/api/cart', { userName: 'aviral', productId: prodId, quantity: 2 });
      assert.equal(added.status, 201);

      const cart = await request('GET', '/api/cart/aviral');
      assert.equal(cart.status, 200);
      assert.equal(cart.body[0].productId.productName, 'Mechanical Keyboard');

      const updated = await request('PUT', `/api/cart/${added.body._id}`, { quantity: 4 });
      assert.equal(updated.status, 200);
      assert.equal(updated.body.quantity, 4);

      const removed = await request('DELETE', `/api/cart/${added.body._id}`);
      assert.equal(removed.status, 200);
    });
  });

  describe('Module 3 - Order Management', () => {
    it('calculates totals, reduces stock, and updates status', async () => {
      const prodId = products[0]._id;

      const dupOverStock = await request('POST', '/api/orders', {
        userName: 'aviral',
        products: [
          { productId: prodId, quantity: 3 },
          { productId: prodId, quantity: 3 }
        ]
      });
      assert.equal(dupOverStock.status, 400);
      assert.equal(products[0].stock, 5);

      const placed = await request('POST', '/api/orders', {
        userName: 'aviral',
        products: [{ productId: prodId, quantity: 2 }]
      });
      assert.equal(placed.status, 201);
      assert.equal(placed.body.totalAmount, 200);
      assert.equal(placed.body.orderStatus, 'Placed');
      assert.equal(products[0].stock, 3);

      const invalidStatus = await request('PUT', `/api/orders/${placed.body._id}/status`, { orderStatus: 'Placed' });
      assert.equal(invalidStatus.status, 400);

      const shipped = await request('PUT', `/api/orders/${placed.body._id}/status`, { orderStatus: 'Shipped' });
      assert.equal(shipped.status, 200);
      assert.equal(shipped.body.orderStatus, 'Shipped');

      const allOrders = await request('GET', '/api/orders');
      assert.equal(allOrders.status, 200);
      assert.equal(allOrders.body.length, 1);
    });
  });
});
