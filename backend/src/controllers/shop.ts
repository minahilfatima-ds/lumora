import { env } from '../config/env.js';
import { Address, Order, Product, User, Wishlist } from '../models/index.js';
import { priceCart, reserveStock, releaseStock, orderNumber, cancelOrder, stripe } from '../services/orders.js';
import * as v from '../validators/index.js';
import { HttpError, wrap, must, oid } from '../utils/http.js';

/* Cart */
async function cartResponse(userId: string) {
  const user = must(await User.findById(userId).populate('cart.product'), 'User');
  return {
    items: user.cart.filter((l: any) => l.product?.active).map((l: any) => ({
      productId: l.product.id, slug: l.product.slug, name: l.product.name, image: l.product.images[0], price: l.product.price, stock: l.product.stock,
      size: l.size, color: l.color, quantity: l.quantity,
    })),
  };
}
const same = (a: any, b: { productId: string; size: string; color: string }) => String(a.product) === b.productId && a.size === b.size && a.color === b.color;

export const getCart = wrap(async (req, res) => { res.json(await cartResponse(req.user!.id)); });

export const addToCart = wrap(async (req, res) => {
  const data = v.line.parse(req.body);
  const user = must(await User.findById(req.user!.id), 'User');
  const existing = user.cart.find((l) => same(l, data));
  const quantity = Math.min(10, (existing?.quantity ?? 0) + data.quantity);
  await priceCart([{ ...data, quantity }], undefined, 'standard'); // validates variant and stock
  if (existing) existing.quantity = quantity;
  else user.cart.push({ product: data.productId, size: data.size, color: data.color, quantity });
  await user.save();
  res.json(await cartResponse(user.id));
});

export const updateCart = wrap(async (req, res) => {
  const data = v.line.parse(req.body);
  const user = must(await User.findById(req.user!.id), 'User');
  const existing = must(user.cart.find((l) => same(l, data)), 'Item');
  await priceCart([data], undefined, 'standard');
  existing.quantity = data.quantity;
  await user.save();
  res.json(await cartResponse(user.id));
});

export const removeFromCart = wrap(async (req, res) => {
  const data = v.lineKey.parse(req.body);
  await User.updateOne({ _id: req.user!.id }, { $pull: { cart: { product: data.productId, size: data.size, color: data.color } } });
  res.json(await cartResponse(req.user!.id));
});

/* Wishlist */
async function wishlistResponse(userId: string) {
  const list = await Wishlist.findOne({ user: userId }).populate({ path: 'products', match: { active: true } });
  return { items: list?.products ?? [] };
}
export const getWishlist = wrap(async (req, res) => { res.json(await wishlistResponse(req.user!.id)); });
export const addWishlist = wrap(async (req, res) => {
  const id = oid(req.params.id, 'Product');
  must(await Product.exists({ _id: id, active: true }), 'Product');
  await Wishlist.updateOne({ user: req.user!.id }, { $addToSet: { products: id } }, { upsert: true });
  res.json(await wishlistResponse(req.user!.id));
});
export const removeWishlist = wrap(async (req, res) => {
  await Wishlist.updateOne({ user: req.user!.id }, { $pull: { products: oid(req.params.id) } });
  res.json(await wishlistResponse(req.user!.id));
});

/* Addresses */
const addresses = (user: string) => Address.find({ user }).sort({ createdAt: -1 });
export const getAddresses = wrap(async (req, res) => { res.json({ items: await addresses(req.user!.id) }); });
export const addAddress = wrap(async (req, res) => {
  await Address.create({ ...v.address.parse(req.body), user: req.user!.id });
  res.status(201).json({ items: await addresses(req.user!.id) });
});
export const deleteAddress = wrap(async (req, res) => {
  must(await Address.findOneAndDelete({ _id: oid(req.params.id), user: req.user!.id }), 'Address');
  res.json({ items: await addresses(req.user!.id) });
});

/* Checkout */
export const getQuote = wrap(async (req, res) => {
  const data = v.quote.parse(req.body);
  res.json({ ...(await priceCart(data.items, data.coupon, data.shippingMethod)), stripeEnabled: !!stripe });
});

export const createOrder = wrap(async (req, res) => {
  const data = v.order.parse(req.body);
  if (data.paymentMethod === 'stripe' && !stripe) throw new HttpError(503, 'Card payment is not configured. Choose Cash on Delivery.');
  const priced = await priceCart(data.items, data.coupon, data.shippingMethod);
  await reserveStock(priced.items);
  let order;
  try {
    order = await Order.create({ ...priced, number: orderNumber(), user: req.user!.id, customer: data.customer, shippingAddress: data.shippingAddress, shippingMethod: data.shippingMethod, paymentMethod: data.paymentMethod });
  } catch (e) {
    await releaseStock(priced.items);
    throw e;
  }

  let paymentUrl: string | null = null;
  if (data.paymentMethod === 'stripe') {
    try {
      // Stripe hosts the card form, so card details never reach this server.
      const session = await stripe!.checkout.sessions.create({
        mode: 'payment',
        customer_email: data.customer.email,
        line_items: [{ quantity: 1, price_data: { currency: env.currency, unit_amount: order.total! * 100, product_data: { name: `LUMORA order ${order.number}` } } }],
        success_url: `${env.clientUrl}/account/orders/${order.id}?paid={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.clientUrl}/account/orders/${order.id}`,
      });
      order.stripeSessionId = session.id;
      await order.save();
      paymentUrl = session.url;
    } catch (e) {
      await cancelOrder(order.id, ['pending']);
      console.error(e);
      throw new HttpError(502, 'Could not start card payment. Please try again.');
    }
  }
  await User.updateOne({ _id: req.user!.id }, { cart: [] });
  res.status(201).json({ order, paymentUrl });
});

export const myOrders = wrap(async (req, res) => { res.json({ items: await Order.find({ user: req.user!.id }).sort({ createdAt: -1 }) }); });

export const getOrder = wrap(async (req, res) => {
  const order = must(await Order.findById(oid(req.params.id, 'Order')), 'Order');
  if (String(order.user) !== req.user!.id && req.user!.role !== 'admin') throw new HttpError(404, 'Order not found');
  // Confirm payment with Stripe itself; the redirect URL alone proves nothing.
  if (stripe && order.stripeSessionId && order.paymentStatus === 'unpaid' && order.status !== 'cancelled') {
    const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId).catch(() => null);
    if (session?.payment_status === 'paid') {
      order.paymentStatus = 'paid';
      order.status = 'processing';
      await order.save();
    }
  }
  res.json({ order });
});

export const cancelMyOrder = wrap(async (req, res) => {
  const order = must(await Order.findOne({ _id: oid(req.params.id), user: req.user!.id }), 'Order');
  if (order.paymentStatus === 'paid') throw new HttpError(409, 'Paid orders are cancelled by our team. Please contact us.');
  res.json({ order: await cancelOrder(order.id, ['pending', 'processing']) });
});
