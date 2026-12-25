'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useShop } from '@/store/shop';
import { api } from '@/lib/api';
import { money } from '@/lib/money';
import type { Order } from '@/types';

export default function Account() {
  const { user, ready, logout } = useShop();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>();
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (ready && !user && !leaving) router.replace('/login?next=/account'); }, [ready, user, leaving, router]);
  useEffect(() => { if (ready && user) api('/orders').then((d) => setOrders(d.items)).catch((e) => setError(e.message)); }, [ready, user]);
  if (!ready || !user) return <p className="wrap py-24 text-center">Loading…</p>;
  return (
    <div className="wrap max-w-4xl py-10">
      <p className="eyebrow">My account</p>
      <h1 className="text-5xl">Hello, {user.name}</h1>
      <p className="mt-2 text-sm text-soft">{user.email}</p>
      <button className="btn-light mt-5" onClick={async () => { setLeaving(true); await logout(); router.push('/'); }}>Log out</button>
      <h2 className="mb-4 mt-12 text-3xl">Order history</h2>
      {error ? <p role="alert" className="text-danger">{error}</p> : !orders ? <p>Loading…</p> : !orders.length ? <p className="text-soft">No orders yet. <Link href="/shop" className="underline">Start shopping</Link></p> : (
        <ul>{orders.map((o) => (
          <li key={o._id} className="border-t border-line"><Link href={`/account/orders/${o._id}`} className="flex flex-wrap justify-between gap-2 py-4 text-sm hover:text-gold"><b>{o.number}</b><span>{new Date(o.createdAt).toLocaleDateString('en-GB')}</span><span className="capitalize">{o.status}</span><span>{money(o.total)}</span></Link></li>
        ))}</ul>
      )}
    </div>
  );
}
