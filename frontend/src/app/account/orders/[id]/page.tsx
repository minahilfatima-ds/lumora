'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useShop } from '@/store/shop';
import { api } from '@/lib/api';
import { money } from '@/lib/money';
import { Summary } from '@/components/summary';
import type { Order } from '@/types';

const steps = ['pending', 'processing', 'shipped', 'delivered'];

export default function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const { user, ready, say } = useShop();
  const router = useRouter();
  const [order, setOrder] = useState<Order>();
  const [error, setError] = useState('');
  useEffect(() => { if (ready && !user) router.replace(`/login?next=/account/orders/${id}`); }, [ready, user, router, id]);
  useEffect(() => { if (ready && user) api(`/orders/${id}`).then((d) => setOrder(d.order)).catch((e) => setError(e.message)); }, [ready, user, id]);
  if (error) return <p role="alert" className="wrap py-24 text-center">{error}</p>;
  if (!order) return <p className="wrap py-24 text-center">Loading…</p>;
  const at = steps.indexOf(order.status);
  return (
    <div className="wrap max-w-3xl py-10">
      <Link href="/account" className="text-sm underline">All orders</Link>
      <h1 className="mt-4 text-4xl sm:text-5xl">Order {order.number}</h1>
      <p className="mt-2 text-sm capitalize text-soft">{order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Card'} · {order.paymentStatus}</p>
      {order.status === 'cancelled' ? <p className="mt-6 bg-sand p-4">This order was cancelled.</p> : (
        <ol className="mt-8 grid grid-cols-4 gap-1 text-xs capitalize">{steps.map((s, i) => <li key={s} aria-current={i === at ? 'step' : undefined} className={`border-t-4 pt-2 ${i <= at ? 'border-ink font-semibold' : 'border-line text-soft'}`}>{s}</li>)}</ol>
      )}
      <ul className="mt-8">{order.items.map((i, n) => (
        <li key={n} className="flex gap-4 border-t border-line py-4">
          <div className="relative aspect-[4/5] w-16 shrink-0 bg-sand"><Image src={i.image} alt="" fill sizes="64px" className="object-cover" /></div>
          <div className="text-sm"><p className="font-serif text-lg">{i.name}</p><p className="text-soft">{[i.color, i.size].filter(Boolean).join(' · ')} · Qty {i.quantity}</p><p>{money(i.price * i.quantity)}</p></div>
        </li>
      ))}</ul>
      <div className="bg-sand p-6"><Summary quote={order} /></div>
      <p className="mt-6 text-sm">Delivering to {order.customer.fullName}, {order.shippingAddress.line1}, {order.shippingAddress.city} {order.shippingAddress.postalCode}</p>
      {['pending', 'processing'].includes(order.status) && order.paymentStatus !== 'paid' && (
        <button className="btn-light mt-6" onClick={async () => { if (!confirm('Cancel this order?')) return; try { setOrder((await api(`/orders/${id}/cancel`, 'POST', {})).order); say('Order cancelled'); } catch (e: any) { say(e.message); } }}>Cancel order</button>
      )}
    </div>
  );
}
