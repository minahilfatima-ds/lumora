import crypto from 'node:crypto';
import Stripe from 'stripe';
import { env } from '../config/env.js';
import { Coupon, Order, Product } from '../models/index.js';
import { HttpError } from '../utils/http.js';

export const stripe = env.stripeKey ? new Stripe(env.stripeKey) : null;

export const SHIPPING = { standard: 250, express: 600 } as const;
export const FREE_SHIPPING_OVER = 10000;

type Line = { productId: string; size: string; color: string; quantity: number };

/** Every price, discount and total is calculated here from database values. */
export async function priceCart(lines: Line[], couponCode: string | undefined, method: keyof typeof SHIPPING) {
  const products = await Product.find({ _id: { $in: lines.map((l) => l.productId) }, active: true });
  const wanted = new Map<string, number>();
  const items = lines.map((l) => {
    const p = products.find((x) => x.id === l.productId);
    if (!p) throw new HttpError(400, 'A product in your bag is no longer available');
    if (p.sizes.length && !p.sizes.includes(l.size)) throw new HttpError(400, `Choose a valid size for ${p.name}`);
    if (p.colors.length && !p.colors.some((c) => c.name === l.color)) throw new HttpError(400, `Choose a valid colour for ${p.name}`);
    wanted.set(p.id, (wanted.get(p.id) ?? 0) + l.quantity);
    if (wanted.get(p.id)! > p.stock) throw new HttpError(409, `Only ${p.stock} of ${p.name} left`);
    return { product: p._id, name: p.name, slug: p.slug, image: p.images[0], size: l.size, color: l.color, price: p.price, quantity: l.quantity };
  });
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);

  let discount = 0;
  let coupon = '';
  if (couponCode?.trim()) {
    const c = await Coupon.findOne({ code: couponCode.trim().toUpperCase(), active: true });
    if (!c || (c.expiresAt && c.expiresAt < new Date())) throw new HttpError(400, 'That coupon is not valid');
    if (subtotal < c.minSubtotal) throw new HttpError(400, `This coupon needs a minimum spend of ${c.minSubtotal}`);
    discount = Math.min(subtotal, c.type === 'percent' ? Math.round((subtotal * c.value) / 100) : c.value);
    coupon = c.code;
  }
  const shipping = method === 'standard' && subtotal - discount >= FREE_SHIPPING_OVER ? 0 : SHIPPING[method];
  return { items, subtotal, discount, shipping, total: subtotal - discount + shipping, coupon };
}

/** Reserves stock with conditional updates so two shoppers cannot buy the last item. */
export async function reserveStock(items: { product: unknown; quantity: number; name: string }[]) {
  const done: typeof items = [];
  for (const i of items) {
    const r = await Product.updateOne({ _id: i.product, stock: { $gte: i.quantity } }, { $inc: { stock: -i.quantity, sold: i.quantity } });
    if (!r.modifiedCount) {
      await releaseStock(done);
      throw new HttpError(409, `${i.name} just sold out`);
    }
    done.push(i);
  }
}

export async function releaseStock(items: { product?: any; quantity?: number | null }[]) {
  await Promise.all(items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity!, sold: -i.quantity! } })));
}

export const orderNumber = () => `LM-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

/** Cancels once only; the status filter stops stock being returned twice. */
export async function cancelOrder(id: string, allowed: string[]) {
  const filter: Record<string, any> = { _id: id, status: { $in: allowed } };
  const order = await Order.findOneAndUpdate(filter, { status: 'cancelled' }, { new: true });
  if (!order) throw new HttpError(409, 'This order can no longer be cancelled');
  await releaseStock(order.items);
  if (stripe && order.stripeSessionId && order.paymentStatus === 'unpaid') {
    await stripe.checkout.sessions.expire(order.stripeSessionId).catch(() => {});
  }
  return order;
}
