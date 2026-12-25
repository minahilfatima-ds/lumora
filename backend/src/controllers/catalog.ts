import { isValidObjectId } from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { Category, Order, Product, Review, Subscriber } from '../models/index.js';
import * as v from '../validators/index.js';
import { HttpError, wrap, must, oid, slugify, escapeRegex } from '../utils/http.js';

const list = (q: unknown) => String(q ?? '').split(',').map((s) => s.trim()).filter(Boolean);

export const getProducts = wrap(async (req, res) => {
  const q = req.query;
  const filter: Record<string, any> = { active: true };
  const slugs = list(q.category);
  if (slugs.includes('sale')) filter.$expr = { $gt: ['$compareAtPrice', '$price'] };
  const real = slugs.filter((s) => s !== 'sale' && s !== 'new-arrivals');
  if (real.length) filter.category = { $in: (await Category.find({ slug: { $in: real } })).map((c) => c._id) };
  if (slugs.includes('new-arrivals')) filter.createdAt = { $gte: new Date(Date.now() - 45 * 864e5) };
  if (q.search) {
    const rx = new RegExp(escapeRegex(String(q.search).slice(0, 60)), 'i');
    filter.$or = [{ name: rx }, { description: rx }];
  }
  const min = Number(q.min), max = Number(q.max);
  if (min > 0 || max > 0) filter.price = { ...(min > 0 && { $gte: min }), ...(max > 0 && { $lte: max }) };
  if (q.size) filter.sizes = { $in: list(q.size) };
  if (q.color) filter['colors.name'] = { $in: list(q.color) };
  if (q.inStock === 'true') filter.stock = { $gt: 0 };
  if (q.featured === 'true') filter.featured = true;
  if (q.ids) filter._id = { $in: list(q.ids).filter((i) => isValidObjectId(i)) };

  const sorts: Record<string, any> = { newest: { createdAt: -1 }, popular: { sold: -1 }, 'price-asc': { price: 1 }, 'price-desc': { price: -1 } };
  const sort = sorts[String(q.sort)] ?? sorts.newest;
  const limit = Math.min(Math.max(Number(q.limit) || 12, 1), 48);
  const page = Math.max(Number(q.page) || 1, 1);
  const [items, total] = await Promise.all([
    Product.find(filter).sort({ ...sort, _id: 1 }).skip((page - 1) * limit).limit(limit).populate('category', 'name slug'),
    Product.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

export const getProduct = wrap(async (req, res) => {
  const key = String(req.params.id);
  const product = must(await Product.findOne({ ...(isValidObjectId(key) ? { _id: key } : { slug: key }), active: true }).populate('category', 'name slug'), 'Product');
  res.json({ product });
});

export const createProduct = wrap(async (req, res) => {
  const data = v.product.parse(req.body);
  must(await Category.findById(data.category), 'Category');
  let slug = slugify(data.name);
  if (await Product.exists({ slug })) slug += `-${Date.now().toString(36)}`;
  res.status(201).json({ product: await Product.create({ ...data, slug }) });
});

export const updateProduct = wrap(async (req, res) => {
  const data = v.product.parse(req.body);
  res.json({ product: must(await Product.findByIdAndUpdate(oid(req.params.id), data, { new: true }), 'Product') });
});

/** Soft delete so past orders keep their product references. */
export const deleteProduct = wrap(async (req, res) => {
  must(await Product.findByIdAndUpdate(oid(req.params.id), { active: false }), 'Product');
  res.json({ ok: true });
});

export const getCategories = wrap(async (_req, res) => { res.json({ items: await Category.find().sort({ name: 1 }) }); });
export const createCategory = wrap(async (req, res) => {
  const data = v.category.parse(req.body);
  const slug = slugify(data.name);
  if (['sale', 'new-arrivals'].includes(slug)) throw new HttpError(400, 'That name is reserved');
  res.status(201).json({ category: await Category.create({ ...data, slug }) });
});
export const updateCategory = wrap(async (req, res) => {
  res.json({ category: must(await Category.findByIdAndUpdate(oid(req.params.id), v.category.parse(req.body), { new: true }), 'Category') });
});
export const deleteCategory = wrap(async (req, res) => {
  const id = oid(req.params.id);
  if (await Product.exists({ category: id, active: true })) throw new HttpError(409, 'Move or delete this category’s products first');
  must(await Category.findByIdAndDelete(id), 'Category');
  res.json({ ok: true });
});

async function recalcRating(productId: any) {
  const reviews = await Review.find({ product: productId, approved: true });
  await Product.updateOne({ _id: productId }, { reviewCount: reviews.length, rating: reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0 });
}

export const getReviews = wrap(async (req, res) => {
  res.json({ items: await Review.find({ product: oid(req.params.id), approved: true }).select('name rating comment createdAt').sort({ createdAt: -1 }).limit(50) });
});
export const createReview = wrap(async (req, res) => {
  const product = must(await Product.findById(oid(req.params.id)), 'Product');
  const data = v.review.parse(req.body);
  if (!(await Order.exists({ user: req.user!.id, 'items.product': product._id, status: 'delivered' }))) {
    throw new HttpError(403, 'You can review a piece once your order of it has been delivered');
  }
  await Review.create({ ...data, product: product._id, user: req.user!.id, name: req.user!.name });
  res.status(201).json({ message: 'Thank you. Your review will appear once approved.' });
});
export const allReviews = wrap(async (_req, res) => {
  res.json({ items: await Review.find().populate('product', 'name slug').sort({ createdAt: -1 }).limit(200) });
});
export const moderateReview = wrap(async (req, res) => {
  const review = must(await Review.findByIdAndUpdate(oid(req.params.id), { approved: req.body?.approved === true }, { new: true }), 'Review');
  await recalcRating(review.product);
  res.json({ review });
});
export const deleteReview = wrap(async (req, res) => {
  const review = must(await Review.findByIdAndDelete(oid(req.params.id)), 'Review');
  await recalcRating(review.product);
  res.json({ ok: true });
});

export const subscribe = wrap(async (req, res) => {
  const { email } = v.forgot.parse(req.body);
  await Subscriber.updateOne({ email }, { email }, { upsert: true });
  res.status(201).json({ message: 'You’re on the list.' });
});

export const uploadImage = wrap(async (req, res) => {
  if (!env.cloudinary.api_secret) throw new HttpError(503, 'Cloudinary is not configured. Paste an image URL instead.');
  const file = req.file;
  if (!file || !/^image\/(jpeg|png|webp|avif)$/.test(file.mimetype)) throw new HttpError(400, 'Choose a JPG, PNG, WebP or AVIF image');
  cloudinary.config(env.cloudinary);
  const result = await cloudinary.uploader.upload(`data:${file.mimetype};base64,${file.buffer.toString('base64')}`, { folder: 'lumora' });
  res.status(201).json({ url: result.secure_url });
});
