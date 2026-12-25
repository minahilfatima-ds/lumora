import mongoose, { Schema, model } from 'mongoose';

const ref = (name: string, required = true) => ({ type: Schema.Types.ObjectId, ref: name, required });
const opts = { timestamps: true };

const lineSchema = new Schema(
  { product: ref('Product'), size: { type: String, default: '' }, color: { type: String, default: '' }, quantity: { type: Number, min: 1, max: 10, required: true } },
  { _id: false },
);

export const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  phone: { type: String, default: '' },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  tokenVersion: { type: Number, default: 0 },
  resetTokenHash: { type: String, select: false },
  resetTokenExpires: { type: Date, select: false },
  cart: [lineSchema],
}, opts));

export const Category = model('Category', new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, default: '' },
  image: { type: String, default: '' },
}, opts));

const productSchema = new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  details: [String],
  price: { type: Number, required: true, min: 0 },
  compareAtPrice: { type: Number, default: 0, min: 0 },
  category: ref('Category'),
  images: { type: [String], validate: (v: string[]) => v.length > 0 },
  sizes: [String],
  colors: [{ _id: false, name: String, hex: String }],
  stock: { type: Number, required: true, min: 0 },
  featured: { type: Boolean, default: false },
  active: { type: Boolean, default: true },
  sold: { type: Number, default: 0 },
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
}, opts);
productSchema.index({ category: 1, price: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ sold: -1 });
export const Product = model('Product', productSchema);

export const Address = model('Address', new Schema({
  user: { ...ref('User'), index: true },
  label: { type: String, default: 'Home' },
  fullName: String, phone: String, line1: String, city: String, postalCode: String,
}, opts));

export const Wishlist = model('Wishlist', new Schema({
  user: { ...ref('User'), unique: true },
  products: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
}, opts));

export const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const;
export const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded'] as const;

const orderSchema = new Schema({
  number: { type: String, required: true, unique: true },
  user: { ...ref('User'), index: true },
  items: [{ _id: false, product: ref('Product'), name: String, slug: String, image: String, size: String, color: String, price: Number, quantity: Number }],
  customer: { fullName: String, email: String, phone: String },
  shippingAddress: { line1: String, city: String, postalCode: String },
  subtotal: Number, discount: Number, shipping: Number, total: Number,
  coupon: { type: String, default: '' },
  shippingMethod: { type: String, enum: ['standard', 'express'], default: 'standard' },
  paymentMethod: { type: String, enum: ['cod', 'stripe'], required: true },
  paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'unpaid' },
  status: { type: String, enum: ORDER_STATUSES, default: 'pending' },
  stripeSessionId: String,
}, opts);
orderSchema.index({ createdAt: -1 });
export const Order = model('Order', orderSchema);

const reviewSchema = new Schema({
  product: ref('Product'),
  user: ref('User'),
  name: String,
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, required: true },
  approved: { type: Boolean, default: false },
}, opts);
reviewSchema.index({ product: 1, user: 1 }, { unique: true });
export const Review = model('Review', reviewSchema);

export const Coupon = model('Coupon', new Schema({
  code: { type: String, required: true, unique: true, uppercase: true },
  type: { type: String, enum: ['percent', 'fixed'], required: true },
  value: { type: Number, required: true, min: 0 },
  minSubtotal: { type: Number, default: 0 },
  expiresAt: Date,
  active: { type: Boolean, default: true },
}, opts));

export const Subscriber = model('Subscriber', new Schema({ email: { type: String, required: true, unique: true, lowercase: true } }, opts));

export default mongoose;
