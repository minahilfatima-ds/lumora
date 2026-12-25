import { z } from 'zod';

const id = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');
const email = z.string().trim().toLowerCase().email();
const password = z.string().min(8, 'Use at least 8 characters').max(72)
  .regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number');
const phone = z.string().trim().regex(/^\+?[0-9\s-]{10,16}$/, 'Enter a valid phone number');
const imageUrl = z.string().url().startsWith('https://');

export const register = z.object({ name: z.string().trim().min(2).max(60), email, password });
export const login = z.object({ email, password: z.string().min(1).max(72), remember: z.boolean().optional() });
export const forgot = z.object({ email });
export const reset = z.object({ token: z.string().min(20), password });
export const profile = z.object({ name: z.string().trim().min(2).max(60), phone: phone.or(z.literal('')) });
export const changePassword = z.object({ current: z.string().min(1), password });
export const address = z.object({
  label: z.string().trim().min(1).max(30), fullName: z.string().trim().min(2), phone,
  line1: z.string().trim().min(5).max(200), city: z.string().trim().min(2), postalCode: z.string().trim().regex(/^\d{4,10}$/, 'Digits only'),
});
export const line = z.object({ productId: id, size: z.string().max(20).default(''), color: z.string().max(30).default(''), quantity: z.number().int().min(1).max(10) });
export const lineKey = line.omit({ quantity: true });
export const quote = z.object({ items: z.array(line).min(1).max(40), coupon: z.string().max(30).optional(), shippingMethod: z.enum(['standard', 'express']).default('standard') });
export const order = quote.extend({
  customer: z.object({ fullName: z.string().trim().min(2), email, phone }),
  shippingAddress: address.pick({ line1: true, city: true, postalCode: true }),
  paymentMethod: z.enum(['cod', 'stripe']),
});
export const product = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(2000),
  details: z.array(z.string().max(200)).default([]),
  price: z.number().int().positive(),
  compareAtPrice: z.number().int().min(0).default(0),
  category: id,
  images: z.array(imageUrl).min(1).max(8),
  sizes: z.array(z.string().max(20)).default([]),
  colors: z.array(z.object({ name: z.string().min(1).max(30), hex: z.string().regex(/^#[0-9a-f]{6}$/i) })).default([]),
  stock: z.number().int().min(0),
  featured: z.boolean().default(false),
});
export const category = z.object({ name: z.string().trim().min(2).max(40), description: z.string().max(300).default(''), image: imageUrl.or(z.literal('')).default('') });
export const coupon = z.object({ code: z.string().trim().min(3).max(30), type: z.enum(['percent', 'fixed']), value: z.number().positive(), minSubtotal: z.number().min(0).default(0), active: z.boolean().default(true) })
  .refine((c) => c.type !== 'percent' || c.value <= 90, { message: 'Percent coupons max out at 90', path: ['value'] });
export const review = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().min(5).max(1000) });
export const orderUpdate = z.object({ status: z.enum(['pending', 'processing', 'shipped', 'delivered', 'cancelled']).optional(), paymentStatus: z.enum(['unpaid', 'paid', 'refunded']).optional() });
