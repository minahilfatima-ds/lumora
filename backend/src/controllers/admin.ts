import { Coupon, Order, Product, User } from '../models/index.js';
import { cancelOrder } from '../services/orders.js';
import * as v from '../validators/index.js';
import { HttpError, wrap, must, oid, escapeRegex } from '../utils/http.js';

export const stats = wrap(async (_req, res) => {
  const [revenue, orders, customers, products, recent, best, daily] = await Promise.all([
    Order.aggregate([{ $match: { paymentStatus: 'paid', status: { $ne: 'cancelled' } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Order.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments({ active: true }),
    Order.find().sort({ createdAt: -1 }).limit(6),
    Product.find({ active: true, sold: { $gt: 0 } }).sort({ sold: -1 }).limit(5),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: new Date(Date.now() - 13 * 864e5) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Karachi' } }, total: { $sum: '$total' } } },
      { $sort: { _id: 1 } },
    ]),
  ]);
  res.json({ revenue: revenue[0]?.total ?? 0, orders, customers, products, recent, best, daily });
});

export const allOrders = wrap(async (req, res) => {
  const filter: Record<string, any> = req.query.status ? { status: String(req.query.status) } : {};
  res.json({ items: await Order.find(filter).sort({ createdAt: -1 }).limit(200) });
});

export const updateOrder = wrap(async (req, res) => {
  const id = oid(req.params.id, 'Order');
  const data = v.orderUpdate.parse(req.body);
  let order = must(await Order.findById(id), 'Order');
  if (data.status === 'cancelled' && order.status !== 'cancelled') order = (await cancelOrder(id, ['pending', 'processing', 'shipped'])) as unknown as typeof order;
  else if (data.status && data.status !== order.status) {
    if (order.status === 'cancelled') throw new HttpError(409, 'Cancelled orders cannot be reopened');
    order.status = data.status;
  }
  if (data.paymentStatus) order.paymentStatus = data.paymentStatus;
  await order.save();
  res.json({ order });
});

export const customers = wrap(async (req, res) => {
  const rx = new RegExp(escapeRegex(String(req.query.search ?? '').slice(0, 60)), 'i');
  res.json({ items: await User.find({ role: 'customer', $or: [{ name: rx }, { email: rx }] }).select('name email phone createdAt').sort({ createdAt: -1 }).limit(200) });
});

export const customerOrders = wrap(async (req, res) => {
  res.json({ items: await Order.find({ user: oid(req.params.id) }).sort({ createdAt: -1 }) });
});

export const coupons = wrap(async (_req, res) => { res.json({ items: await Coupon.find().sort({ createdAt: -1 }) }); });
export const createCoupon = wrap(async (req, res) => { res.status(201).json({ coupon: await Coupon.create(v.coupon.parse(req.body)) }); });
export const deleteCoupon = wrap(async (req, res) => {
  must(await Coupon.findByIdAndDelete(oid(req.params.id)), 'Coupon');
  res.json({ ok: true });
});
