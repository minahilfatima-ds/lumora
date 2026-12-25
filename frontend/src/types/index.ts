export type Category = { _id: string; name: string; slug: string; description: string; image: string };
export type Product = {
  _id: string; name: string; slug: string; description: string; details: string[];
  price: number; compareAtPrice: number; images: string[]; sizes: string[];
  colors: { name: string; hex: string }[]; stock: number; rating: number; reviewCount: number;
  category: { _id: string; name: string; slug: string };
};
export type Page<T> = { items: T[]; total: number; page: number; pages: number };
export type User = { id: string; name: string; email: string; role: 'customer' | 'admin'; phone: string };
export type CartLine = { productId: string; slug: string; name: string; image: string; price: number; stock: number; size: string; color: string; quantity: number };
export type Order = {
  _id: string; number: string; createdAt: string; status: string; paymentStatus: string; paymentMethod: 'cod' | 'stripe';
  items: { name: string; slug: string; image: string; size: string; color: string; price: number; quantity: number }[];
  subtotal: number; discount: number; shipping: number; total: number;
  customer: { fullName: string; email: string; phone: string };
  shippingAddress: { line1: string; city: string; postalCode: string };
};
export type Quote = { subtotal: number; discount: number; shipping: number; total: number; coupon: string; stripeEnabled: boolean };
