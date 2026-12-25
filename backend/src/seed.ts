/** Fills an empty database. Use `npm run seed -- --reset` to wipe and reseed. */
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { Category, Coupon, Product, User, Order, Review, Wishlist, Address, Subscriber } from './models/index.js';
import { slugify } from './utils/http.js';

const img = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&h=1500&q=75`;
const C: Record<string, string> = { Black: '#1c1917', Ivory: '#efe9dd', Tan: '#b08d63', Olive: '#5f6146', Brown: '#6b4a32', Silver: '#c4c4c4', Charcoal: '#44403c', Sage: '#9caf88', Red: '#8c2f2b' };
const APPAREL = ['XS', 'S', 'M', 'L', 'XL'];
const SHOES = ['40', '41', '42', '43', '44'];

const categories = [
  { name: 'Women', description: 'Considered silhouettes for every day and after.', image: img('1612731486606-2614b4d74921') },
  { name: 'Men', description: 'Quiet tailoring and well-made staples.', image: img('1617114919297-3c8ddb01f599') },
  { name: 'Accessories', description: 'The finishing details.', image: img('1473188588951-666fce8e7c68') },
  { name: 'Lifestyle', description: 'Objects for a slower home.', image: img('1615876234886-fd9a39fda97f') },
];

// [name, category, price, compareAt, photo ids, colours, sizes, stock, featured, description]
type Row = [string, string, number, number, string[], string[], string[], number, boolean, string];
const rows: Row[] = [
  ['Atelier Single-Button Blazer', 'Women', 14900, 0, ['1612731486606-2614b4d74921', '1610765431323-d88c88a2b2c8'], ['Black'], APPAREL, 18, true, 'A sharp, softly structured blazer that works over a slip dress or denim.'],
  ['Sculpted White Tank', 'Women', 3200, 0, ['1509631179647-0177331693ae', '1659522761084-79196b64abe4'], ['Ivory', 'Black'], APPAREL, 40, false, 'A close, clean tank in heavyweight jersey that holds its shape.'],
  ['Verdant Relaxed Blazer', 'Women', 13500, 16900, ['1627292441194-0280c19e74e4', '1612731486606-2614b4d74921'], ['Olive'], APPAREL, 9, true, 'Relaxed through the shoulder with a generous lapel in a garden green.'],
  ['City Trench Coat', 'Women', 22900, 0, ['1787009357835-426adbefab1b', '1629374029669-aab2f060553b'], ['Black', 'Tan'], APPAREL, 12, true, 'A long, water-resistant trench with a tie waist and deep pockets.'],
  ['Noir Faux-Fur Coat', 'Women', 26500, 32000, ['1629374029669-aab2f060553b', '1787009357835-426adbefab1b'], ['Black'], APPAREL, 5, false, 'Plush faux fur with a relaxed, enveloping cut.'],
  ['Dune Evening Dress', 'Women', 11900, 0, ['1595882669314-919b3d51f2c7', '1662532577856-e8ee8b138a8b'], ['Black', 'Red'], APPAREL, 15, true, 'A fluid dress with an easy drape, made for warm evenings.'],
  ['Studio Long-Sleeve Top', 'Women', 4500, 5900, ['1590131222139-91ba5992e4ed', '1509631179647-0177331693ae'], ['Black'], APPAREL, 30, false, 'Soft stretch cotton with a neat neckline for layering.'],
  ['Essential Crew Tee', 'Men', 2900, 0, ['1622519407650-3df9883f76a5', '1488161628813-04466f872be2'], ['Black', 'Ivory', 'Charcoal'], APPAREL, 60, false, 'Midweight combed cotton with a ribbed collar that stays flat.'],
  ['Suede Overshirt', 'Men', 18900, 0, ['1776843370483-4f793bc14739', '1617114919297-3c8ddb01f599'], ['Tan', 'Brown'], APPAREL, 11, true, 'A supple suede layer that softens with wear.'],
  ['Monochrome Tailored Jacket', 'Men', 16500, 19500, ['1618886614638-80e3c103d31a', '1617113930975-f9c7243ae527'], ['Black'], APPAREL, 8, true, 'Clean-lined tailoring with a slim notch lapel.'],
  ['Stone Field Jacket', 'Men', 12900, 0, ['1617114919297-3c8ddb01f599', '1776843370483-4f793bc14739'], ['Tan', 'Olive'], APPAREL, 20, false, 'A utility jacket pared back to its essentials.'],
  ['Heritage White Shirt', 'Men', 6500, 0, ['1618001789159-ffffe6f96ef2', '1507680434567-5739c80be1ac'], ['Ivory'], APPAREL, 25, false, 'Crisp cotton poplin with a soft collar roll.'],
  ['Derby Leather Shoes', 'Men', 15900, 0, ['1490114538077-0a7f8cb49891', '1563433337461-5b65f0834f3a'], ['Brown'], SHOES, 14, false, 'Polished leather derbies on a stitched sole.'],
  ['Weekend Leather Boots', 'Men', 17900, 21900, ['1479064555552-3ef4979f8908', '1563433337461-5b65f0834f3a'], ['Brown'], SHOES, 7, false, 'Rugged lace-up boots that take on a rich patina.'],
  ['Satchel in Saddle Leather', 'Accessories', 12500, 0, ['1473188588951-666fce8e7c68', '1559582798-678dfc71ccd8'], ['Brown'], [], 16, true, 'A structured everyday satchel with an adjustable strap.'],
  ['Slim Bifold Wallet', 'Accessories', 3900, 0, ['1601592996763-f05c9c80a7f1', '1599066852653-42826a50b163'], ['Black', 'Brown'], [], 45, false, 'Full-grain leather with six card slots and no bulk.'],
  ['Tortoise Club Sunglasses', 'Accessories', 5900, 7500, ['1537832816519-689ad163238b', '1628483212179-49f29440423e'], ['Brown'], [], 22, false, 'A classic browline frame with UV-protective lenses.'],
  ['Meridian Chronograph', 'Accessories', 24900, 0, ['1524805444758-089113d48a6d', '1622434641406-a158123450f9'], ['Brown', 'Black'], [], 6, true, 'A three-register chronograph on a stitched leather strap.'],
  ['Orbit Minimal Watch', 'Accessories', 18500, 0, ['1620625515032-6ed0c1790c75', '1523170335258-f5ed11844a49'], ['Silver'], [], 10, false, 'A quiet dial and a slim steel case.'],
  ['Pillar Candle Set', 'Lifestyle', 3500, 0, ['1587201613894-5f42b3abd72b', '1664347759574-94e4a71d958f'], ['Ivory'], [], 35, true, 'Three unscented pillar candles for an unhurried table.'],
  ['Linen Throw Cushion', 'Lifestyle', 4200, 5200, ['1587433701752-78cbf88ae429', '1631510083755-11ecb5172d81'], ['Ivory', 'Sage'], [], 28, false, 'A textured cushion with a removable, washable cover.'],
  ['Atelier Desk Lamp', 'Lifestyle', 8900, 0, ['1533090161767-e6ffed986c88', '1613715515395-8ab83872d004'], ['Ivory'], [], 0, false, 'A simple adjustable lamp with a matte finish.'],
  ['Hammered Metal Cups', 'Lifestyle', 4800, 0, ['1576330032372-784dbba7dce7', '1664347759574-94e4a71d958f'], ['Silver'], [], 19, false, 'A set of decorative cups with a hand-finished surface.'],
];

await mongoose.connect(env.mongoUri);
if (process.argv.includes('--reset')) {
  if (env.production) throw new Error('Refusing to reset a production database');
  await Promise.all([Category, Coupon, Product, User, Order, Review, Wishlist, Address, Subscriber].map((m: any) => m.deleteMany({})));
}
if (await Product.exists({})) {
  console.log('Database already has products. Run with --reset to reseed.');
} else {
  const cats = await Category.insertMany(categories.map((c) => ({ ...c, slug: slugify(c.name) })));
  const now = Date.now();
  await Product.insertMany(rows.map(([name, cat, price, compareAtPrice, photos, colors, sizes, stock, featured, description], i) => ({
    name, slug: slugify(name), price, compareAtPrice, stock, featured, description, sizes,
    category: cats.find((c) => c.name === cat)!._id,
    images: photos.map(img),
    colors: colors.map((n) => ({ name: n, hex: C[n] })),
    details: ['Designed in small runs', 'Easy returns within 14 days', 'See the care label before washing'],
    sold: (i * 7) % 31,
    createdAt: new Date(now - i * 3 * 864e5),
  })), { timestamps: false } as any);
  await Coupon.insertMany([
    { code: 'WELCOME10', type: 'percent', value: 10 },
    { code: 'LUMORA1500', type: 'fixed', value: 1500, minSubtotal: 15000 },
  ]);
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD && ADMIN_PASSWORD.length >= 8) {
    await User.create({ name: 'Store Admin', email: ADMIN_EMAIL, passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12), role: 'admin' });
    console.log(`Admin created: ${ADMIN_EMAIL}`);
  } else console.log('No admin created. Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ chars) and reseed with --reset.');
  console.log(`Seeded ${rows.length} products in ${cats.length} categories.`);
}
await mongoose.disconnect();
