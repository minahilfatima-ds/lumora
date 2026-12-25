'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useShop } from '@/store/shop';
import { api } from '@/lib/api';
import { money } from '@/lib/money';
import { Input } from '@/components/input';
import { Summary } from '@/components/summary';
import type { Quote } from '@/types';

const schema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email'),
  phone: z.string().regex(/^\+?[0-9\s-]{10,16}$/, 'Enter a valid phone number'),
  line1: z.string().trim().min(5, 'Enter your street address'),
  city: z.string().trim().min(2, 'Enter your city'),
  postalCode: z.string().regex(/^\d{4,10}$/, 'Digits only, e.g. 54000'),
  shippingMethod: z.enum(['standard', 'express']),
  paymentMethod: z.enum(['cod', 'stripe']),
});
type Form = z.infer<typeof schema>;

export default function Checkout() {
  const { user, ready, cart, say } = useShop();
  const router = useRouter();
  const [quote, setQuote] = useState<Quote>();
  const [coupon, setCoupon] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const { register, handleSubmit, watch, reset, getValues, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { shippingMethod: 'standard', paymentMethod: 'cod' } });
  const method = watch('shippingMethod');
  const items = useCallback(() => cart.map(({ productId, size, color, quantity }) => ({ productId, size, color, quantity })), [cart]);

  useEffect(() => { if (ready && !user) router.replace('/login?next=/checkout'); }, [ready, user, router]);
  useEffect(() => { if (user) reset({ ...getValues(), fullName: getValues('fullName') || user.name, email: getValues('email') || user.email, phone: getValues('phone') || user.phone }); }, [user, reset, getValues]);
  useEffect(() => {
    if (!cart.length) return;
    api<Quote>('/orders/quote', 'POST', { items: items(), coupon, shippingMethod: method }).then(setQuote)
      .catch((e) => { setError(e.message); setCoupon(''); });
  }, [cart, coupon, method, items]);

  async function applyCoupon() {
    setError('');
    try { setQuote(await api<Quote>('/coupons/validate', 'POST', { items: items(), coupon: code, shippingMethod: method })); setCoupon(code); say('Coupon applied'); }
    catch (e: any) { setError(e.message); }
  }

  async function place({ fullName, email, phone, line1, city, postalCode, shippingMethod, paymentMethod }: Form) {
    setError('');
    try {
      const { order, paymentUrl } = await api('/orders', 'POST', { items: items(), coupon, shippingMethod, paymentMethod, customer: { fullName, email, phone }, shippingAddress: { line1, city, postalCode } });
      setDone(true);
      useShop.setState({ cart: [] });
      if (paymentUrl) window.location.assign(paymentUrl);
      else router.push(`/account/orders/${order._id}`);
    } catch (e: any) { setError(e.message); }
  }

  if (!ready || !user || done) return <p className="wrap py-24 text-center">Loading…</p>;
  if (!cart.length) return <div className="wrap py-24 text-center"><h1 className="text-5xl">Your bag is empty</h1><Link href="/shop" className="btn mt-8">Start shopping</Link></div>;
  const field = (name: keyof Form, label: string, props = {}) => <Input label={label} error={errors[name]?.message} {...props} {...register(name)} />;
  const radio = (name: 'shippingMethod' | 'paymentMethod', value: string, label: string, disabled = false) => (
    <label className={`flex min-h-14 items-center gap-3 border border-line bg-white px-4 text-sm ${disabled ? 'opacity-50' : ''}`}><input type="radio" value={value} disabled={disabled} className="size-4 accent-ink" {...register(name)} />{label}</label>
  );
  return (
    <form onSubmit={handleSubmit(place)} noValidate className="wrap grid gap-10 py-10 lg:grid-cols-[1fr_380px]">
      <div className="space-y-10">
        <h1 className="text-5xl">Checkout</h1>
        <section className="space-y-4"><h2 className="text-2xl">Your details</h2>
          {field('fullName', 'Full name', { autoComplete: 'name' })}
          <div className="grid gap-4 sm:grid-cols-2">{field('email', 'Email', { type: 'email', autoComplete: 'email' })}{field('phone', 'Phone number', { type: 'tel', autoComplete: 'tel', placeholder: '0300 1234567' })}</div>
        </section>
        <section className="space-y-4"><h2 className="text-2xl">Shipping address</h2>
          {field('line1', 'Address', { autoComplete: 'street-address' })}
          <div className="grid gap-4 sm:grid-cols-2">{field('city', 'City', { autoComplete: 'address-level2' })}{field('postalCode', 'Postal code', { inputMode: 'numeric', autoComplete: 'postal-code' })}</div>
        </section>
        <fieldset className="space-y-3"><legend className="mb-3 font-serif text-2xl">Shipping method</legend>
          {radio('shippingMethod', 'standard', 'Standard, PKR 250 (free over PKR 10,000)')}{radio('shippingMethod', 'express', 'Express, PKR 600')}
        </fieldset>
        <fieldset className="space-y-3"><legend className="mb-3 font-serif text-2xl">Payment</legend>
          {radio('paymentMethod', 'cod', 'Cash on Delivery')}
          {radio('paymentMethod', 'stripe', quote?.stripeEnabled ? 'Card (Stripe test mode)' : 'Card payment is not set up yet', !quote?.stripeEnabled)}
        </fieldset>
      </div>
      <aside className="h-fit bg-sand p-6">
        <h2 className="mb-4 text-2xl">Order summary</h2>
        <ul className="mb-5 space-y-2 text-sm">{cart.map((l) => <li key={`${l.productId}${l.size}${l.color}`} className="flex justify-between gap-3"><span>{l.quantity} × {l.name} <span className="text-soft">{l.size}</span></span><span className="shrink-0">{money(l.price * l.quantity)}</span></li>)}</ul>
        <div className="mb-5 flex">
          <input value={code} onChange={(e) => setCode(e.target.value)} aria-label="Coupon code" placeholder="Coupon code" className="field min-w-0 uppercase" />
          <button type="button" className="btn px-5" disabled={!code.trim()} onClick={applyCoupon}>Apply</button>
        </div>
        <Summary quote={quote} />
        {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
        <button className="btn mt-6 w-full" disabled={isSubmitting || !quote}>{isSubmitting ? 'Placing order…' : 'Place order'}</button>
      </aside>
    </form>
  );
}
