/** End-to-end API tests. Needs a MongoDB; uses and drops the database in TEST_MONGODB_URI. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import mongoose from 'mongoose';

const uri = process.env.TEST_MONGODB_URI ?? 'mongodb://127.0.0.1:27017/lumora_test';
if (!uri.includes('test')) throw new Error('TEST_MONGODB_URI must point at a test database');
process.env.MONGODB_URI = uri;
let base = '', server: any;

before(async () => {
  execFileSync('npx', ['tsx', 'src/seed.ts', '--reset'], { env: { ...process.env, MONGODB_URI: uri, ADMIN_EMAIL: 'admin@test.local', ADMIN_PASSWORD: 'Admin12345' } });
  const { app } = await import('../src/app.js');
  await mongoose.connect(uri);
  await mongoose.syncIndexes();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => { server.close(); await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

async function call(method: string, path: string, body?: unknown, cookie = '', headers: Record<string, string> = {}) {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', cookie, ...headers }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: (await r.json()) as any, cookie: r.headers.get('set-cookie')?.split(';')[0] ?? '' };
}

let customer = '', admin = '', product: any, orderId = '';
const checkout = (items: unknown[], extra = {}) => ({ items, customer: { fullName: 'Test Buyer', email: 'b@test.local', phone: '03001234567' }, shippingAddress: { line1: '12 Mall Road', city: 'Lahore', postalCode: '54000' }, paymentMethod: 'cod', ...extra });

test('signup ignores a client-supplied role', async () => {
  const r = await call('POST', '/auth/register', { name: 'Buyer', email: 'b@test.local', password: 'Passw0rd1', role: 'admin' });
  assert.equal(r.status, 201); assert.equal(r.data.user.role, 'customer'); customer = r.cookie;
});
test('rejects duplicate email, weak password and wrong password', async () => {
  assert.equal((await call('POST', '/auth/register', { name: 'Buyer', email: 'b@test.local', password: 'Passw0rd1' })).status, 409);
  assert.equal((await call('POST', '/auth/register', { name: 'Buyer', email: 'c@test.local', password: 'short' })).status, 400);
  assert.equal((await call('POST', '/auth/login', { email: 'b@test.local', password: 'nope' })).status, 401);
});
test('admin routes are closed to guests and customers', async () => {
  assert.equal((await call('GET', '/admin/stats')).status, 401);
  assert.equal((await call('GET', '/admin/stats', undefined, customer)).status, 403);
  assert.equal((await call('DELETE', '/products/000000000000000000000000', undefined, customer)).status, 403);
  admin = (await call('POST', '/auth/login', { email: 'admin@test.local', password: 'Admin12345' })).cookie;
  assert.equal((await call('GET', '/admin/stats', undefined, admin)).status, 200);
});
test('filters and sorting work', async () => {
  const men = await call('GET', '/products?category=men&sort=price-asc&limit=48');
  assert.ok(men.data.total >= 7);
  assert.ok(men.data.items.every((p: any) => p.category.slug === 'men'));
  const prices = men.data.items.map((p: any) => p.price);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  const sale = await call('GET', '/products?category=sale&limit=48');
  assert.ok(sale.data.items.length && sale.data.items.every((p: any) => p.compareAtPrice > p.price));
  assert.ok((await call('GET', '/products?size=42&color=Brown&inStock=true&max=20000')).data.total >= 1);
  assert.equal((await call('GET', '/products?search=(((')).status, 200);
});
test('cart add, update, remove', async () => {
  product = (await call('GET', '/products/essential-crew-tee')).data.product;
  const key = { productId: product._id, size: 'M', color: 'Black' };
  assert.equal((await call('POST', '/cart/items', { ...key, quantity: 2 }, customer)).data.items[0].quantity, 2);
  assert.equal((await call('PUT', '/cart/items', { ...key, quantity: 3 }, customer)).data.items[0].quantity, 3);
  assert.equal((await call('DELETE', '/cart/items', key, customer)).data.items.length, 0);
});
test('server calculates totals and reserves stock', async () => {
  const items = [{ productId: product._id, size: 'M', color: 'Black', quantity: 2, price: 1 }];
  const r = await call('POST', '/orders', checkout(items, { coupon: 'welcome10', total: 1 }), customer);
  assert.equal(r.status, 201);
  assert.equal(r.data.order.subtotal, product.price * 2);
  assert.equal(r.data.order.discount, Math.round(product.price * 0.2));
  assert.equal(r.data.order.total, product.price * 2 - r.data.order.discount + 250);
  orderId = r.data.order._id;
  assert.equal((await call('GET', `/products/${product._id}`)).data.product.stock, product.stock - 2);
});
test('rejects bad coupon, bad variant and overselling', async () => {
  const ok = { productId: product._id, size: 'M', color: 'Black', quantity: 1 };
  assert.equal((await call('POST', '/coupons/validate', { items: [ok], coupon: 'NOPE' })).status, 400);
  assert.equal((await call('POST', '/orders', checkout([{ ...ok, size: 'XXXL' }]), customer)).status, 400);
  const lamp = (await call('GET', '/products/atelier-desk-lamp')).data.product;
  assert.equal((await call('POST', '/orders', checkout([{ productId: lamp._id, color: 'Ivory', quantity: 1 }]), customer)).status, 409);
});
test('orders are private and cancelling restores stock once', async () => {
  const other = (await call('POST', '/auth/register', { name: 'Other', email: 'o@test.local', password: 'Passw0rd1' })).cookie;
  assert.equal((await call('GET', `/orders/${orderId}`, undefined, other)).status, 404);
  assert.equal((await call('POST', `/orders/${orderId}/cancel`, {}, customer)).status, 200);
  assert.equal((await call('POST', `/orders/${orderId}/cancel`, {}, customer)).status, 409);
  assert.equal((await call('GET', `/products/${product._id}`)).data.product.stock, product.stock);
});
test('reviews need a delivered order and admin approval', async () => {
  const review = { rating: 5, comment: 'Lovely fabric.' };
  assert.equal((await call('POST', `/products/${product._id}/reviews`, review, customer)).status, 403);
  const o = await call('POST', '/orders', checkout([{ productId: product._id, size: 'M', color: 'Black', quantity: 1 }]), customer);
  await call('PATCH', `/admin/orders/${o.data.order._id}`, { status: 'delivered', paymentStatus: 'paid' }, admin);
  assert.equal((await call('POST', `/products/${product._id}/reviews`, review, customer)).status, 201);
  assert.equal((await call('GET', `/products/${product._id}/reviews`)).data.items.length, 0);
  const all = await call('GET', '/admin/reviews', undefined, admin);
  await call('PATCH', `/admin/reviews/${all.data.items[0]._id}`, { approved: true }, admin);
  assert.equal((await call('GET', `/products/${product._id}`)).data.product.reviewCount, 1);
});
test('wishlist, address and foreign-origin protection', async () => {
  assert.equal((await call('POST', `/wishlist/${product._id}`, {}, customer)).data.items.length, 1);
  assert.equal((await call('DELETE', `/wishlist/${product._id}`, undefined, customer)).data.items.length, 0);
  const a = await call('POST', '/addresses', { label: 'Home', fullName: 'Test Buyer', phone: '03001234567', line1: '12 Mall Road', city: 'Lahore', postalCode: '54000' }, customer);
  assert.equal(a.status, 201);
  assert.equal((await call('POST', '/newsletter', { email: 'n@test.local' }, '', { origin: 'https://evil.example' })).status, 403);
});
