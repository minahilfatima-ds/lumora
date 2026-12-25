'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useShop } from '@/store/shop';
import { api } from '@/lib/api';
import { money } from '@/lib/money';
import { Summary } from '@/components/summary';
import type { Quote } from '@/types';

export default function Cart() {
  const { cart, setQty, remove, say } = useShop();
  const [quote, setQuote] = useState<Quote>();
  const [error, setError] = useState('');
  useEffect(() => {
    setError('');
    if (!cart.length) return;
    api<Quote>('/orders/quote', 'POST', { items: cart.map(({ productId, size, color, quantity }) => ({ productId, size, color, quantity })) })
      .then(setQuote).catch((e) => { setQuote(undefined); setError(e.message); });
  }, [cart]);
  const act = (p: Promise<void>) => p.catch((e) => say(e.message));
  if (!cart.length) return <div className="wrap py-24 text-center"><h1 className="text-5xl">Your bag is empty</h1><Link href="/shop" className="btn mt-8">Start shopping</Link></div>;
  return (
    <div className="wrap py-10">
      <h1 className="mb-8 text-5xl">Your bag</h1>
      <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
        <ul>
          {cart.map((l) => (
            <li key={`${l.productId}${l.size}${l.color}`} className="flex gap-4 border-t border-line py-5">
              <Link href={`/product/${l.slug}`} className="relative aspect-[4/5] w-24 shrink-0 bg-sand"><Image src={l.image} alt={l.name} fill sizes="96px" className="object-cover" /></Link>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl">{l.name}</h2>
                <p className="text-sm text-soft">{[l.color, l.size].filter(Boolean).join(' · ')}</p>
                <p className="mt-1 text-sm">{money(l.price * l.quantity)}</p>
                <div className="mt-2 flex items-center gap-1">
                  <button className="grid size-11 place-items-center border border-line" aria-label="Decrease quantity" disabled={l.quantity <= 1} onClick={() => act(setQty(l, l.quantity - 1))}><Minus className="size-4" /></button>
                  <span className="w-8 text-center">{l.quantity}</span>
                  <button className="grid size-11 place-items-center border border-line" aria-label="Increase quantity" disabled={l.quantity >= Math.min(10, l.stock)} onClick={() => act(setQty(l, l.quantity + 1))}><Plus className="size-4" /></button>
                  <button className="ml-3 py-2 text-sm underline" onClick={() => act(remove(l))}>Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className="h-fit bg-sand p-6">
          {error ? <p role="alert" className="text-sm text-danger">{error}</p> : <Summary quote={quote} />}
          {!error && <Link href="/checkout" className="btn mt-6 w-full">Proceed to checkout</Link>}
          <Link href="/shop" className="mt-4 block text-center text-sm underline">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}
